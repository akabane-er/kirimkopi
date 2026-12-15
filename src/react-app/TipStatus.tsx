// Payment status at /tip/:orderId (docs/design/screens/public/payment-status.html). Polls GET /api/tips/:orderId;
// only the stored status counts, never what the Snap pop-up said.
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { loadPage, type PageData } from "./page";
import { BTN_PRIMARY, BTN_SECONDARY, CARD, SKELETON } from "./components/classes";
import { Icon } from "./components/Icon";
import { LangSwitch } from "./components/LangSwitch";
import { ThemeToggle } from "./components/ThemeToggle";
import { Alert, Avatar, Spinner } from "./components/ui";
import { formatRupiah } from "../shared/format";

interface Tip {
	orderId: string;
	status: "pending" | "paid" | "failed" | "expired" | "refunded";
	amount: number;
	coffees: number | null;
	name: string | null;
}
type View = Tip["status"] | "loading" | "not-found" | "timeout";

const POLL_MS = 3_000;
const GIVE_UP_MS = 30 * 60_000;

const HERO: Record<Exclude<View, "loading">, [icon: string, tone: string]> = {
	pending: ["cup", "bg-warning-soft text-warning"],
	timeout: ["clock", "bg-warning-soft text-warning"],
	paid: ["heart", "bg-accent-soft-strong text-accent-ink"],
	failed: ["x-circle", "bg-danger-soft text-danger"],
	expired: ["hourglass", "bg-surface-sunken text-muted"],
	refunded: ["receipt", "bg-surface-sunken text-muted"],
	"not-found": ["receipt", "bg-surface-sunken text-muted"],
};
const BADGE: Record<Tip["status"], string> = {
	pending: "bg-warning-soft text-warning",
	paid: "bg-success-soft text-success",
	failed: "bg-danger-soft text-danger",
	expired: "text-muted shadow-[inset_0_0_0_1px_var(--kk-color-border-strong)]",
	refunded: "text-muted shadow-[inset_0_0_0_1px_var(--kk-color-border-strong)]",
};

