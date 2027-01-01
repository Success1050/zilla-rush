import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { AuthModule } from "./auth/auth.module";
import { checkEnv } from "./common/env";
import { HealthModule } from "./health/health.module";
import { PlayersModule } from "./players/players.module";
import { PrismaModule } from "./prisma/prisma.module";
import { RunsModule } from "./runs/runs.module";
import { WarsModule } from "./wars/wars.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: checkEnv }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 120 }]),
    PrismaModule, AuthModule, PlayersModule, RunsModule, WarsModule, HealthModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
