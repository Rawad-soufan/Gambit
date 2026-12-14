import cors from "cors";
import express from "express";
import { errorResponse, HttpError } from "./http.js";
import { authRoutes, requireUser } from "./routes/auth.js";
import { liftRoutes } from "./routes/lifts.js";

export function createApp(prisma, secret, webOrigins = []) {
  const app = express();
  app.disable("x-powered-by");
  app.use(cors({ origin: webOrigins.length ? webOrigins : "*" }));
  app.use(express.json({ limit: "16kb" }));
  app.get("/health", (_request, response) => response.json({ data: { status: "ok" } }));
  app.use("/auth", authRoutes(prisma, secret));
  app.use("/lifts", requireUser(secret), liftRoutes(prisma));
  app.use((_request, _response, next) => next(new HttpError(404, "NOT_FOUND", "That API route could not be found.")));
  app.use(errorResponse);
  return app;
}
