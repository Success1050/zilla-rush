import { Controller, Get, Module } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { PrismaService } from "../prisma/prisma.module";

@Controller("health")
@SkipThrottle()
class HealthController {
  constructor(private readonly db: PrismaService) {}
  @Get() async check() { await this.db.$queryRaw`SELECT 1`; return { status: "ok" }; }
}
@Module({ controllers: [HealthController] })
export class HealthModule {}
