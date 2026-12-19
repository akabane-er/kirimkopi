import { useEffect, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { Icon } from "./components/Icon";
import { BTN_SECONDARY_SM, SKELETON } from "./components/classes";
import { Alert, Avatar, StatusBadge, type TipState } from "./components/ui";
import { formatDateTime, formatRupiah, type Lang } from "../shared/format";

interface Stats {
	name: string;
	price: number | null;
	mode: "sandbox" | "production" | null;
	acceptingTips: boolean;
	missingContact: ("legalName" | "email" | "whatsapp" | "city")[];
	paidTotal: number;
	paidCount: number;
	coffeesTotal: number;
	thisMonth: number;
	thisMonthCount: number;
	lastMonth: number;
	lastMonthStart: number;
	recent: {
		id: string;
		name: string | null;
		coffees: number | null;
		amount: number;
		message: string | null;
		status: TipState;
		createdAt: number;
	}[];
}

const TILE = "grid content-start gap-1 rounded-xl border p-4 shadow-sm lg:p-5";
const SECTION = "rounded-xl border border-border bg-surface p-5 shadow-sm sm:p-6";
const SMALL_LINK = "text-sm font-semibold";

/** /admin, from docs/design/screens/admin/dashboard.html. */
export function Dashboard() {
	const { t, i18n } = useTranslation();
	const navigate = useNavigate();
	const [stats, setStats] = useState<Stats | null>(null);
	const [failed, setFailed] = useState(false);
	const [round, setRound] = useState(0);

	useEffect(() => {
		fetch("/api/admin/stats")
			.then((res) => {
				if (res.status === 401) return navigate("/admin/login", { replace: true });
				if (!res.ok) throw res;
				return res.json().then(setStats);
			})
			.catch(() => setFailed(true));
	}, [navigate, round]);

	const lang = i18n.language as Lang;
	const off = stats !== null && !stats.acceptingTips;
	const needsContact = off && stats.missingContact.length > 0;
	const delta = stats && stats.lastMonth > 0 ? Math.round(((stats.thisMonth - stats.lastMonth) / stats.lastMonth) * 100) : null;

	return (
		<>
			<title>{t("admin.dashboard.pageTitle")}</title>
			<header className="grid gap-1">
				<h1 className="text-2xl lg:text-3xl">
					{stats?.name ? t("admin.dashboard.hello", { name: stats.name.split(" ")[0] }) : t("admin.nav.overview")}
				</h1>
				<p className="max-w-prose text-sm text-muted">{t("admin.dashboard.lead")}</p>
			</header>

			{needsContact && (
				<Alert
					tone="warning"
					icon="alert"
					title={t("admin.dashboard.contactTitle")}
					action={
						<Link to="/admin/page" className={`${BTN_SECONDARY_SM} text-text no-underline`}>
							<Icon name="palette" className="size-4" />
							{t("admin.dashboard.fillContact")}
						</Link>
					}
				>
					{t("admin.dashboard.contactBody", {
						fields: stats.missingContact.map((f) => t(`admin.page.${f}`)).join(", "),
					})}
				</Alert>
			)}
			{off && !needsContact && (
				<Alert
					tone="warning"
					icon="alert"
					title={t("admin.dashboard.notAcceptingTitle")}
					action={
						<Link to="/admin/integrations" className={`${BTN_SECONDARY_SM} text-text no-underline`}>
							<Icon name="plug" className="size-4" />
							{t("admin.dashboard.connect")}
						</Link>
					}
				>
					{t("admin.dashboard.notAcceptingBody")}
				</Alert>
			)}

			{failed ? (
				<section role="alert" className={`${SECTION} grid justify-items-center gap-3 py-10 text-center`}>
					<span className="grid size-14 place-items-center rounded-full bg-danger-soft text-danger">
						<Icon name="wifi" className="size-7" />
					</span>
					<h2 className="text-lg">{t("admin.dashboard.errorTitle")}</h2>
					<p className="max-w-prose text-sm text-muted">{t("admin.dashboard.errorBody")}</p>
					<button
						type="button"
						onClick={() => {
							setFailed(false);
							setRound((r) => r + 1);
						}}
						className={BTN_SECONDARY_SM}
					>
						<Icon name="refresh" className="size-4" />
						{t("admin.dashboard.retry")}
					</button>
				</section>
			) : (
				<>
					{stats ? (
						<section aria-label={t("admin.dashboard.statsLabel")} className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
							<Tile feature label={t("admin.dashboard.thisMonth")} value={formatRupiah(stats.thisMonth)}>
								{delta === null ? (
									t("admin.dashboard.noLastMonth")
								) : (
									<>
										<span
											className={`rounded-full px-2 py-0.5 font-bold ${delta >= 0 ? "bg-success-soft text-success" : "bg-danger-soft text-danger"}`}
										>
											{delta >= 0 ? "▲" : "▼"} {Math.abs(delta)}%
										</span>
										{t("admin.dashboard.vsLastMonth", {
											month: new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "id-ID", {
												month: "short",
												timeZone: "Asia/Jakarta",
											}).format(stats.lastMonthStart),
											amount: formatRupiah(stats.lastMonth),
										})}
									</>
								)}
							</Tile>
							<Tile label={t("admin.dashboard.total")} value={formatRupiah(stats.paidTotal)}>
								{t("admin.dashboard.paidOnly")}
							</Tile>
							<Tile label={t("admin.dashboard.tips")} value={stats.paidCount.toLocaleString("id-ID")}>
								{t("admin.dashboard.tipsThisMonth", {
									count: stats.thisMonthCount,
								})}
							</Tile>
							<Tile label={t("admin.dashboard.coffees")} value={stats.coffeesTotal.toLocaleString("id-ID")}>
								{stats.price !== null &&
									t("admin.dashboard.perCoffee", {
										price: formatRupiah(stats.price),
									})}
							</Tile>
						</section>
					) : (
						<section
							aria-busy="true"
							aria-label={t("admin.dashboard.loadingStats")}
							className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4"
						>
							{[0, 1, 2, 3].map((i) => (
								<div key={i} aria-hidden="true" className={`${TILE} gap-2 border-border bg-surface`}>
									<span className={`${SKELETON} h-3 w-1/2 rounded-sm`} />
									<span className={`${SKELETON} h-8 w-4/5 rounded-sm`} />
									<span className={`${SKELETON} h-3 w-3/5 rounded-sm`} />
								</div>
							))}
						</section>
					)}

					<div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-6">
						<section aria-labelledby="recent-title" className={`${SECTION} grid gap-4`}>
							<div className="flex items-center justify-between gap-3">
								<h2 id="recent-title" className="text-lg">
									{t("admin.dashboard.recent")}
								</h2>
								{stats && stats.recent.length > 0 && (
									<Link to="/admin/tips" className={SMALL_LINK}>
										{t("admin.dashboard.seeAll")}
									</Link>
								)}
							</div>
							{!stats ? (
								<ul aria-busy="true" className="grid gap-4">
									{[0, 1, 2].map((i) => (
										<li key={i} aria-hidden="true" className="flex items-center gap-3">
											<span className={`${SKELETON} size-10 rounded-full`} />
											<span className="grid flex-1 gap-1.5">
												<span className={`${SKELETON} h-3 w-1/2 rounded-sm`} />
												<span className={`${SKELETON} h-3 w-1/4 rounded-sm`} />
											</span>
											<span className={`${SKELETON} h-9 w-18 rounded-sm`} />
										</li>
									))}
								</ul>
							) : stats.recent.length === 0 ? (
								<div className="grid justify-items-center gap-2 py-6 text-center">
									<span className="grid size-14 place-items-center rounded-full bg-accent-soft text-accent-ink">
										<Icon name="cup" className="size-7" />
									</span>
									<h3 className="text-base">{t("admin.dashboard.emptyTitle")}</h3>
									<p className="max-w-prose text-sm text-muted">
										{t(off && !needsContact ? "admin.dashboard.emptyNotAccepting" : "admin.dashboard.emptyBody")}
									</p>
								</div>
							) : (
								<ul className="grid">
									{stats.recent.map((tip) => (
										<li
											key={tip.id}
											className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3 border-t border-border py-3 first:border-t-0 first:pt-0 last:pb-0"
										>
											{tip.name ? (
												<Avatar name={tip.name} src={null} className="size-10 text-sm" />
											) : (
												<span className="grid size-10 place-items-center rounded-full bg-surface-sunken text-muted">
													<Icon name="user" />
												</span>
											)}
											<div className="grid min-w-0 gap-0.5">
												<p className="text-sm">
													<strong>{tip.name ?? t("admin.dashboard.anonymous")}</strong> ·{" "}
													{tip.coffees ? t("public.tipBox.coffees", { count: tip.coffees }) : t("admin.dashboard.customAmount")}
												</p>
												<p className="text-xs text-muted">{formatDateTime(tip.createdAt, lang)}</p>
											</div>
											<div className="grid justify-items-end gap-1 text-right">
												<span className="font-bold whitespace-nowrap tabular-nums">{formatRupiah(tip.amount)}</span>
												<StatusBadge status={tip.status} />
											</div>
											{tip.message && <p className="col-start-2 col-end-4 mt-1 text-sm [overflow-wrap:anywhere]">{tip.message}</p>}
										</li>
									))}
								</ul>
							)}
						</section>

						<section aria-labelledby="int-title" className={`${SECTION} grid gap-4`}>
							<div className="flex items-center justify-between gap-3">
								<h2 id="int-title" className="text-lg">
									{t("admin.dashboard.integrations")}
								</h2>
								<Link to="/admin/integrations" className={SMALL_LINK}>
									{t("admin.dashboard.setUp")}
								</Link>
							</div>
							<dl className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 text-sm">
								<dt className="text-muted">Midtrans</dt>
								<dd className="text-right">
									{!stats ? (
										<span aria-hidden="true" className={`${SKELETON} h-3 w-24 rounded-sm`} />
									) : (
										<span
											className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold before:size-1.5 before:rounded-full before:bg-current ${stats.mode ? "bg-success-soft text-success" : "bg-danger-soft text-danger"}`}
										>
											{stats.mode
												? t("admin.dashboard.connected", {
														mode: t(`admin.dashboard.mode.${stats.mode}`),
													})
												: t("admin.dashboard.notConnected")}
										</span>
									)}
								</dd>
							</dl>
						</section>
					</div>
				</>
			)}
		</>
	);
}

function Tile({ label, value, feature, children }: { label: string; value: string; feature?: boolean; children?: ReactNode }) {
	return (
		<div className={`${TILE} ${feature ? "border-accent-ink/25 bg-accent-soft" : "border-border bg-surface"}`}>
			<p className="text-xs font-bold text-muted">{label}</p>
			<p className="font-display text-xl font-heading tabular-nums [overflow-wrap:anywhere] sm:text-2xl">{value}</p>
			<p className="flex flex-wrap items-center gap-1 text-xs text-muted">{children}</p>
		</div>
	);
}
