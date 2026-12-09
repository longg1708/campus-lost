import cors from "cors";
import express, { NextFunction, Response } from "express";
import { LoggedRequest, logJson, requestLogger } from "./logger";
import { prisma } from "./prisma";
import { authRouter } from "./routes/auth";
import { postsRouter } from "./routes/posts";

export const app = express();

app.disable("x-powered-by");
app.use(requestLogger);

const allowedOrigin = process.env.CORS_ORIGIN || "http://localhost:5173";
app.use(
  cors({
    origin: allowedOrigin,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"]
  })
);

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "no-referrer");
  next();
});

app.use(express.json({ limit: "100kb" }));

async function handleHealth(_req: LoggedRequest, res: Response): Promise<void> {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", db: "ok" });
  } catch (err) {
    logJson(50, {
      msg: "Health check DB failure",
      error: err instanceof Error ? err.message : "Unknown DB error"
    });
    res.status(503).json({ status: "error", db: "unreachable" });
  }
}

app.get("/health", (req, res) => void handleHealth(req, res));
app.get("/api/health", (req, res) => void handleHealth(req, res));

app.use("/api/auth", authRouter);
app.use("/api/posts", postsRouter);

app.use((err: unknown, req: LoggedRequest, res: Response, _next: NextFunction) => {
  if (
    err instanceof SyntaxError &&
    "status" in err &&
    (err as { status?: number }).status === 400
  ) {
    res.status(400).json({ error: "Invalid JSON payload", requestId: req.requestId });
    return;
  }

  logJson(50, {
    requestId: req.requestId,
    method: req.method,
    path: req.originalUrl || req.url,
    msg: err instanceof Error ? err.message : "Unknown server error",
    stack: err instanceof Error ? err.stack : undefined
  });

  res.status(500).json({ error: "Internal error", requestId: req.requestId });
});
