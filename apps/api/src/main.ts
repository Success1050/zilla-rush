import "reflect-metadata";
import { Logger } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { NestFactory } from "@nestjs/core";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { AppModule } from "./app.module";
import { setup } from "./setup";

async function bootstrap() {
  const app = setup(await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false }));
  const port = Number(app.get(ConfigService).get("PORT") ?? 4100);
  await app.listen(port);
  new Logger("Zilla").log(`API running on port ${port}`);
}
void bootstrap();
