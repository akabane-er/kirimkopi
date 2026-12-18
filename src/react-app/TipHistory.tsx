import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router";
import { Icon } from "./components/Icon";
import { BTN_PRIMARY, BTN_SECONDARY, BTN_SECONDARY_SM, INPUT, SKELETON } from "./components/classes";
import { Avatar, StatusBadge, type TipState } from "./components/ui";
import { formatDateTime, formatRupiah, WIB, type Lang } from "../shared/format";

interface Tip {
	id: string;
	name: string | null;
	coffees: number | null;
	amount: number;
	message: string | null;
	status: TipState;
	createdAt: number;
}
interface Page {
	total: number;
	tips: Tip[];
	next: string | null;
}

const STATUSES: TipState[] = ["paid", "pending", "expired", "failed", "refunded"];
const SECTION = "rounded-xl border border-border bg-surface p-5 shadow-sm sm:p-6";
const LABEL = "text-sm font-semibold";
// Below 768 px each row becomes a card of label/value lines (the design's .table-stack).
const TD =
	"px-3 py-3 align-top md:border-t md:border-border max-md:flex max-md:justify-between max-md:gap-3 max-md:px-0 max-md:py-0.5 max-md:before:text-xs max-md:before:font-semibold max-md:before:text-muted max-md:before:content-[attr(data-label)]";
const TH = "bg-surface-sunken px-3 py-2 text-left text-xs font-bold tracking-wide whitespace-nowrap text-muted uppercase";

