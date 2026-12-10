import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import id from "../shared/i18n/id.json";
import en from "../shared/i18n/en.json";
import type { Lang } from "../shared/format";

const COOKIE = "kk_lang";
const isLang = (v: unknown): v is Lang => v === "id" || v === "en";

// ?lang= → kk_lang cookie → default. shortcut: default is "id" until settings.default_locale comes from /api/page (AKA-38).
function initialLang(): Lang {
	const q = new URLSearchParams(location.search).get("lang");
	if (isLang(q)) return q;
	const c = document.cookie.match(/(?:^|; )kk_lang=(id|en)/)?.[1];
	return isLang(c) ? c : "id";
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
	lng: initialLang(),
	fallbackLng: "id",
	interpolation: { escapeValue: false },
});

export default i18n;
