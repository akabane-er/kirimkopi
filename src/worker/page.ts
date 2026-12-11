// GET /api/page: what the public creator page needs. shortcut: images only; AKA-38 adds the profile, prices and mode.
import { Hono } from "hono";
import { imageUrl } from "./images";
import { getSetting } from "./settings";

export const page = new Hono<{ Bindings: Env }>();

page.get("/", async (c) =>
	c.json({
		avatar: imageUrl(await getSetting(c.env.DB, "avatar")),
		cover: imageUrl(await getSetting(c.env.DB, "cover")),
	}),
);