/** /admin/tips, from docs/design/screens/admin/tips.html. */
export function TipHistory() {
	const { t, i18n } = useTranslation();
	const navigate = useNavigate();
	const [params, setParams] = useSearchParams();
	const [page, setPage] = useState<Page | null>(null);
	const [failed, setFailed] = useState(false);
	const [more, setMore] = useState(false);
	const [round, setRound] = useState(0);
	const filtered = ["status", "from", "to"].some((k) => params.get(k));
	const lang = i18n.language as Lang;

	async function load(before = "") {
		const q = new URLSearchParams(params);
		if (before) q.set("before", before);
		const res = await fetch(`/api/admin/tips?${q}`);
		if (res.status === 401) {
			navigate("/admin/login", { replace: true });
			return null;
		}
		if (!res.ok) throw res;
		return (await res.json()) as Page;
	}

	useEffect(() => {
		let live = true;
		load().then(
			(p) => live && p && setPage(p),
			() => live && setFailed(true),
		);
		return () => {
			live = false;
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps -- load reads params, which is the dependency
	}, [params, round]);

	async function loadMore() {
		if (!page?.next) return;
		setMore(true);
		try {
			const p = await load(page.next);
			if (p) setPage({ ...p, tips: [...page.tips, ...p.tips] });
		} catch {
			setFailed(true);
		} finally {
			setMore(false);
		}
	}

	function applyFilters(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();
		const form = new FormData(e.currentTarget);
		const next = new URLSearchParams();
		for (const k of ["status", "from", "to"]) if (form.get(k)) next.set(k, String(form.get(k)));
		setPage(null);
		setParams(next);
	}

	function clearFilters() {
		setPage(null);
		setParams(new URLSearchParams());
	}

	function retry() {
		setFailed(false);
		setPage(null);
		setRound((r) => r + 1);
	}

	return (
		<>
			<title>{t("admin.history.pageTitle")}</title>
			<div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
				<header className="grid gap-1">
					<h1 className="text-2xl lg:text-3xl">{t("admin.nav.tips")}</h1>
					<p className="max-w-prose text-sm text-muted">{t("admin.history.lead")}</p>
				</header>
				<ExportDialog />
			</div>

			{/* key: the inputs are uncontrolled, so remount them when the URL filters change (Clear, back button). */}
			<form
				key={params.toString()}
				role="search"
				aria-label={t("admin.history.filterLabel")}
				onSubmit={applyFilters}
				className="grid grid-cols-2 items-end gap-3 rounded-xl border border-border bg-surface p-4 max-[479px]:grid-cols-1 md:grid-cols-[2fr_1fr_1fr_auto]"
			>
				<label className="col-span-full grid gap-1.5 md:col-span-1">
					<span className={LABEL}>{t("admin.history.status")}</span>
					<select name="status" defaultValue={params.get("status") ?? ""} className={INPUT}>
						<option value="">{t("admin.history.allStatuses")}</option>
						{STATUSES.map((s) => (
							<option key={s} value={s}>
								{t(`status.badge.${s}`)}
							</option>
						))}
					</select>
				</label>
				<label className="grid gap-1.5">
					<span className={LABEL}>{t("admin.history.from")}</span>
					<input name="from" type="date" defaultValue={params.get("from") ?? ""} className={INPUT} />
				</label>
				<label className="grid gap-1.5">
					<span className={LABEL}>{t("admin.history.to")}</span>
					<input name="to" type="date" defaultValue={params.get("to") ?? ""} className={INPUT} />
				</label>
				<div className="col-span-full flex flex-wrap gap-2 md:col-span-1">
					<button type="submit" className={`${BTN_SECONDARY} flex-1`}>
						<Icon name="refresh" className="size-4" />
						{t("admin.history.apply")}
					</button>
					{filtered && (
						<button type="button" onClick={clearFilters} className={`${BTN_SECONDARY} flex-1`}>
							<Icon name="x" className="size-4" />
							{t("admin.history.clear")}
						</button>
					)}
				</div>
			</form>

			{failed ? (
				<Empty icon="wifi" tone="danger" title={t("admin.history.errorTitle")} body={t("admin.history.errorBody")}>
					<button type="button" onClick={retry} className={BTN_SECONDARY_SM}>
						<Icon name="refresh" className="size-4" />
						{t("admin.dashboard.retry")}
					</button>
				</Empty>
			) : !page ? (
				<ul aria-busy="true" aria-label={t("admin.history.loading")} className={`${SECTION} grid gap-4`}>
					{[0, 1, 2, 3, 4].map((i) => (
						<li key={i} aria-hidden="true" className="flex items-center gap-3">
							<span className={`${SKELETON} size-8 rounded-full`} />
							<span className="grid flex-1 gap-1.5">
								<span className={`${SKELETON} h-3 w-2/5 rounded-sm`} />
								<span className={`${SKELETON} h-3 w-3/5 rounded-sm`} />
							</span>
							<span className={`${SKELETON} h-8 w-20 rounded-sm`} />
						</li>
					))}
				</ul>
			) : page.total === 0 ? (
				filtered ? (
					<Empty icon="receipt" title={t("admin.history.noMatchTitle")} body={t("admin.history.noMatchBody")}>
						<button type="button" onClick={clearFilters} className={BTN_SECONDARY_SM}>
							<Icon name="x" className="size-4" />
							{t("admin.history.clear")}
						</button>
					</Empty>
				) : (
					<Empty icon="cup" title={t("admin.history.emptyTitle")} body={t("admin.history.emptyBody")} />
				)
			) : (
				<div className="overflow-x-auto rounded-xl border border-border bg-surface shadow-sm">
					<table className="w-full border-collapse text-sm max-md:block">
						<caption className="sr-only">{t("admin.history.caption")}</caption>
						<thead className="max-md:sr-only">
							<tr>
								<th scope="col" className={TH}>
									{t("admin.history.supporter")}
								</th>
								<th scope="col" className={TH}>
									{t("admin.history.time")}
								</th>
								<th scope="col" className={TH}>
									{t("admin.history.message")}
								</th>
								<th scope="col" className={`${TH} text-right`}>
									{t("admin.history.amount")}
								</th>
								<th scope="col" className={TH}>
									{t("admin.history.status")}
								</th>
							</tr>
						</thead>
						<tbody className="max-md:block">
							{page.tips.map((tip) => (
								<tr
									key={tip.id}
									className="hover:bg-surface-sunken/50 max-md:block max-md:border-t max-md:border-border max-md:px-4 max-md:py-3 max-md:first:border-t-0 max-md:hover:bg-transparent"
								>
									<td className={`${TD} max-md:pb-2 max-md:before:content-none`}>
										<span className="flex items-center gap-2 font-semibold">
											{tip.name ? (
												<Avatar name={tip.name} src={null} className="size-8 text-xs" />
											) : (
												<span className="grid size-8 flex-none place-items-center rounded-full bg-surface-sunken text-muted">
													<Icon name="user" className="size-4" />
												</span>
											)}
											{tip.name ?? t("admin.dashboard.anonymous")}
										</span>
									</td>
									<td data-label={t("admin.history.time")} className={`${TD} whitespace-nowrap`}>
										{formatDateTime(tip.createdAt, lang).replace(" WIB", "")}
									</td>
									<td data-label={t("admin.history.message")} className={TD}>
										<span className="max-w-88 whitespace-pre-line [overflow-wrap:anywhere] max-md:max-w-[60%] max-md:text-right">
											{tip.message ?? <span className="text-muted">–</span>}
										</span>
									</td>
									<td data-label={t("admin.history.amount")} className={`${TD} text-right whitespace-nowrap tabular-nums`}>
										<span className="grid justify-items-end">
											<span className="font-bold">{formatRupiah(tip.amount)}</span>
											<span className="text-xs text-muted">
												{tip.coffees ? t("public.tipBox.coffees", { count: tip.coffees }) : t("admin.dashboard.customAmount")}
											</span>
										</span>
									</td>
									<td data-label={t("admin.history.status")} className={TD}>
										<StatusBadge status={tip.status} />
									</td>
								</tr>
							))}
						</tbody>
					</table>
					<div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm text-muted">
						<span role="status">{t("admin.history.showing", { shown: page.tips.length, count: page.total })}</span>
						{page.next && (
							<button type="button" onClick={loadMore} disabled={more} aria-busy={more} className={BTN_SECONDARY_SM}>
								{t("admin.history.loadMore")}
							</button>
						)}
					</div>
				</div>
			)}
		</>
	);
}

function Empty({ icon, tone, title, body, children }: { icon: string; tone?: "danger"; title: string; body: string; children?: ReactNode }) {
	return (
		<section role={tone ? "alert" : undefined} className={`${SECTION} grid justify-items-center gap-3 py-10 text-center`}>
			<span
				className={`grid size-14 place-items-center rounded-full ${tone ? "bg-danger-soft text-danger" : "bg-accent-soft text-accent-ink"}`}
			>
				<Icon name={icon} className="size-7" />
			</span>
			<h2 className="text-lg">{title}</h2>
			<p className="max-w-prose text-sm text-muted">{body}</p>
			{children}
		</section>
	);
}

/** "Export CSV" and its dialog. The download is a plain link: the session cookie goes along with it. */
function ExportDialog() {
	const { t } = useTranslation();
	const dialog = useRef<HTMLDialogElement>(null);
	const [range, setRange] = useState({ from: "", to: "" });
	const [today, setToday] = useState("");
	const q = new URLSearchParams(Object.entries(range).filter(([, v]) => v));

	function open() {
		setToday(new Date(Date.now() + WIB).toISOString().slice(0, 10));
		dialog.current?.showModal();
	}

	return (
		<>
			<button type="button" onClick={open} className={`${BTN_PRIMARY} min-h-tap px-5 text-sm`}>
				<Icon name="download" className="size-4" />
				{t("admin.history.export")}
			</button>
			<dialog
				ref={dialog}
				aria-labelledby="export-title"
				className="mx-auto mt-auto mb-4 w-[calc(100%-2rem)] max-w-dialog rounded-xl border border-border bg-surface-raised p-0 text-text shadow-lg backdrop:bg-scrim sm:my-auto"
			>
				<div className="flex items-start justify-between gap-3 px-6 pt-6">
					<h2 id="export-title" className="text-xl">
						{t("admin.history.exportTitle")}
					</h2>
					<button
						type="button"
						onClick={() => dialog.current?.close()}
						aria-label={t("common.close")}
						className="inline-grid size-control-sm place-items-center rounded-full hover:bg-surface-sunken"
					>
						<Icon name="x" />
					</button>
				</div>
				<div className="grid gap-4 px-6 pt-3">
					<p className="text-sm text-muted">{t("admin.history.exportBody")}</p>
					<div className="grid gap-4 sm:grid-cols-2">
						{(["from", "to"] as const).map((k) => (
							<label key={k} className="grid gap-1.5">
								<span className={LABEL}>{t(`admin.history.${k}`)}</span>
								<input type="date" value={range[k]} onChange={(e) => setRange((r) => ({ ...r, [k]: e.target.value }))} className={INPUT} />
							</label>
						))}
					</div>
					<p className="text-xs text-muted">
						{t("admin.history.fileName")}{" "}
						<code className="[overflow-wrap:anywhere]">
							kirimkopi-tips-{range.from || "start"}-to-{range.to || today}.csv
						</code>
					</p>
				</div>
				<div className="flex flex-wrap-reverse justify-end gap-2 p-6">
					<button type="button" onClick={() => dialog.current?.close()} className={`${BTN_SECONDARY} max-[479px]:w-full`}>
						{t("admin.history.cancel")}
					</button>
					<a
						href={`/api/admin/tips/export.csv${q.size ? `?${q}` : ""}`}
						download
						onClick={() => dialog.current?.close()}
						className={`${BTN_PRIMARY} no-underline hover:no-underline max-[479px]:w-full`}
					>
						<Icon name="download" className="size-4" />
						{t("admin.history.download")}
					</a>
				</div>
			</dialog>
		</>
	);
}
