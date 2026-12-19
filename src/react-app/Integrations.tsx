// /admin/integrations, from docs/design/screens/admin/integrations.html (the Midtrans card only).
import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { MidtransForm } from "./MidtransForm";
import { Icon } from "./components/Icon";
import { BTN_GHOST_SM, BTN_PRIMARY, BTN_SECONDARY, BTN_SECONDARY_SM, SKELETON } from "./components/classes";
import { Alert, CopyField, Spinner } from "./components/ui";
import { formatDateTime, type Lang } from "../shared/format";
import type { MidtransMode } from "../shared/midtrans";

const API = "/api/admin/integrations/midtrans";
const CARD = "grid content-start gap-5 rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8";

interface Card {
	mode: MidtransMode | null;
	clientKey: string | null;
	lastTestedAt: number | null;
	lastWebhookAt: number | null;
}
type Notice =
	| { kind: "saved"; mode: MidtransMode }
	| { kind: "disconnected" | "testOk" | "unauthorized" | "unreachable" | "error" }
	| null;

/** "SB-Mid-client-abcd7Qx2" → "SB-Mid-client-••••7Qx2". The client key is public, but the design masks it. */
const mask = (key: string) => key.slice(0, -4).replace(/[^-]+$/, "••••") + key.slice(-4);

