import { Controller, Get, Module } from "@nestjs/common";
import type { Player } from "@prisma/client";
import { SKIN_IDS } from "@zilla/game-core";
import { Me, SignedIn } from "../auth/auth.module";
import { utcDay } from "../common/day";
import { PrismaService } from "../prisma/prisma.module";

@Controller("wars")
@SignedIn()
class WarsController {
  constructor(private readonly db: PrismaService) {}
  @Get("today") async today(@Me() me: Player) {
    const day = utcDay();
    const [rows, champion, mine] = await Promise.all([
      this.db.teamDay.findMany({ where: { day } }),
      this.db.teamDay.findFirst({ where: { day: utcDay(-1) }, orderBy: [{ points: "desc" }, { skin: "asc" }] }),
      this.db.playerDay.findUnique({ where: { day_playerId: { day, playerId: me.id } } }),
    ]);
    const points = new Map(rows.map((r) => [r.skin, r.points]));
    return {
      teams: SKIN_IDS.map((skin) => ({ skin, points: points.get(skin) ?? 0 })).sort((a, b) => b.points - a.points),
      yesterday: champion?.skin ?? null,
      myPoints: mine?.points ?? 0,
      resetsAt: utcDay(1).toISOString(),
    };
  }
}
@Module({ controllers: [WarsController] })
export class WarsModule {}
