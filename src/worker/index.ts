import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { auth } from "./auth";
import { img } from "./images";
import { page } from "./page";
import { setup } from "./setup";
import { tips } from "./tips";
import { webhook } from "./webhook";

const app = new Hono<{ Bindings: Env }>();

// The API reads JSON whatever the Content-Type, so refuse cross-site form posts.
app.use("/api/*", csrf());

app.get("/api/health", (c) => c.json({ ok: true }));
app.route("/api/admin", auth);
app.route("/api/setup", setup);
app.route("/api/page", page);
app.route("/api/tips", tips);
app.route("/api/midtrans", webhook);
app.route("/img", img);

// Unknown API and image paths must not fall through to the SPA's index.html.
app.all("/api/*", (c) => c.json({ error: "not_found" }, 404));
app.all("/img/*", (c) => c.notFound());

export default app;
