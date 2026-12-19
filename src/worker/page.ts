// GET /api/page: what the public creator page needs. Never the server key.
import { Hono } from "hono";
import { imageUrl } from "./images";
import { getSetting, putSetting, type MidtransSettings } from "./settings";
import { checkProfile, DEFAULT_PROFILE, missingContact, type Profile } from "../shared/profile";

/** Needs a profile and Midtrans keys; in production also every Ketentuan contact field. Used by the page and POST /api/tips. */
export const acceptingTips = (profile: Profile | null, midtrans: MidtransSettings | null) =>
	profile !== null && midtrans !== null && (midtrans.mode !== "production" || missingContact(profile).length === 0);

export const page = new Hono<{ Bindings: Env }>();

page.get("/", async (c) => {
	const [profile, midtrans, avatar, cover] = await Promise.all([
		getSetting(c.env.DB, "profile"),
		getSetting(c.env.DB, "midtrans"),
		getSetting(c.env.DB, "avatar"),
		getSetting(c.env.DB, "cover"),
	]);
	return c.json({
		profile: profile && { ...DEFAULT_PROFILE, ...profile }, // profiles saved before a field existed get its default
		avatar: imageUrl(avatar),
		cover: imageUrl(cover),
		tipping: {
			acceptingTips: acceptingTips(profile, midtrans),
			mode: midtrans?.mode ?? null,
			clientKey: midtrans?.client_key ?? null,
		},
	});
});

/** PUT /api/admin/profile: page settings. Mounted behind the admin session. */
export const pageSettings = new Hono<{ Bindings: Env }>();

pageSettings.put("/profile", async (c) => {
	const body = await c.req.json<Record<string, unknown> | null>().catch(() => null);
	const { profile, fields } = checkProfile(body ?? {});
	if (fields.length) return c.json({ error: "invalid", fields }, 400);
	await putSetting(c.env.DB, "profile", profile);
	return c.json({ profile });
});