export function TipStatus() {
	const { orderId = "" } = useParams();
	const { t } = useTranslation();
	const [page, setPage] = useState<PageData | null>(null);
	const [tip, setTip] = useState<Tip | "not-found" | null>(null);
	const [offline, setOffline] = useState(false);
	const [gaveUp, setGaveUp] = useState(false);
	const [round, setRound] = useState(0); // "Check again" starts a new round of polling

	useEffect(() => {
		loadPage().then(setPage, () => {}); // the header falls back to "KirimKopi"
	}, []);

	useEffect(() => {
		let stopped = false;
		let timer: ReturnType<typeof setTimeout>;
		const started = Date.now();
		async function poll() {
			try {
				const res = await fetch(`/api/tips/${encodeURIComponent(orderId)}`);
				if (stopped) return;
				if (res.status === 404) return setTip("not-found");
				if (!res.ok) throw new Error(String(res.status));
				const next = (await res.json()) as Tip;
				if (stopped) return;
				setTip(next);
				setOffline(false);
				if (next.status !== "pending") return;
			} catch {
				if (stopped) return;
				setOffline(true);
			}
			if (Date.now() - started > GIVE_UP_MS) return setGaveUp(true);
			timer = setTimeout(poll, POLL_MS);
		}
		void poll();
		return () => {
			stopped = true;
			clearTimeout(timer);
		};
	}, [orderId, round]);

	const creator = page?.profile?.name ?? "KirimKopi";
	const view: View =
		tip === null ? "loading" : tip === "not-found" ? "not-found" : tip.status === "pending" && gaveUp ? "timeout" : tip.status;
	const waiting = view === "pending" || view === "loading";

	useEffect(() => {
		document.title = `${t(view === "loading" ? "status.loading" : `status.${view === "not-found" ? "notFound" : view}.title`)} · ${creator}`;
	}, [t, view, creator]);

	let title = "";
	let lead = "";
	if (typeof tip === "object" && tip && view === "paid") {
		title = tip.name ? t("status.paid.titleNamed", { name: tip.name }) : t("status.paid.title");
		const what = tip.coffees ? t("public.tipBox.coffees", { count: tip.coffees }) : formatRupiah(tip.amount);
		lead = t("status.paid.lead", { what, creator });
	} else if (view !== "loading") {
		const key = view === "not-found" ? "notFound" : view;
		title = t(`status.${key}.title`);
		lead = t(`status.${key}.lead`, { creator });
	}

	return (
		<div className="grid min-h-dvh grid-rows-[auto_1fr_auto] bg-[radial-gradient(120%_50%_at_50%_-10%,var(--kk-accent-soft-strong),transparent_70%)]">
			<header className="mx-auto flex w-full max-w-prose items-center justify-between gap-3 px-gutter py-3">
				<Link to="/" className="inline-flex min-h-tap min-w-0 items-center gap-2 text-sm font-semibold text-text no-underline">
					<Avatar name={creator} src={page?.avatar ?? null} className="size-8 text-xs" />
					<span className="truncate">{creator}</span>
				</Link>
				<div className="flex items-center gap-2">
					<LangSwitch />
					<ThemeToggle />
				</div>
			</header>

			<main className="grid content-start justify-items-center px-gutter pt-4 pb-10 sm:content-center">
				<section aria-live="polite" className={`${CARD} w-full max-w-form text-center`}>
					{view === "loading" ? (
						<div aria-busy="true" aria-label={t("status.loading")} className="grid justify-items-center gap-3">
							<span aria-hidden="true" className={`${SKELETON} mb-1 size-24 rounded-full`} />
							<span aria-hidden="true" className={`${SKELETON} h-5 w-3/5 rounded-sm`} />
							<span aria-hidden="true" className={`${SKELETON} h-3 w-11/12 rounded-sm`} />
							<span aria-hidden="true" className={`${SKELETON} h-3 w-3/4 rounded-sm`} />
							<span aria-hidden="true" className={`${SKELETON} mt-3 h-24 w-full rounded-lg`} />
						</div>
					) : (
						<>
							<div className={`mx-auto mb-4 grid size-24 place-items-center rounded-full ${HERO[view][1]}`}>
								<Icon name={HERO[view][0]} className="size-12" />
							</div>
							<h1 className="text-3xl lg:text-3xl">{title}</h1>
							<p className="mt-2 text-muted">{lead}</p>
						</>
					)}

					{view === "pending" && (
						<ol className="mt-5 grid gap-2 text-left text-sm">
							{(["step1", "step2", "step3"] as const).map((step, i) => (
								<li key={step} className="flex items-start gap-3">
									<span className="grid size-6 flex-none place-items-center rounded-full bg-accent-soft-strong text-xs font-bold">
										{i + 1}
									</span>
									{t(`status.pending.${step}`)}
								</li>
							))}
						</ol>
					)}

					{waiting &&
						(offline ? (
							<div className="mt-4 text-left">
								<Alert tone="warning" icon="wifi" title={t("status.pending.offlineTitle")}>
									{t("status.pending.offlineBody")}
								</Alert>
							</div>
						) : (
							view === "pending" && (
								<p className="mt-5 inline-flex items-center gap-2 text-sm text-muted">
									<Spinner />
									{t("status.pending.checking")}
								</p>
							)
						))}

					{typeof tip === "object" && tip && (
						<dl className="mt-6 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 rounded-lg bg-surface-sunken p-4 text-left text-sm">
							<dt className="text-muted">{t("status.summary.coffees")}</dt>
							<dd className="text-right font-semibold">{tip.coffees ? t("public.tipBox.coffees", { count: tip.coffees }) : "–"}</dd>
							<dt className="text-muted">{t("status.summary.amount")}</dt>
							<dd className="text-right font-semibold tabular-nums">{formatRupiah(tip.amount)}</dd>
							<dt className="text-muted">{t("status.summary.status")}</dt>
							<dd className="text-right">
								<span
									className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap ${BADGE[tip.status]} ${tip.status === "expired" || tip.status === "refunded" ? "" : "before:size-1.5 before:rounded-full before:bg-current"}`}
								>
									{t(`status.badge.${tip.status}`)}
								</span>
							</dd>
							<dt className="text-muted">{t("status.summary.orderId")}</dt>
							<dd className="text-right font-mono text-xs [overflow-wrap:anywhere]">{tip.orderId}</dd>
						</dl>
					)}

					{view !== "loading" && (
						<div className="mt-6 grid gap-2">
							{view === "timeout" && (
								<button
									type="button"
									onClick={() => {
										setGaveUp(false);
										setRound((r) => r + 1);
									}}
									className={`${BTN_PRIMARY} text-lg`}
								>
									<Icon name="refresh" />
									{t("status.timeout.checkAgain")}
								</button>
							)}
							{(view === "failed" || view === "expired") && (
								<Link to="/" className={`${BTN_PRIMARY} text-lg no-underline`}>
									<Icon name="cup" />
									{t("status.sendAgain")}
								</Link>
							)}
							{view === "pending" ? (
								<p className="text-sm text-muted">{t("status.pending.canClose")}</p>
							) : (
								<Link to="/" className={`${BTN_SECONDARY} text-text no-underline`}>
									<Icon name="arrow-left" className="size-4" />
									{t("status.back", { creator })}
								</Link>
							)}
						</div>
					)}
				</section>
			</main>

			<footer className="px-gutter pt-6 pb-10 text-center text-sm">
				<a href="https://github.com/akabane-er/kirimkopi" className="inline-flex items-center gap-1.5 text-muted no-underline hover:text-text">
					{t("public.footer.madeWith")}
					<Icon name="logo" className="size-5 text-text" />
					<span className="font-display font-bold text-text">
						Kirim<span className="text-accent-ink">Kopi</span>
					</span>
				</a>
			</footer>
		</div>
	);
}
