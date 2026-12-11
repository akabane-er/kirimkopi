import { useEffect, useState } from "react";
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
// shortcut: only the images from /api/page; AKA-38 builds the full profile header.
function CreatorPage() {
	const { t } = useTranslation();
	const [page, setPage] = useState<{ avatar: string | null; cover: string | null } | null>(null);
	useEffect(() => {
		fetch("/api/page")
			.then((res) => res.json())
			.then(setPage, () => {});
	}, []);
	return (
		<main className="mx-auto max-w-form p-gutter">
			<div className="flex justify-end gap-2">
				<LangSwitch />
				<ThemeToggle />
			</div>
			{page?.cover && <img src={page.cover} alt="" className="mt-4 h-cover w-full rounded-xl object-cover" />}
			{page?.avatar && (
				<img
					src={page.avatar}
					alt=""
					className={`mx-auto size-24 rounded-full object-cover shadow-md ring-4 ring-surface ${page.cover ? "-mt-12" : "mt-4"} relative`}
				/>
			)}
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
