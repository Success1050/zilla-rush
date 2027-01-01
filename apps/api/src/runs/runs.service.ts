import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException } from "@nestjs/common";
import type { Player } from "@prisma/client";
import { MAX_REVIVES, replay, REVIVE_COST, TICKS_PER_SECOND } from "@zilla/game-core";
import { randomInt } from "node:crypto";
import { utcDay } from "../common/day";
import { PrismaService } from "../prisma/prisma.module";

const CLOCK_SLACK_SECONDS = 3;

@Injectable()
export class RunsService {
  private readonly log = new Logger(RunsService.name);
  constructor(private readonly db: PrismaService) {}

  start(player: Player) {
    return this.db.run.create({
      data: { playerId: player.id, seed: randomInt(1, 2 ** 31 - 1), skin: player.skin },
      select: { id: true, seed: true },
    });
  }

  revive(player: Player, runId: string) {
    return this.db.$transaction(async (tx) => {
      // Conditional updates, so double taps cannot overspend or exceed the limit.
      const run = await tx.run.updateMany({
        where: { id: runId, playerId: player.id, status: "ACTIVE", revives: { lt: MAX_REVIVES } },
        data: { revives: { increment: 1 } },
      });
      if (!run.count) throw new ConflictException("This run can't be revived");
      const paid = await tx.player.updateMany({
        where: { id: player.id, coins: { gte: REVIVE_COST } },
        data: { coins: { decrement: REVIVE_COST } },
      });
      if (!paid.count) throw new ConflictException("Not enough coins");
      await tx.coinEntry.create({ data: { playerId: player.id, runId, amount: -REVIVE_COST, reason: "REVIVE" } });
      const { coins } = await tx.player.findUniqueOrThrow({ where: { id: player.id }, select: { coins: true } });
      return { coins };
    });
  }

  async finish(player: Player, runId: string, flaps: number[]) {
    const run = await this.db.run.findFirst({ where: { id: runId, playerId: player.id } });
    if (!run) throw new NotFoundException("Run not found");
    if (run.status !== "ACTIVE") throw new ConflictException("This run is already finished");

    const result = replay(run.seed, flaps, run.revives);
    const elapsed = (Date.now() - run.startedAt.getTime()) / 1000 + CLOCK_SLACK_SECONDS;
    const reason = !result.ok ? result.reason : result.ticks / TICKS_PER_SECOND > elapsed ? "faster than real time" : null;
    if (!result.ok || reason) {
      await this.db.run.updateMany({ where: { id: runId, status: "ACTIVE" }, data: { status: "REJECTED", finishedAt: new Date() } });
      this.log.warn(`Rejected run ${runId}: ${reason}`);
      throw new BadRequestException("This score could not be verified");
    }

    const { score, coins } = result;
    return this.db.$transaction(async (tx) => {
      const claimed = await tx.run.updateMany({
        where: { id: runId, status: "ACTIVE", revives: run.revives },
        data: { status: "FINISHED", finishedAt: new Date(), score, coins, flaps },
      });
      if (!claimed.count) throw new ConflictException("This run is already finished");
      if (coins) await tx.coinEntry.create({ data: { playerId: player.id, runId, amount: coins, reason: "COLLECTED" } });
      if (score) {
        const day = utcDay();
        await tx.teamDay.upsert({ where: { day_skin: { day, skin: run.skin } }, create: { day, skin: run.skin, points: score }, update: { points: { increment: score } } });
        await tx.playerDay.upsert({ where: { day_playerId: { day, playerId: player.id } }, create: { day, playerId: player.id, points: score }, update: { points: { increment: score } } });
      }
      await tx.player.updateMany({ where: { id: player.id, best: { lt: score } }, data: { best: score } });
      const after = await tx.player.update({ where: { id: player.id }, data: { coins: { increment: coins } }, select: { best: true, coins: true } });
      return { score, coinsCollected: coins, best: after.best, coins: after.coins };
    });
  }
}
