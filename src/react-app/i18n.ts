import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import id from "../shared/i18n/id.json";
import en from "../shared/i18n/en.json";
import type { Lang } from "../shared/format";

const COOKIE = "kk_lang";
const isLang = (v: unknown): v is Lang => v === "id" || v === "en";

// ?lang= at load stays chosen after in-app navigation drops it from the URL (e.g. creator page → status page).
const queryLang = new URLSearchParams(location.search).get("lang");

// ?lang= → kk_lang cookie → the creator's default (applyDefaultLang, once /api/page loads) → "id".
function chosenLang(): Lang | null {
	const q = new URLSearchParams(location.search).get("lang") ?? queryLang;
	if (isLang(q)) return q;
	const c = document.cookie.match(/(?:^|; )kk_lang=(id|en)/)?.[1];
	return isLang(c) ? c : null;
}

/** The creator's default language, unless the visitor picked one. */
export function applyDefaultLang(lang: Lang) {
	if (!chosenLang()) void i18n.changeLanguage(lang);
}

export function setLang(lang: Lang) {
	document.cookie = `${COOKIE}=${lang}; Path=/; Max-Age=31536000; SameSite=Lax`;
	void i18n.changeLanguage(lang);
}

i18n.on("languageChanged", (lng) => {
	document.documentElement.lang = lng;
});

void i18n.use(initReactI18next).init({
	resources: { id: { translation: id }, en: { translation: en } },
	lng: chosenLang() ?? "id",
	fallbackLng: "id",
	interpolation: { escapeValue: false },
});

export default i18n;
