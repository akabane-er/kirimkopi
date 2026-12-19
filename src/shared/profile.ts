// The creator profile from setup step 3 (and page settings later). Checked the same way by the API and the SPA.
import { DEFAULT_ACCENT } from "./accent";
import type { Lang } from "./format";
import { EMAIL } from "./validate";

/** Icons are kk-s-<type> in icons.svg. */
export const LINK_TYPES = ["instagram", "youtube", "tiktok", "x", "twitch", "threads", "facebook", "github", "website", "other"] as const;
export type LinkType = (typeof LINK_TYPES)[number];
/** Shown as is; website and other get a translated label (admin) or the host (public page). */
export const LINK_BRANDS: Partial<Record<LinkType, string>> = {
	instagram: "Instagram",
	youtube: "YouTube",
	tiktok: "TikTok",
	x: "X",
	twitch: "Twitch",
	threads: "Threads",
	facebook: "Facebook",
	github: "GitHub",
};
export interface SocialLink {
	type: LinkType;
	url: string;
}

export interface Profile {
	name: string;
	bio: string;
	/** "#rrggbb", lowercase */
	accent: string;
	/** Rupiah per coffee */
	price: number;
	/** The language new visitors see first */
	locale: Lang;
	links: SocialLink[];
	/** Contact fields for the Ketentuan page; empty when not filled in. */
	legalName: string;
	email: string;
	whatsapp: string;
	city: string;
	/** Show the "Made with kirimkopi" footer link. */
	credit: boolean;
}

export const NAME_MAX = 50;
export const BIO_MAX = 500;
export const PRICE_MIN = 5_000;
export const PRICE_MAX = 1_000_000;
export const LINKS_MAX = 8;
export const URL_MAX = 300;
export const CONTACT_MAX = 100;
export const DEFAULT_PROFILE: Profile = {
	name: "",
	bio: "",
	accent: DEFAULT_ACCENT,
	price: PRICE_MIN,
	locale: "id",
	links: [],
	legalName: "",
	email: "",
	whatsapp: "",
	city: "",
	credit: true,
};

/** "Kayu manis" first; names are i18n keys under setup.profile.swatch. */
export const ACCENT_PRESETS = [
	["kayuManis", "#b4532a"],
	["gulaAren", "#8a5a2b"],
	["pandan", "#2f7a4f"],
	["laut", "#2f5d8a"],
	["talas", "#6a4bb0"],
	["rosela", "#8f3b4f"],
] as const;

export const CONTACT_FIELDS = ["legalName", "email", "whatsapp", "city"] as const;
/** Contact fields still empty. Production mode takes no tips until there are none (the Ketentuan page needs them). */
export const missingContact = (profile: Partial<Profile>) => CONTACT_FIELDS.filter((f) => !profile[f]);

/** `links.3` is the fourth link's URL. */
export type ProfileField = keyof Profile | `links.${number}`;

const isHttps = (url: string) => {
	try {
		return new URL(url).protocol === "https:";
	} catch {
		return false;
	}
};

/** Trims and normalises the input; `fields` names what's wrong. */
export function checkProfile(input: Record<string, unknown>): { profile: Profile; fields: ProfileField[] } {
	const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
	const rows = (Array.isArray(input.links) ? input.links : []).map((l: Partial<Record<keyof SocialLink, unknown>> | null) => ({
		type: LINK_TYPES.find((t) => t === l?.type) ?? "other",
		url: str(l?.url),
	}));
	const profile: Profile = {
		name: str(input.name),
		bio: str(input.bio),
		accent: str(input.accent).toLowerCase(),
		price: typeof input.price === "number" ? input.price : NaN,
		locale: input.locale === "en" ? "en" : "id",
		links: rows.filter((l) => l.url), // rows left empty are dropped rather than refused
		legalName: str(input.legalName),
		email: str(input.email),
		whatsapp: str(input.whatsapp),
		city: str(input.city),
		credit: input.credit !== false,
	};
	const fields: ProfileField[] = [];
	// "Creator" is the placeholder name; the page must carry the creator's own.
	if (!profile.name || profile.name.length > NAME_MAX || profile.name.toLowerCase() === "creator") fields.push("name");
	if (profile.bio.length > BIO_MAX) fields.push("bio");
	if (!/^#[0-9a-f]{6}$/.test(profile.accent)) fields.push("accent");
	if (!Number.isInteger(profile.price) || profile.price < PRICE_MIN || profile.price > PRICE_MAX) fields.push("price");
	if (input.locale !== "id" && input.locale !== "en") fields.push("locale");
	if (profile.links.length > LINKS_MAX) fields.push("links");
	// Indexed by the row as sent, empty rows included, so the form can mark the right one.
	rows.forEach((l, i) => {
		if (l.url && (l.url.length > URL_MAX || !isHttps(l.url))) fields.push(`links.${i}`);
	});
	for (const f of ["legalName", "city"] as const) if (profile[f].length > CONTACT_MAX) fields.push(f);
	if (profile.email && (profile.email.length > CONTACT_MAX || !EMAIL.test(profile.email))) fields.push("email");
	if (profile.whatsapp && !/^\+?[\d\s-]{8,20}$/.test(profile.whatsapp)) fields.push("whatsapp");
	return { profile, fields };
}
