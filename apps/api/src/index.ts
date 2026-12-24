/// <reference path="../worker-configuration.d.ts" />
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { accessRoutes } from "./auth/access";
import { inviteRoutes } from "./auth/invites";
import { authRoutes } from "./auth/routes";
import { setupAccessRoutes } from "./auth/setup-access";
import { twoStepRoutes } from "./auth/two-step";
import { workspaceRoutes } from "./auth/workspace";
import type { AuthEnv } from "./auth/auth";

type AppEnv = { Bindings: Env & AuthEnv & { PERSONAL_EMAIL_ALLOWLIST?: string } };

const app = new Hono<AppEnv>()
  .use(logger())
  .use("*", (c, next) =>
    cors({ origin: c.env.CORS_ORIGINS.split(",").map((o) => o.trim()), credentials: true })(c, next),
  )

  .get("/health", (c) => c.json({ ok: true }))

  // ---- Accounts: sign-up, sign-in, sessions ----
  .route("/", authRoutes)
  .route("/", twoStepRoutes)
  .route("/", inviteRoutes)
  .route("/", accessRoutes)
  .route("/", workspaceRoutes)
  .route("/", setupAccessRoutes);

export default app;
export type AppType = typeof app;
