import { useTranslation } from "react-i18next";
import { setLang } from "../i18n";
import type { Lang } from "../../shared/format";

const LANGS: Lang[] = ["id", "en"];

export function LangSwitch() {
	const { t, i18n } = useTranslation();
	return (
		<div
			role="group"
			aria-label={t("common.langSwitch")}
			className="inline-flex gap-0.5 rounded-full border border-border bg-surface/90 p-[3px] shadow-sm backdrop-blur-md"
		>
			{LANGS.map((lang) => (
				<button
					key={lang}
					type="button"
					lang={lang}
					aria-pressed={i18n.language === lang}
					onClick={() => setLang(lang)}
					className="min-h-control-sm min-w-11 rounded-full px-2 text-xs font-bold tracking-wide text-muted hover:text-text aria-pressed:bg-inverse aria-pressed:text-text-inverse"
				>
					{lang.toUpperCase()}
				</button>
			))}
		</div>
	);
}
