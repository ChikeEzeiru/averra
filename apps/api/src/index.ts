/// <reference path="../worker-configuration.d.ts" />
import { Hono } from "hono";
import { cors } from "hono/cors";
import { logger } from "hono/logger";
import { createDb, files, users } from "@averra/db";
import { desc, eq } from "drizzle-orm";

type AppEnv = { Bindings: Env & { DATABASE_URL: string } };

const app = new Hono<AppEnv>()
  .use(logger())
  .use("*", (c, next) =>
    cors({ origin: c.env.CORS_ORIGINS.split(",").map((o) => o.trim()) })(c, next),
  )

  .get("/health", (c) => c.json({ ok: true }))

  // ---- Neon via Drizzle ----
  .get("/users", async (c) => {
    const db = createDb(c.env.DATABASE_URL);
    const rows = await db.select().from(users).orderBy(desc(users.createdAt)).limit(50);
    return c.json(rows);
  })

  // ---- R2 ----
  .put("/files/:key{.+}", async (c) => {
    const key = c.req.param("key");
    const contentType = c.req.header("content-type") ?? "application/octet-stream";
    const obj = await c.env.BUCKET.put(key, c.req.raw.body, { httpMetadata: { contentType } });
    if (!obj) return c.json({ error: "upload failed" }, 500);

    const db = createDb(c.env.DATABASE_URL);
    const [row] = await db
      .insert(files)
      .values({ key, contentType, size: obj.size })
      .onConflictDoUpdate({ target: files.key, set: { contentType, size: obj.size } })
      .returning();
    return c.json(row, 201);
  })
  .get("/files/:key{.+}", async (c) => {
    const obj = await c.env.BUCKET.get(c.req.param("key"));
    if (!obj) return c.json({ error: "not found" }, 404);
    const headers = new Headers();
    obj.writeHttpMetadata(headers);
    headers.set("etag", obj.httpEtag);
    return new Response(obj.body, { headers });
  })
  .delete("/files/:key{.+}", async (c) => {
    const key = c.req.param("key");
    await c.env.BUCKET.delete(key);
    await createDb(c.env.DATABASE_URL).delete(files).where(eq(files.key, key));
    return c.body(null, 204);
  });

export default app;
export type AppType = typeof app;
