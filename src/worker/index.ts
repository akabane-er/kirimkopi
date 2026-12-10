import { Hono } from "hono";

const app = new Hono<{ Bindings: Env }>();

app.get("/api/health", (c) => c.json({ ok: true }));

// Unknown API and image paths must not fall through to the SPA's index.html.
app.all("/api/*", (c) => c.json({ error: "not_found" }, 404));
app.all("/img/*", (c) => c.notFound());

export default app;
