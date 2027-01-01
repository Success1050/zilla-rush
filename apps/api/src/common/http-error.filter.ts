import { ArgumentsHost, Catch, ExceptionFilter, HttpException, Logger } from "@nestjs/common";
import type { Response } from "express";

/** One error shape for every failure; internal details go to the log only. */
@Catch()
export class HttpErrorFilter implements ExceptionFilter {
  private readonly log = new Logger("Http");
  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    // body-parser errors (bad JSON, too large) carry a 4xx status but are not HttpExceptions
    const parserStatus = (error as { status?: number } | null)?.status;
    const status = error instanceof HttpException ? error.getStatus()
      : parserStatus && parserStatus >= 400 && parserStatus < 500 ? parserStatus : 500;
    let message: unknown = status === 500 ? "Something went wrong" : "Bad request";
    if (error instanceof HttpException) {
      const body = error.getResponse();
      message = typeof body === "string" ? body : (body as { message?: unknown }).message ?? error.message;
    }
    if (status >= 500) this.log.error(error instanceof Error ? error.stack : String(error));
    res.status(status).json({ statusCode: status, message: Array.isArray(message) ? message.join(", ") : message });
  }
}
