import { Route, Routes, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { AdminGate, Login } from "./Admin";
import { Icon } from "./components/Icon";
import { Setup } from "./Setup";
import { LangSwitch } from "./components/LangSwitch";
import { ThemeToggle } from "./components/ThemeToggle";

// Placeholder pages; each one is built in its own ticket.
function Page({ title }: { title: string }) {
	return (
		<main className="mx-auto max-w-form p-gutter">
			<h1>{title}</h1>
		</main>
	);
}

function TipStatus() {
	const { orderId } = useParams();
	return <Page title={`Tip ${orderId}`} />;
}

// Empty creator page: nothing is configured yet, so it shows the design's not-accepting state.
function CreatorPage() {
	const { t } = useTranslation();
	return (
		<main className="mx-auto max-w-form p-gutter">
			<div className="flex justify-end gap-2">
				<LangSwitch />
				<ThemeToggle />
			</div>
			<section className="mt-8 grid justify-items-center gap-3 rounded-xl bg-surface p-8 text-center shadow-sm">
				<span className="grid size-14 place-items-center rounded-full bg-accent-soft text-accent-ink">
					<Icon name="clock" className="size-7" />
				</span>
				<h2 className="text-xl">{t("public.notAccepting.title", { name: "kirimkopi" })}</h2>
				<p className="text-muted">{t("public.notAccepting.body")}</p>
			</section>
		</main>
	);
}

function NotFound() {
	const { t } = useTranslation();
	return <Page title={t("common.notFound")} />;
}

export default function App() {
	return (
		<Routes>
			<Route path="/" element={<CreatorPage />} />
			<Route path="/tip/:orderId" element={<TipStatus />} />
			<Route path="/ketentuan" element={<Page title="Ketentuan" />} />
			<Route path="/setup" element={<Setup />} />
			<Route path="/admin/login" element={<Login />} />
			<Route path="/admin/*" element={<AdminGate />} />
			<Route path="*" element={<NotFound />} />
		</Routes>
	);
}
