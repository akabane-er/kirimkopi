import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Icon } from "./components/Icon";
import { LangSwitch } from "./components/LangSwitch";
import { ThemeToggle } from "./components/ThemeToggle";
import { BTN_GHOST, BTN_PRIMARY, BTN_SECONDARY, INPUT, JSON_HEADERS } from "./components/classes";
import { Alert, Field, Logo, RevealInput, Spinner } from "./components/ui";
import { formatDateTime, type Lang } from "../shared/format";
import { isSandboxKey, looksLikeServerKey, type MidtransMode } from "../shared/midtrans";
import { EMAIL, MIN_PASSWORD } from "../shared/validate";

const STEPS = ["admin", "midtrans", "profile"] as const;

const DOT = {
	done: "border-success bg-success text-surface",
	current: "border-accent-ink bg-accent text-on-accent",
	todo: "border-strong bg-surface text-muted",
};
const BAR = { done: "bg-success", current: "bg-accent-ink", todo: "bg-border" };

function Stepper({ current }: { current: number }) {
	const { t } = useTranslation();
	return (
		<ol aria-label={t("setup.stepsLabel")} className="grid grid-cols-3 gap-2">
			{STEPS.map((s, i) => {
				const status = i + 1 < current ? "done" : i + 1 === current ? "current" : "todo";
				return (
					<li key={s} aria-current={status === "current" ? "step" : undefined} className="grid min-w-0 gap-1.5">
						<span className={`h-1.5 rounded-full ${BAR[status]}`} />
						<span className={`flex min-w-0 items-center gap-1.5 text-xs font-semibold ${status === "todo" ? "text-muted" : "text-text"}`}>
							<span aria-hidden="true" className={`grid size-6 flex-none place-items-center rounded-full border-[1.5px] font-bold ${DOT[status]}`}>
								{status === "done" ? "✓" : i + 1}
							</span>
							{/* On phones only the current step keeps its name on screen. */}
							<span className={`truncate ${status === "current" ? "" : "max-[479px]:sr-only"}`}>{t(`setup.steps.${s}`)}</span>
						</span>
					</li>
				);
			})}
		</ol>
	);
}

function Wizard({ step, children }: { step: number; children: ReactNode }) {
	const { t } = useTranslation();
	return (
		<div className="grid min-h-dvh grid-rows-[auto_1fr_auto]">
			<header className="flex items-center gap-2 px-gutter py-3">
				<span className="mr-auto">
					<Logo />
				</span>
				<LangSwitch />
				<ThemeToggle />
			</header>
			<main className="mx-auto grid w-full max-w-160 content-start gap-5 px-gutter pt-2 pb-12 lg:pt-6">
				<Stepper current={step} />
				{children}
			</main>
			<footer className="px-gutter pt-4 pb-6 text-center text-xs text-muted">{t("setup.footer")}</footer>
		</div>
	);
}

const CARD = "grid gap-5 rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8";

function CardHeader({ step, title, body }: { step: number; title: string; body?: string }) {
	const { t } = useTranslation();
	return (
		<header className="grid gap-2">
			<p className="text-xs font-bold tracking-caps text-accent-ink uppercase">{t("setup.stepCount", { step })}</p>
			<h1 className="text-2xl sm:text-3xl">{title}</h1>
			{body && <p className="text-muted">{body}</p>}
		</header>
	);
}

type FieldName = "secret" | "email" | "password" | "password2";
/** i18n key and count, translated at render so the language switch updates them. */
type Errors = Partial<Record<FieldName, { key: string; count?: number }>>;
type StepAlert = { kind: "secret" } | { kind: "locked"; minutes: number; until: number } | { kind: "error" } | null;

