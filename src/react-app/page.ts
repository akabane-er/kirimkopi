// GET /api/page, shared by the creator page and the payment status page.
import { applyAccent } from "./accent";
import { applyDefaultLang } from "./i18n";
import type { MidtransMode } from "../shared/midtrans";
import type { Profile } from "../shared/profile";

export interface PageData {
	profile: Profile | null;
	avatar: string | null;
	cover: string | null;
	tipping: { acceptingTips: boolean; mode: MidtransMode | null; clientKey: string | null };
}

/** Loads the page data and applies the creator's accent and default language. */
export async function loadPage(): Promise<PageData> {
	const res = await fetch("/api/page");
	if (!res.ok) throw new Error(`GET /api/page: ${res.status}`);
	const data = (await res.json()) as PageData;
	if (data.profile) {
		applyAccent(data.profile.accent);
		applyDefaultLang(data.profile.locale);
	}
	return data;
}
