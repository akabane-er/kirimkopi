// GET /api/page: what the public creator page needs. Never the server key.
import { Hono } from "hono";
import { imageUrl } from "./images";
import { getSetting } from "./settings";

export const page = new Hono<{ Bindings: Env }>();

page.get("/", async (c) => {
	const [profile, midtrans, avatar, cover] = await Promise.all([
		getSetting(c.env.DB, "profile"),
		getSetting(c.env.DB, "midtrans"),
		getSetting(c.env.DB, "avatar"),
		getSetting(c.env.DB, "cover"),
	]);
	return c.json({
		profile,
		avatar: imageUrl(avatar),
		cover: imageUrl(cover),
		tipping: {
			// shortcut: Production with empty contact fields should also refuse; AKA-47 adds that gate.
			acceptingTips: profile !== null && midtrans !== null,
			mode: midtrans?.mode ?? null,
			clientKey: midtrans?.client_key ?? null,
		},
	});
});