function StepAdmin({ onDone }: { onDone: () => void }) {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const [errors, setErrors] = useState<Errors>({});
	const [alert, setAlert] = useState<StepAlert>(null);
	const [busy, setBusy] = useState(false);

	useEffect(() => {
		if (alert?.kind !== "locked") return;
		const id = setTimeout(() => setAlert(null), alert.until - Date.now());
		return () => clearTimeout(id);
	}, [alert]);

	async function submit(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();
		const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<FieldName, string>;
		const errs: Errors = {};
		if (!f.secret) errs.secret = { key: "setup.admin.secretRequired" };
		if (!EMAIL.test(f.email.trim())) errs.email = { key: "setup.admin.emailInvalid" };
		if (f.password.length < MIN_PASSWORD) errs.password = { key: "setup.admin.passwordShort", count: f.password.length };
		if (f.password2 !== f.password) errs.password2 = { key: "setup.admin.passwordMismatch" };
		setErrors(errs);
		setAlert(null);
		if (Object.keys(errs).length) return;

		setBusy(true);
		try {
			const res = await fetch("/api/setup/admin", {
				method: "POST",
				headers: JSON_HEADERS,
				body: JSON.stringify({ secret: f.secret, email: f.email, password: f.password }),
			});
			if (res.ok) return onDone();
			if (res.status === 409) return navigate("/admin/login", { replace: true });
			const body = await res.json();
			if (res.status === 403) setAlert({ kind: "secret" });
			else if (res.status === 429)
				setAlert({ kind: "locked", minutes: Math.ceil(body.retryAfterSeconds / 60), until: Date.now() + body.retryAfterSeconds * 1000 });
			else setAlert({ kind: "error" });
		} catch {
			setAlert({ kind: "error" });
		} finally {
			setBusy(false);
		}
	}

	const err = (name: FieldName) => errors[name] && t(errors[name].key, { count: errors[name].count });
	const field = (name: FieldName) => ({
		id: name,
		name,
		"aria-invalid": errors[name] || (name === "secret" && alert?.kind === "secret") ? true : undefined,
		"aria-describedby": errors[name] ? `${name}-err` : `${name}-hint`,
	});
	const errorCount = Object.keys(errors).length;

	return (
		<form onSubmit={submit} noValidate className={CARD}>
			<title>{t("setup.admin.pageTitle")}</title>
			<CardHeader step={1} title={t("setup.admin.title")} body={t("setup.admin.body")} />

			{errorCount > 0 && <Alert tone="danger" icon="alert" title={t("setup.admin.invalid", { count: errorCount })} />}
			{alert?.kind === "secret" && (
				<Alert tone="danger" icon="x-circle" title={t("setup.admin.secretWrongTitle")}>
					{t("setup.admin.secretWrongBody")}
				</Alert>
			)}
			{alert?.kind === "locked" && (
				<Alert tone="warning" icon="clock" title={t("admin.login.lockedTitle")}>
					{t("setup.admin.lockedBody", { count: alert.minutes })}
				</Alert>
			)}
			{alert?.kind === "error" && (
				<Alert tone="danger" icon="x-circle">
					{t("setup.admin.error")}
				</Alert>
			)}

			<Field
				id="secret"
				label={
					<>
						{t("setup.admin.secret")} <code>KIRIMKOPI_SECRET</code>
					</>
				}
				hint={t("setup.admin.secretHint")}
				error={err("secret")}
			>
				<RevealInput
					{...field("secret")}
					autoComplete="off"
					spellCheck={false}
					className="font-mono"
					showLabel={t("setup.admin.showSecret")}
					hideLabel={t("setup.admin.hideSecret")}
				/>
			</Field>
			<Field id="email" label={t("admin.login.email")} hint={t("setup.admin.emailHint")} error={err("email")}>
				<input {...field("email")} type="email" autoComplete="email" className={INPUT} />
			</Field>
			<div className="grid items-start gap-4 sm:grid-cols-2">
				<Field id="password" label={t("admin.login.password")} hint={t("setup.admin.passwordHint")} error={err("password")}>
					<RevealInput
						{...field("password")}
						autoComplete="new-password"
						showLabel={t("admin.login.showPassword")}
						hideLabel={t("admin.login.hidePassword")}
					/>
				</Field>
				<Field id="password2" label={t("setup.admin.password2")} error={err("password2")}>
					<input {...field("password2")} type="password" autoComplete="new-password" className={INPUT} />
				</Field>
			</div>
			<Alert tone="info" icon="lock">
				<Trans i18nKey="setup.admin.forgot" components={{ code: <code /> }} />
			</Alert>

			<div className="flex flex-wrap-reverse items-center justify-between gap-2 border-t border-border pt-4">
				<span className="text-sm text-muted">{t("setup.admin.nothingSaved")}</span>
				<button
					type="submit"
					disabled={busy || alert?.kind === "locked"}
					aria-busy={busy}
					className={`${BTN_PRIMARY} ml-auto max-[479px]:w-full`}
				>
					{busy && <Spinner />}
					{t(busy ? "setup.admin.submitting" : "setup.admin.submit")}
					{!busy && <Icon name="arrow-right" />}
				</button>
			</div>
		</form>
	);
}

