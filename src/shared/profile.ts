// The creator profile from setup step 3 (and page settings later). Checked the same way by the API and the SPA.
import { DEFAULT_ACCENT } from "./accent";
import type { Lang } from "./format";

export interface Profile {
	name: string;
	bio: string;
	/** "#rrggbb", lowercase */
	accent: string;
	/** Rupiah per coffee */
	price: number;
	/** The language new visitors see first */
	locale: Lang;
}

export const NAME_MAX = 50;
export const BIO_MAX = 500;
export const PRICE_MIN = 5_000;
export const PRICE_MAX = 1_000_000;
export const DEFAULT_PROFILE: Profile = { name: "", bio: "", accent: DEFAULT_ACCENT, price: PRICE_MIN, locale: "id" };

/** "Kayu manis" first; names are i18n keys under setup.profile.swatch. */
export const ACCENT_PRESETS = [
	["kayuManis", "#b4532a"],
	["gulaAren", "#8a5a2b"],
	["pandan", "#2f7a4f"],
	["laut", "#2f5d8a"],
	["talas", "#6a4bb0"],
	["rosela", "#8f3b4f"],
] as const;

export type ProfileField = keyof Profile;

/** Trims and normalises the input; `fields` names what's wrong. */
export function checkProfile(input: Record<string, unknown>): { profile: Profile; fields: ProfileField[] } {
	const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
	const profile: Profile = {
		name: str(input.name),
		bio: str(input.bio),
		accent: str(input.accent).toLowerCase(),
		price: typeof input.price === "number" ? input.price : NaN,
		locale: input.locale === "en" ? "en" : "id",
	};
	const fields: ProfileField[] = [];
	// "Creator" is the placeholder name; the page must carry the creator's own.
	if (!profile.name || profile.name.length > NAME_MAX || profile.name.toLowerCase() === "creator") fields.push("name");
	if (profile.bio.length > BIO_MAX) fields.push("bio");
	if (!/^#[0-9a-f]{6}$/.test(profile.accent)) fields.push("accent");
	if (!Number.isInteger(profile.price) || profile.price < PRICE_MIN || profile.price > PRICE_MAX) fields.push("price");
	if (input.locale !== "id" && input.locale !== "en") fields.push("locale");
	return { profile, fields };
}
