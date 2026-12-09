import crypto from "crypto";
import { NextFunction, Request, Response } from "express";

export interface LoggedRequest extends Request {
  requestId?: string;
}

export function logJson(level: 30 | 40 | 50, payload: Record<string, unknown>): void {
  if (process.env.VITEST) return;
  const line = JSON.stringify({
    level,
    time: new Date().toISOString(),
    ...payload
  });
  process.stdout.write(`${line}\n`);
}

export function requestLogger(req: LoggedRequest, res: Response, next: NextFunction): void {
  const requestId = crypto.randomUUID();
  req.requestId = requestId;
  res.setHeader("X-Request-Id", requestId);

  const start = Date.now();
  res.on("finish", () => {
    const durationMs = Date.now() - start;
    const level: 30 | 40 | 50 = res.statusCode >= 500 ? 50 : res.statusCode >= 400 ? 40 : 30;
    logJson(level, {
      requestId,
      method: req.method,
      path: req.originalUrl || req.url,
      status: res.statusCode,
      durationMs
    });
  });

  next();
}
