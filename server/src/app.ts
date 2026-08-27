import express from "express";
import type { ErrorRequestHandler } from "express";
import cors from "cors";
import multer from "multer";
import productsRouter from "./routes/products";
import authRouter from "./routes/auth";
import uploadRouter from "./routes/upload";

export function createApp() {
  const app = express();

  const origin = process.env.CLIENT_ORIGIN;
  app.use(
    cors(
      origin ? { origin: origin.split(",").map((o) => o.trim()) } : undefined,
    ),
  );
  app.use(express.json());

  app.get("/", (_req, res) => {
    res.json({ message: "Welcome to the server" });
  });
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/products", productsRouter);
  app.use("/api/auth", authRouter);
  app.use("/api/upload", uploadRouter);

  // Unknown routes.
  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  // Central error handler (catches Multer errors, thrown sync errors, etc.).
  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof multer.MulterError) {
      res.status(400).json({ error: `Upload error: ${err.message}` });
      return;
    }
    console.error("[error]", err);
    const message =
      err instanceof Error ? err.message : "Internal server error";
    res.status(400).json({ error: message });
  };
  app.use(errorHandler);

  return app;
}
