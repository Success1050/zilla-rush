import type { NestExpressApplication } from "@nestjs/platform-express";
import { Test } from "@nestjs/testing";
import { Game, PLAYER_X } from "@zilla/game-core";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { PrismaService } from "../src/prisma/prisma.module";
import { setup } from "../src/setup";

let app: NestExpressApplication;
let db: PrismaService;
const http = () => request(app.getHttpServer());

beforeAll(async () => {
  if (!process.env.DATABASE_URL?.includes("test")) throw new Error("Refusing to run against a non-test database");
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = setup(module.createNestApplication<NestExpressApplication>({ bodyParser: false }));
  await app.init();
  db = app.get(PrismaService);
});
beforeEach(async () => { await db.player.deleteMany(); await db.teamDay.deleteMany(); await db.playerDay.deleteMany(); });
afterAll(() => app?.close());

/** Plays automatically to `target` points, then dies. */
function play(game: Game, target: number, flaps: number[] = []) {
  const flap = () => { flaps.push(game.tick); game.flap(); };
  flap();
  while (game.state === "playing") {
    const next = game.pipes.find((p) => p.x > PLAYER_X - 50);
    const aim = next ? next.gapY + 35 : 365;
    if (game.score < target && game.y > aim && game.v > 0) flap();
    game.step();
  }
  return flaps;
}
async function guest() {
  const { body } = await http().post("/v1/auth/guest").expect(201);
  const auth = { Authorization: `Bearer ${body.token}` };
  const me = async () => (await http().get("/v1/me").set(auth).expect(200)).body;
  const start = async () => {
    const run = (await http().post("/v1/runs").set(auth).expect(201)).body as { id: string; seed: number };
    // Pretend it began earlier, since the test plays instantly.
    await db.run.update({ where: { id: run.id }, data: { startedAt: new Date(Date.now() - 600_000) } });
    return run;
  };
  const finish = (id: string, flaps: unknown) => http().post(`/v1/runs/${id}/finish`).set(auth).send({ flaps });
  const revive = (id: string) => http().post(`/v1/runs/${id}/revive`).set(auth);
  return { auth, me, start, finish, revive };
}

test("a guest starts with 100 coins and the token is stored hashed", async () => {
  const p = await guest();
  expect(await p.me()).toMatchObject({ coins: 100, best: 0, skin: "classic" });
  const session = await db.session.findFirstOrThrow();
  expect(p.auth.Authorization).not.toContain(session.tokenHash);
});
test("requests without a valid token are refused", async () => {
  await http().get("/v1/me").expect(401);
  await http().get("/v1/me").set("Authorization", "Bearer nope").expect(401);
});
test("a real run is scored, credited once and counted for its team", async () => {
  const p = await guest();
  await http().patch("/v1/me").set(p.auth).send({ skin: "lava", name: "Ada" }).expect(200);
  const run = await p.start();
  const game = new Game(run.seed);
  const flaps = play(game, 12);
  const [a, b] = await Promise.all([p.finish(run.id, flaps), p.finish(run.id, flaps)]);
  expect([a.status, b.status].sort()).toEqual([200, 409]);
  expect(await p.me()).toMatchObject({ name: "Ada", best: game.score, coins: 100 + game.coins });
  const wars = (await http().get("/v1/wars/today").set(p.auth).expect(200)).body;
  expect(wars.teams).toHaveLength(6);
  expect(wars.teams[0]).toEqual({ skin: "lava", points: game.score });
  expect(wars.myPoints).toBe(game.score);
});
test("made-up, too-fast and other players' runs are refused", async () => {
  const p = await guest();
  const fake = await p.start();
  await p.finish(fake.id, [0, 10, 5]).expect(400);
  await p.finish(fake.id, [0]).expect(409);

  const fast = (await http().post("/v1/runs").set(p.auth)).body;
  await p.finish(fast.id, play(new Game(fast.seed), 30)).expect(400);

  const other = await guest();
  const run = await p.start();
  await other.finish(run.id, play(new Game(run.seed), 2)).expect(404);
  await other.revive(run.id).expect(409);
  expect((await p.me()).best).toBe(0);
});
test("revives cost 50 coins, continue the run and cannot overspend", async () => {
  const p = await guest();
  const run = await p.start();
  const game = new Game(run.seed);
  const flaps = play(game, 3);
  const firstScore = game.score;
  await p.revive(run.id).expect(200, { coins: 50 });
  game.revive();
  play(game, 8, flaps);
  expect(game.score).toBeGreaterThan(firstScore);
  const res = await p.finish(run.id, flaps).expect(200);
  expect(res.body).toMatchObject({ score: game.score, coins: 50 + game.coins });

  await db.player.updateMany({ data: { coins: 50 } });
  const next = await p.start();
  const both = await Promise.all([p.revive(next.id), p.revive(next.id)]);
  expect(both.map((r) => r.status).sort()).toEqual([200, 409]);
  expect((await p.me()).coins).toBe(0);
  expect((await db.run.findUniqueOrThrow({ where: { id: next.id } })).revives).toBe(1);
});
test("bad input is refused with a clear message", async () => {
  const p = await guest();
  await http().patch("/v1/me").set(p.auth).send({ skin: "godmode" }).expect(400);
  await http().patch("/v1/me").set(p.auth).send({ name: "<b>" }).expect(400);
  await http().patch("/v1/me").set(p.auth).send({ coins: 9999 }).expect(400);
  const run = await p.start();
  await p.finish(run.id, ["x"]).expect(400);
  await http().post("/v1/runs").set(p.auth).set("Content-Type", "application/json").send("{bad").expect(400);
});