export function Integrations() {
	const { t, i18n } = useTranslation();
	const navigate = useNavigate();
	const [card, setCard] = useState<Card | null>(null);
	const [failed, setFailed] = useState(false);
	const [round, setRound] = useState(0);
	const [editing, setEditing] = useState(false);
	const [notice, setNotice] = useState<Notice>(null);
	const [busy, setBusy] = useState<"test" | "disconnect" | null>(null);
	const confirm = useRef<HTMLDialogElement>(null);

	useEffect(() => {
		fetch(API)
			.then((res) => (res.status === 401 ? navigate("/admin/login", { replace: true }) : res.ok ? res.json() : Promise.reject(res)))
			.then((c?: Card) => c && setCard(c))
			.catch(() => setFailed(true));
	}, [round, navigate]);

	const when = (ms: number | null) => (ms ? formatDateTime(ms, i18n.language as Lang) : t("admin.integrations.never"));

	async function act(kind: "test" | "disconnect") {
		setBusy(kind);
		setNotice(null);
		try {
			const res = await fetch(kind === "test" ? `${API}/test` : API, { method: kind === "test" ? "POST" : "DELETE" });
			if (res.status === 401) return navigate("/admin/login", { replace: true });
			if (!res.ok) throw new Error(String(res.status));
			if (kind === "disconnect") {
				confirm.current?.close();
				setNotice({ kind: "disconnected" });
				setCard((c) => c && { ...c, mode: null, clientKey: null, lastTestedAt: null });
			} else {
				const body: { result: "ok" | "unauthorized" | "unreachable"; at?: number } = await res.json();
				setNotice({ kind: body.result === "ok" ? "testOk" : body.result });
				if (body.at) setCard((c) => c && { ...c, lastTestedAt: body.at! });
			}
		} catch {
			setNotice({ kind: "error" });
		} finally {
			setBusy(null);
		}
	}

	const connected = !!card?.mode;
	return (
		<section className="grid gap-5">
			<title>{t("admin.integrations.pageTitle")}</title>
			<header className="grid gap-1">
				<h1 className="text-2xl lg:text-3xl">{t("admin.integrations.title")}</h1>
				<p className="max-w-prose text-sm text-muted">{t("admin.integrations.body")}</p>
			</header>

			{failed ? (
				<section role="alert" className={`${CARD} justify-items-center gap-3 py-10 text-center`}>
					<span className="grid size-14 place-items-center rounded-full bg-danger-soft text-danger">
						<Icon name="wifi" className="size-7" />
					</span>
					<h2 className="text-lg">{t("admin.integrations.loadError")}</h2>
					<p className="max-w-prose text-sm text-muted">{t("admin.integrations.loadErrorBody")}</p>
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
			) : !card ? (
				<section aria-busy="true" className={`${CARD} max-w-3xl`}>
					<div aria-hidden="true" className="flex items-center gap-3">
						<span className={`${SKELETON} size-11 flex-none rounded-md`} />
						<span className="grid flex-1 gap-2">
							<span className={`${SKELETON} h-5 w-2/5 rounded-sm`} />
							<span className={`${SKELETON} h-3 w-3/5 rounded-sm`} />
						</span>
					</div>
					<span aria-hidden="true" className={`${SKELETON} h-11 rounded-md`} />
					<span aria-hidden="true" className={`${SKELETON} h-11 rounded-md`} />
				</section>
			) : editing ? (
				<MidtransForm
					endpoint={API}
					initialMode={card.mode ?? "sandbox"}
					className={`${CARD} max-w-3xl`}
					onSaved={(mode) => {
						setEditing(false);
						setNotice({ kind: "saved", mode });
						setRound((r) => r + 1);
					}}
					head={
						<header className="grid gap-1">
							<h2 className="text-xl">{t("admin.integrations.keysTitle")}</h2>
							<p className="text-sm text-muted">{t("admin.integrations.keysBody")}</p>
						</header>
					}
					actions={
						<button type="button" onClick={() => setEditing(false)} className={`${BTN_SECONDARY} max-[479px]:w-full`}>
							{t("admin.integrations.cancel")}
						</button>
					}
					submit={t("admin.integrations.saveKeys")}
				/>
			) : (
				<section aria-labelledby="i-midtrans" className={`${CARD} max-w-3xl`}>
					<div className="flex flex-wrap items-start gap-3">
						<span className="grid size-11 flex-none place-items-center rounded-md bg-accent-soft text-accent-ink">
							<Icon name="plug" />
						</span>
						<div className="grid min-w-0 flex-1 gap-0.5">
							<div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
								<h2 id="i-midtrans" className="text-lg">
									Midtrans
								</h2>
								<span
									className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold before:size-1.5 before:rounded-full before:bg-current ${connected ? "bg-success-soft text-success" : "bg-danger-soft text-danger"}`}
								>
									{t(connected ? "admin.integrations.connected" : "admin.integrations.notConnected")}
								</span>
							</div>
							<p className="text-sm text-muted">{t("admin.integrations.midtransBody")}</p>
						</div>
					</div>

					<div role="status" aria-live="polite" className="empty:hidden">
						{notice?.kind === "saved" && (
							<Alert tone="success" icon="check-circle">
								{t("admin.integrations.saved", { mode: t(`setup.midtrans.modeName.${notice.mode}`) })}
							</Alert>
						)}
						{notice?.kind === "disconnected" && (
							<Alert tone="info" icon="info">
								{t("admin.integrations.disconnected")}
							</Alert>
						)}
						{notice?.kind === "testOk" && (
							<Alert tone="success" icon="check-circle">
								{t("admin.integrations.testOk")}
							</Alert>
						)}
						{notice?.kind === "unauthorized" && (
							<Alert tone="danger" icon="x-circle" title={t("setup.midtrans.unauthorizedTitle")}>
								{t("setup.midtrans.unauthorizedBody")}
							</Alert>
						)}
						{notice?.kind === "unreachable" && (
							<Alert tone="warning" icon="wifi" title={t("setup.midtrans.unreachableTitle")}>
								{t("setup.midtrans.unreachableBody")}
							</Alert>
						)}
						{notice?.kind === "error" && (
							<Alert tone="danger" icon="x-circle">
								{t("admin.integrations.actionError")}
							</Alert>
						)}
					</div>

					{connected ? (
						<dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-6 gap-y-2 text-sm">
							<dt className="text-muted">{t("admin.integrations.mode")}</dt>
							<dd>
								<span
									className={`rounded-full px-2 py-0.5 text-xs font-bold ${card.mode === "production" ? "bg-success-soft text-success" : "bg-info-soft text-info"}`}
								>
									{t(`setup.midtrans.modeName.${card.mode}`)}
								</span>
							</dd>
							<dt className="text-muted">Client key</dt>
							<dd>
								<code className="[overflow-wrap:anywhere]">{mask(card.clientKey!)}</code>
							</dd>
							<dt className="text-muted">{t("admin.integrations.method")}</dt>
							<dd>QRIS</dd>
							<dt className="text-muted">{t("admin.integrations.lastTested")}</dt>
							<dd>{when(card.lastTestedAt)}</dd>
							<dt className="text-muted">{t("admin.integrations.lastWebhook")}</dt>
							<dd>{when(card.lastWebhookAt)}</dd>
						</dl>
					) : (
						notice?.kind !== "disconnected" && (
							<Alert tone="warning" icon="alert" title={t("admin.dashboard.notAcceptingTitle")}>
								{t("admin.dashboard.notAcceptingBody")}
							</Alert>
						)
					)}

					<div className="grid gap-1.5">
						<span id="webhook-label" className="text-sm font-semibold">
							{t("setup.midtrans.webhook")}
						</span>
						<CopyField labelId="webhook-label" value={`${location.origin}/api/midtrans/notification`} />
						<p className="text-sm text-muted">{t("setup.midtrans.webhookHint")}</p>
					</div>

					<div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
						{connected ? (
							<>
								<button type="button" onClick={() => setEditing(true)} className={BTN_SECONDARY_SM}>
									<Icon name="key" className="size-4" />
									{t("admin.integrations.changeKeys")}
								</button>
								<button type="button" onClick={() => act("test")} disabled={!!busy} aria-busy={busy === "test"} className={BTN_GHOST_SM}>
									{busy === "test" ? <Spinner /> : <Icon name="wifi" className="size-4" />}
									{t(busy === "test" ? "admin.integrations.testing" : "admin.integrations.test")}
								</button>
								<button
									type="button"
									onClick={() => confirm.current?.showModal()}
									className="ml-auto inline-flex min-h-control-sm items-center justify-center rounded-full border border-danger/50 px-3 text-sm font-semibold text-danger transition hover:bg-danger-soft"
								>
									{t("admin.integrations.disconnect")}
								</button>
							</>
						) : (
							<button type="button" onClick={() => setEditing(true)} className={`${BTN_PRIMARY} min-h-tap px-5 text-sm`}>
								<Icon name="plug" className="size-4" />
								{t("admin.integrations.connect")}
							</button>
						)}
					</div>
				</section>
			)}

			<dialog
				ref={confirm}
				aria-labelledby="dc-title"
				className="mx-auto mt-auto mb-4 w-[calc(100%-2rem)] max-w-dialog rounded-xl border border-border bg-surface-raised p-0 text-text shadow-lg backdrop:bg-scrim sm:my-auto"
			>
				<div className="flex items-start justify-between gap-3 px-6 pt-6">
					<h2 id="dc-title" className="text-xl">
						{t("admin.integrations.disconnectTitle")}
					</h2>
					<button
						type="button"
						onClick={() => confirm.current?.close()}
						aria-label={t("common.close")}
						className="inline-grid size-control-sm place-items-center rounded-full hover:bg-surface-sunken"
					>
						<Icon name="x" />
					</button>
				</div>
				<p className="px-6 pt-3 text-sm text-muted">{t("admin.integrations.disconnectBody")}</p>
				<div className="flex flex-wrap-reverse justify-end gap-2 p-6">
					<button type="button" onClick={() => confirm.current?.close()} autoFocus className={`${BTN_SECONDARY} max-[479px]:w-full`}>
						{t("admin.integrations.cancel")}
					</button>
					<button
						type="button"
						onClick={() => act("disconnect")}
						disabled={!!busy}
						aria-busy={busy === "disconnect"}
						className="inline-flex min-h-tap items-center justify-center gap-2 rounded-full bg-danger-fill px-5 text-sm font-semibold text-on-danger transition hover:bg-danger-hover disabled:opacity-50 max-[479px]:w-full"
					>
						{busy === "disconnect" && <Spinner />}
						{t("admin.integrations.disconnectConfirm")}
					</button>
				</div>
			</dialog>
		</section>
	);
}