type TestState = { kind: "idle" | "testing" | "unauthorized" | "unreachable" } | { kind: "ok"; at: number };
const MODES: MidtransMode[] = ["sandbox", "production"];

/** Step 2, from docs/design/screens/setup/step-2-midtrans.html. QRIS is the only payment method. */
function StepMidtrans({ onDone }: { onDone: () => void }) {
	const { t, i18n } = useTranslation();
	const [mode, setMode] = useState<MidtransMode>("sandbox");
	const [serverKey, setServerKey] = useState("");
	const [clientKey, setClientKey] = useState("");
	/** i18n keys of the field errors. */
	const [errors, setErrors] = useState<{ serverKey?: string; clientKey?: string }>({});
	const [test, setTest] = useState<TestState>({ kind: "idle" });
	const [busy, setBusy] = useState(false);
	const [saveFailed, setSaveFailed] = useState(false);
	const [copied, setCopied] = useState(false);
	const skip = useRef<HTMLDialogElement>(null);

	const webhook = `${location.origin}/api/midtrans/notification`;
	const modeName = t(`setup.midtrans.modeName.${mode}`);
	const sandboxKeyInProduction = mode === "production" && (isSandboxKey(serverKey) || isSandboxKey(clientKey));
	const testFailed = test.kind === "unauthorized" || test.kind === "unreachable";

	// A different mode or server key needs a new test.
	useEffect(() => setTest({ kind: "idle" }), [mode, serverKey]);

	function validate(withClientKey: boolean) {
		const e: typeof errors = {};
		if (!serverKey.trim()) e.serverKey = "setup.midtrans.serverKeyRequired";
		if (withClientKey && !clientKey.trim()) e.clientKey = "setup.midtrans.clientKeyRequired";
		else if (withClientKey && looksLikeServerKey(clientKey)) e.clientKey = "setup.midtrans.clientKeyIsServer";
		setErrors(e);
		return Object.keys(e).length === 0;
	}

	async function runTest() {
		if (!validate(false)) return;
		setTest({ kind: "testing" });
		try {
			const res = await fetch("/api/setup/midtrans/test", {
				method: "POST",
				headers: JSON_HEADERS,
				body: JSON.stringify({ mode, serverKey }),
			});
			const { result } = await res.json();
			setTest(result === "ok" ? { kind: "ok", at: Date.now() } : { kind: result === "unauthorized" ? result : "unreachable" });
		} catch {
			setTest({ kind: "unreachable" });
		}
	}

	async function save(e: FormEvent) {
		e.preventDefault();
		if (testFailed || !validate(true)) return;
		setBusy(true);
		setSaveFailed(false);
		try {
			const res = await fetch("/api/setup/midtrans", {
				method: "PUT",
				headers: JSON_HEADERS,
				body: JSON.stringify({ mode, serverKey, clientKey }),
			});
			if (!res.ok) throw new Error(String(res.status));
			onDone();
		} catch {
			setSaveFailed(true);
		} finally {
			setBusy(false);
		}
	}

	async function copy() {
		try {
			await navigator.clipboard.writeText(webhook);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch {
			// No clipboard access: the URL stays on screen to select by hand.
		}
	}

	const errorCount = Object.keys(errors).length;
	const describedBy = (name: keyof typeof errors) => (errors[name] ? `${name}-err` : `${name}-hint`);

	return (
		<form onSubmit={save} noValidate className={CARD}>
			<title>{t("setup.midtrans.pageTitle")}</title>
			<CardHeader step={2} title={t("setup.midtrans.title")} body={t("setup.midtrans.body")} />
			{errorCount > 0 && <Alert tone="danger" icon="alert" title={t("setup.admin.invalid", { count: errorCount })} />}
			{saveFailed && (
				<Alert tone="danger" icon="x-circle">
					{t("setup.midtrans.saveError")}
				</Alert>
			)}

			<fieldset className="grid gap-1.5">
				<legend className="mb-1.5 text-sm font-semibold">{t("setup.midtrans.mode")}</legend>
				<div
					role="group"
					aria-label={t("setup.midtrans.modeLabel")}
					className="inline-flex gap-0.5 justify-self-start rounded-full border border-border bg-surface-sunken p-[3px]"
				>
					{MODES.map((m) => (
						<button
							key={m}
							type="button"
							aria-pressed={mode === m}
							onClick={() => setMode(m)}
							className="inline-flex min-h-8 items-center gap-1 rounded-full px-3 text-sm font-semibold text-muted hover:text-text aria-pressed:bg-surface aria-pressed:text-text aria-pressed:shadow-sm"
						>
							{m === "sandbox" && <Icon name="flag" className="size-4" />}
							{t(`setup.midtrans.modeOption.${m}`)}
						</button>
					))}
				</div>
				<p className="text-sm text-muted">{t(`setup.midtrans.modeHint.${mode}`)}</p>
			</fieldset>

			<Field id="serverKey" label="Server key" hint={t("setup.midtrans.serverKeyHint")} error={errors.serverKey && t(errors.serverKey)}>
				<RevealInput
					id="serverKey"
					value={serverKey}
					onChange={(e) => setServerKey(e.target.value)}
					autoComplete="off"
					spellCheck={false}
					aria-invalid={errors.serverKey ? true : undefined}
					aria-describedby={describedBy("serverKey")}
					className="font-mono"
					showLabel={t("setup.midtrans.showServerKey")}
					hideLabel={t("setup.midtrans.hideServerKey")}
				/>
			</Field>
			<Field id="clientKey" label="Client key" hint={t("setup.midtrans.clientKeyHint")} error={errors.clientKey && t(errors.clientKey)}>
				<input
					id="clientKey"
					value={clientKey}
					onChange={(e) => setClientKey(e.target.value)}
					autoComplete="off"
					spellCheck={false}
					aria-invalid={errors.clientKey ? true : undefined}
					aria-describedby={describedBy("clientKey")}
					className={`${INPUT} font-mono`}
				/>
			</Field>
			{sandboxKeyInProduction && (
				<Alert tone="warning" icon="alert" title={t("setup.midtrans.sandboxKeyTitle")}>
					{t("setup.midtrans.sandboxKeyBody")}
				</Alert>
			)}

			<div className="grid gap-1.5">
				<span className="text-sm font-semibold">{t("setup.midtrans.paymentMethod")}</span>
				<p>QRIS</p>
				<p className="text-sm text-muted">{t("setup.midtrans.paymentMethodHint")}</p>
			</div>

			<div className="grid gap-1.5">
				<span id="webhook-label" className="text-sm font-semibold">
					{t("setup.midtrans.webhook")}
				</span>
				<div
					aria-labelledby="webhook-label"
					className={`flex min-w-0 overflow-hidden rounded-md border bg-surface-sunken ${copied ? "border-success" : "border-strong"}`}
				>
					<code className="min-w-0 flex-1 self-center overflow-x-auto px-3 py-2 font-mono text-sm whitespace-nowrap">{webhook}</code>
					<button
						type="button"
						onClick={copy}
						className="inline-flex min-h-tap flex-none items-center gap-1.5 border-l border-strong px-3 text-sm font-semibold hover:bg-surface"
					>
						<Icon name={copied ? "check" : "copy"} className="size-4" />
						<span aria-live="polite">{t(copied ? "setup.midtrans.copied" : "setup.midtrans.copy")}</span>
					</button>
				</div>
				<p className="text-sm text-muted">{t("setup.midtrans.webhookHint")}</p>
			</div>

			<div className="rounded-xl border border-border bg-surface-sunken p-4">
				<div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
					<div className="grid gap-1">
						<p className="text-sm font-semibold">{t("setup.midtrans.test")}</p>
						{test.kind === "testing" ? (
							<p role="status" className="text-sm text-muted">
								{t("setup.midtrans.testing", { mode: modeName })}
							</p>
						) : (
							test.kind === "idle" && <p className="text-sm text-muted">{t("setup.midtrans.testHint")}</p>
						)}
					</div>
					<button
						type="button"
						onClick={runTest}
						disabled={test.kind === "testing"}
						aria-busy={test.kind === "testing"}
						className={BTN_SECONDARY}
					>
						{test.kind === "testing" ? <Spinner /> : <Icon name="wifi" className="size-4" />}
						{t(test.kind === "testing" ? "setup.midtrans.testBusy" : "setup.midtrans.test")}
					</button>
				</div>
				{test.kind !== "idle" && test.kind !== "testing" && (
					<div className="mt-3">
						{test.kind === "ok" && (
							<Alert tone="success" icon="check-circle" title={t("setup.midtrans.okTitle", { mode: modeName })}>
								{t("setup.midtrans.okBody", { at: formatDateTime(test.at, i18n.language as Lang) })}
							</Alert>
						)}
						{test.kind === "unauthorized" && (
							<Alert tone="danger" icon="x-circle" title={t("setup.midtrans.unauthorizedTitle")}>
								{t("setup.midtrans.unauthorizedBody")}
							</Alert>
						)}
						{test.kind === "unreachable" && (
							<Alert tone="warning" icon="wifi" title={t("setup.midtrans.unreachableTitle")}>
								{t("setup.midtrans.unreachableBody")}
							</Alert>
						)}
					</div>
				)}
			</div>

			<div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
				<button type="button" onClick={() => skip.current?.showModal()} className={`${BTN_GHOST} max-[479px]:w-full`}>
					{t("setup.midtrans.skip")}
				</button>
				<button
					type="submit"
					aria-disabled={testFailed || undefined}
					disabled={busy}
					aria-busy={busy}
					className={`${BTN_PRIMARY} aria-disabled:cursor-not-allowed aria-disabled:opacity-50 max-[479px]:w-full`}
				>
					{busy && <Spinner />}
					{t("setup.midtrans.save")}
					{!busy && <Icon name="arrow-right" />}
				</button>
			</div>

			<dialog
				ref={skip}
				aria-labelledby="skip-title"
				className="mx-auto mt-auto mb-4 w-[calc(100%-2rem)] max-w-dialog rounded-xl border border-border bg-surface-raised p-0 text-text shadow-lg backdrop:bg-scrim sm:my-auto"
			>
				<div className="flex items-start justify-between gap-3 px-6 pt-6">
					<h2 id="skip-title" className="text-xl">
						{t("setup.midtrans.skipTitle")}
					</h2>
					<button
						type="button"
						onClick={() => skip.current?.close()}
						aria-label={t("common.close")}
						className="inline-grid size-control-sm place-items-center rounded-full hover:bg-surface-sunken"
					>
						<Icon name="x" />
					</button>
				</div>
				<p className="px-6 pt-3 text-sm text-muted">{t("setup.midtrans.skipBody")}</p>
				<div className="flex flex-wrap-reverse justify-end gap-2 p-6">
					<button type="button" onClick={() => skip.current?.close()} className={`${BTN_SECONDARY} max-[479px]:w-full`}>
						{t("setup.midtrans.fillNow")}
					</button>
					<button type="button" onClick={onDone} className={`${BTN_PRIMARY} max-[479px]:w-full`}>
						{t("setup.midtrans.skipConfirm")}
						<Icon name="arrow-right" />
					</button>
				</div>
			</dialog>
		</form>
	);
}

type Status = { admin: boolean; session: boolean; midtrans: boolean; done: boolean };

/** /setup. Step 1 until an admin exists; after that only the logged-in admin sees the later steps. */
export function Setup() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const [status, setStatus] = useState<Status | null>(null);
	// shortcut: a skipped step 2 is only remembered until reload, which shows step 2 again.
	const [pastMidtrans, setPastMidtrans] = useState(false);

	useEffect(() => {
		fetch("/api/setup/status")
			.then((res) => res.json())
			.then(setStatus);
	}, []);
	const away = !status ? null : status.admin && !status.session ? "/admin/login" : status.done ? "/admin" : null;
	useEffect(() => {
		if (away) navigate(away, { replace: true });
	}, [away, navigate]);

	if (!status || away) return null;
	if (!status.admin) {
		return (
			<Wizard step={1}>
				<StepAdmin onDone={() => setStatus({ ...status, admin: true, session: true })} />
			</Wizard>
		);
	}
	if (!status.midtrans && !pastMidtrans) {
		return (
			<Wizard step={2}>
				<StepMidtrans onDone={() => setPastMidtrans(true)} />
			</Wizard>
		);
	}
	// shortcut: placeholder for step 3 until AKA-36 builds the profile step.
	return (
		<Wizard step={3}>
			<section className={CARD}>
				<CardHeader step={3} title={t("setup.steps.profile")} />
			</section>
		</Wizard>
	);
}
