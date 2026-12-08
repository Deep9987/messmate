import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import { ZodError } from "zod";
import { HttpError } from "./lib/auth.js";
import { ensureReady } from "./lib/bootstrap.js";
import { keepFresh } from "./lib/meals.js";
import { authRouter } from "./routes/auth.js";
import { managerRouter } from "./routes/manager.js";
import { publicRouter } from "./routes/public.js";
import { studentRouter } from "./routes/student.js";

const app = express();

app.use(cors({ origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(",") : true }));
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, service: "messmate-api", time: new Date().toISOString() });
});

// First request creates the tables and demo data; later requests keep the demo fresh
app.use("/api", async (_req, _res, next) => {
  await ensureReady();
  await keepFresh();
  next();
});

app.use("/api/public", publicRouter);
app.use("/api/auth", authRouter);
app.use("/api/student", studentRouter);
app.use("/api/manager", managerRouter);

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "Not found" });
});

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError) {
    const issue = err.issues[0];
    return res.status(400).json({ error: `${issue.path.join(".") || "input"}: ${issue.message}` });
  }
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err instanceof SyntaxError) return res.status(400).json({ error: "Invalid JSON" });
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server" });
});

export default app;
