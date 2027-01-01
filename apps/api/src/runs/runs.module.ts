import { Body, Controller, HttpCode, Module, Param, ParseUUIDPipe, Post } from "@nestjs/common";
import type { Player } from "@prisma/client";
import { MAX_FLAPS } from "@zilla/game-core";
import { ArrayMaxSize, IsArray, IsInt, Min } from "class-validator";
import { Me, SignedIn } from "../auth/auth.module";
import { RunsService } from "./runs.service";

class FinishRunDto {
  /** The tick of every flap, in order. */
  @IsArray() @ArrayMaxSize(MAX_FLAPS) @IsInt({ each: true }) @Min(0, { each: true })
  flaps: number[];
}

@Controller("runs")
@SignedIn()
class RunsController {
  constructor(private readonly runs: RunsService) {}
  @Post() start(@Me() me: Player) { return this.runs.start(me); }
  @Post(":id/revive") @HttpCode(200)
  revive(@Me() me: Player, @Param("id", ParseUUIDPipe) id: string) { return this.runs.revive(me, id); }
  @Post(":id/finish") @HttpCode(200)
  finish(@Me() me: Player, @Param("id", ParseUUIDPipe) id: string, @Body() body: FinishRunDto) { return this.runs.finish(me, id, body.flaps); }
}
@Module({ controllers: [RunsController], providers: [RunsService] })
export class RunsModule {}
