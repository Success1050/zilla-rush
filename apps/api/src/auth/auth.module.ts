import { CanActivate, Controller, createParamDecorator, ExecutionContext, Global, HttpCode, Injectable, Module, Post, UnauthorizedException, UseGuards } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import type { Player } from "@prisma/client";
import { createHash, randomBytes, randomInt } from "node:crypto";
import type { Request } from "express";
import { PrismaService } from "../prisma/prisma.module";

const SESSION_DAYS = 365;
const WELCOME_COINS = 100;
const hash = (token: string) => createHash("sha256").update(token).digest("hex");
type AuthedRequest = Request & { player?: Player; sessionId?: string };

@Injectable()
export class AuthService {
  constructor(private readonly db: PrismaService) {}

  /** Creates a player for a new device. The token is returned once and never stored in clear. */
  async createGuest() {
    const token = randomBytes(32).toString("base64url");
    await this.db.player.create({
      data: {
        name: `Zilla${randomInt(1000, 10000)}`,
        coins: WELCOME_COINS,
        ledger: { create: { amount: WELCOME_COINS, reason: "WELCOME" } },
        sessions: { create: { tokenHash: hash(token), expiresAt: new Date(Date.now() + SESSION_DAYS * 86_400_000) } },
      },
    });
    return { token };
  }

  async findSession(token: string) {
    const session = await this.db.session.findUnique({ where: { tokenHash: hash(token) }, include: { player: true } });
    return session && session.expiresAt > new Date() ? session : null;
  }
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}
  async canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<AuthedRequest>();
    const [scheme, token] = (req.headers.authorization ?? "").split(" ");
    const session = scheme === "Bearer" && token ? await this.auth.findSession(token) : null;
    if (!session) throw new UnauthorizedException("Please sign in again");
    req.player = session.player;
    return true;
  }
}

/** The signed-in player. Use only on routes guarded by AuthGuard. */
export const Me = createParamDecorator((_: unknown, context: ExecutionContext) => context.switchToHttp().getRequest<AuthedRequest>().player as Player);
export const SignedIn = () => UseGuards(AuthGuard);

@Controller("auth")
class AuthController {
  constructor(private readonly auth: AuthService) {}
  @Post("guest")
  @HttpCode(201)
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  guest() { return this.auth.createGuest(); }
}

@Global()
@Module({ controllers: [AuthController], providers: [AuthService, AuthGuard], exports: [AuthService, AuthGuard] })
export class AuthModule {}
