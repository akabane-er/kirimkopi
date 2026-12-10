import { useTranslation } from "react-i18next";
import { Icon } from "./Icon";

// Flips light/dark from the resolved mode. index.html restores the saved choice before first paint.
function toggle() {
	const html = document.documentElement;
	const dark =
		html.dataset.theme === "dark" ||
		(!html.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
	const next = dark ? "light" : "dark";
	html.dataset.theme = next;
	try {
		localStorage.setItem("kk_theme", next);
	} catch {
		// private mode: the choice just isn't remembered
	}
}

export function ThemeToggle() {
	const { t } = useTranslation();
	return (
		<button
			type="button"
			onClick={toggle}
			aria-label={t("common.themeToggle")}
			className="inline-grid size-tap place-items-center rounded-full border border-border bg-surface/90 text-text shadow-sm backdrop-blur-md transition ease-spring hover:bg-surface-sunken active:-rotate-20"
		>
			<Icon name="moon" className="size-5 dark:hidden" />
			<Icon name="sun" className="hidden size-5 dark:block" />
		</button>
	);
}
