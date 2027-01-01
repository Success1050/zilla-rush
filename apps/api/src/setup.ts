import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { NestExpressApplication } from "@nestjs/platform-express";
import helmet from "helmet";
import { HttpErrorFilter } from "./common/http-error.filter";

/** Shared by the real server and the tests. */
export function setup(app: NestExpressApplication) {
  const config = app.get(ConfigService);
  const origins = (config.get<string>("CORS_ORIGINS") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  app.set("trust proxy", Number(config.get("TRUST_PROXY") ?? 0));
  app.use(helmet());
  app.useBodyParser("json", { limit: "256kb" });
  app.enableCors({ origin: origins, maxAge: 86400 });
  app.setGlobalPrefix("v1");
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
  app.useGlobalFilters(new HttpErrorFilter());
  app.enableShutdownHooks();
  return app;
}
