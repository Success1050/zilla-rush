import { Body, Controller, Get, Module, Patch } from "@nestjs/common";
import type { Player } from "@prisma/client";
import { SKIN_IDS, type SkinId } from "@zilla/game-core";
import { IsIn, IsOptional, IsString, Matches } from "class-validator";
import { Me, SignedIn } from "../auth/auth.module";
import { PrismaService } from "../prisma/prisma.module";

class UpdatePlayerDto {
  @IsOptional() @IsString() @Matches(/^[\p{L}\p{N}_ ]{3,20}$/u, { message: "Use 3 to 20 letters, numbers or spaces" })
  name?: string;
  @IsOptional() @IsIn(SKIN_IDS)
  skin?: SkinId;
}
const view = ({ id, name, skin, best, coins }: Player) => ({ id, name, skin, best, coins });

@Controller("me")
@SignedIn()
class PlayersController {
  constructor(private readonly db: PrismaService) {}
  @Get() me(@Me() player: Player) { return view(player); }
  @Patch() async update(@Me() player: Player, @Body() { name, skin }: UpdatePlayerDto) {
    return view(await this.db.player.update({ where: { id: player.id }, data: { name: name?.trim(), skin } }));
  }
}
@Module({ controllers: [PlayersController] })
export class PlayersModule {}
