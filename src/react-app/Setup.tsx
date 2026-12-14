import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { Icon } from "./components/Icon";
import { LangSwitch } from "./components/LangSwitch";
import { ThemeToggle } from "./components/ThemeToggle";
import { BTN_GHOST, BTN_PRIMARY, BTN_SECONDARY, INPUT, JSON_HEADERS } from "./components/classes";
import { ImageUploads } from "./components/ImageUploads";
import { Alert, CopyField, Field, Logo, RevealInput, Spinner } from "./components/ui";
import { accentVars, kkAccent } from "../shared/accent";
import { formatDateTime, formatRupiah, type Lang } from "../shared/format";
import { isSandboxKey, looksLikeServerKey, type MidtransMode } from "../shared/midtrans";
import {
	ACCENT_PRESETS,
	BIO_MAX,
	checkProfile,
	DEFAULT_PROFILE,
	NAME_MAX,
	PRICE_MIN,
	type Profile,
	type ProfileField,
} from "../shared/profile";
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

function Wizard({ step, wide = false, children }: { step: number; wide?: boolean; children: ReactNode }) {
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
			<main className={`mx-auto grid w-full content-start gap-5 px-gutter pt-2 pb-12 lg:pt-6 ${wide ? "max-w-256" : "max-w-160"}`}>
				<div className="mx-auto w-full max-w-160">
					<Stepper current={step} />
				</div>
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
function StepMidtrans({ onDone }: { onDone: (mode: MidtransMode | null) => void }) {
	const { t, i18n } = useTranslation();
	const [mode, setMode] = useState<MidtransMode>("sandbox");
	const [serverKey, setServerKey] = useState("");
	const [clientKey, setClientKey] = useState("");
	/** i18n keys of the field errors. */
	const [errors, setErrors] = useState<{ serverKey?: string; clientKey?: string }>({});
	const [test, setTest] = useState<TestState>({ kind: "idle" });
	const [busy, setBusy] = useState(false);
	const [saveFailed, setSaveFailed] = useState(false);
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
			onDone(mode);
		} catch {
			setSaveFailed(true);
		} finally {
			setBusy(false);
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
				<CopyField labelId="webhook-label" value={webhook} />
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
					<button type="button" onClick={() => onDone(null)} className={`${BTN_PRIMARY} max-[479px]:w-full`}>
						{t("setup.midtrans.skipConfirm")}
						<Icon name="arrow-right" />
					</button>
				</div>
			</dialog>
		</form>
	);
}

const COUNTER = "text-xs text-muted tabular-nums data-[over=true]:font-bold data-[over=true]:text-danger";
const initials = (name: string) =>
	name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((w) => w[0].toUpperCase())
		.join("") || "?";
const HEX = /^#[0-9a-f]{6}$/i;

/** The light and dark mini creator pages that show the accent live. */
function AccentPreview({ profile }: { profile: Profile }) {
	const { t } = useTranslation();
	const vars = accentVars(kkAccent(profile.accent)!) as React.CSSProperties;
	return (
		<div aria-label={t("setup.profile.previewLabel")} role="group" className="grid grid-cols-2 gap-3">
			{(["light", "dark"] as const).map((theme) => (
				<div key={theme} data-theme={theme} style={vars} className="overflow-hidden rounded-lg border border-border bg-bg text-xs text-text shadow-sm">
					<div className="h-12 bg-linear-135 from-accent-soft-strong to-accent-soft" />
					<div className="grid gap-2 px-3 pb-3">
						<span className="-mt-5 grid size-8 place-items-center rounded-full bg-accent-soft font-bold text-accent-ink ring-3 ring-bg">
							{initials(profile.name)}
						</span>
						<span className="truncate font-display text-sm font-heading">{profile.name || "Creator"}</span>
						<div className="flex gap-1">
							{[1, 3, 5].map((n) => (
								<span
									key={n}
									className={`flex-1 rounded-sm border p-1 text-center font-bold ${n === 3 ? "border-accent-ink bg-accent-soft" : "border-border bg-surface"}`}
								>
									{n}
								</span>
							))}
						</div>
						<span className="block rounded-full bg-accent p-2 text-center font-bold text-on-accent">{t("setup.profile.previewButton")}</span>
					</div>
				</div>
			))}
		</div>
	);
}

/** Step 3, from docs/design/screens/setup/step-3-profile.html. Social links are left for page settings. */
function StepProfile({ onDone }: { onDone: (profile: Profile) => void }) {
	const { t } = useTranslation();
	const [profile, setProfile] = useState<Profile>(DEFAULT_PROFILE);
	const [hex, setHex] = useState(DEFAULT_PROFILE.accent); // the text box, which may be half-typed
	const [priceText, setPriceText] = useState(PRICE_MIN.toLocaleString("id-ID"));
	const [errors, setErrors] = useState<ProfileField[]>([]);
	const [busy, setBusy] = useState(false);
	const [saveFailed, setSaveFailed] = useState(false);

	const set = <K extends keyof Profile>(key: K, value: Profile[K]) => {
		setProfile((p) => ({ ...p, [key]: value }));
		setErrors((e) => e.filter((f) => f !== key)); // an edited field drops its error until the next submit
	};
	const pickAccent = (value: string) => {
		setHex(value);
		setErrors((e) => e.filter((f) => f !== "accent"));
		if (HEX.test(value)) set("accent", value.toLowerCase());
	};
	const accent = kkAccent(profile.accent)!;
	const hexInvalid = !HEX.test(hex);
	const shifted = accent.warnings.some((w) => w.startsWith("ink_shifted"));
	const faint = accent.warnings.some((w) => w.startsWith("low_presence"));

	async function save(e: FormEvent) {
		e.preventDefault();
		const { fields } = checkProfile({ ...profile });
		if (hexInvalid && !fields.includes("accent")) fields.push("accent");
		setErrors(fields);
		if (fields.length) return;
		setBusy(true);
		setSaveFailed(false);
		try {
			const res = await fetch("/api/setup/profile", { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify(profile) });
			if (!res.ok) throw new Error(String(res.status));
			onDone(checkProfile({ ...profile }).profile);
		} catch {
			setSaveFailed(true);
		} finally {
			setBusy(false);
		}
	}

	const has = (f: ProfileField) => errors.includes(f);
	const invalid = (f: ProfileField) => (has(f) ? true : undefined);
	const nameError = !has("name")
		? undefined
		: profile.name.trim().toLowerCase() === "creator"
			? t("setup.profile.nameDefault")
			: t("setup.profile.nameRequired");
	const bioOver = profile.bio.trim().length - BIO_MAX;

	return (
		<form onSubmit={save} noValidate className={CARD}>
			<title>{t("setup.profile.pageTitle")}</title>
			<CardHeader step={3} title={t("setup.profile.title")} body={t("setup.profile.body")} />
			{errors.length > 0 && <Alert tone="danger" icon="alert" title={t("setup.admin.invalid", { count: errors.length })} />}
			{saveFailed && (
				<Alert tone="danger" icon="x-circle">
					{t("setup.midtrans.saveError")}
				</Alert>
			)}

			<div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-6">
				<div className="grid gap-6">
					<Field
						id="name"
						label={
							<span className="flex justify-between gap-2">
								{t("setup.profile.name")}
								<span className={COUNTER}>
									{profile.name.length}/{NAME_MAX}
								</span>
							</span>
						}
						error={nameError}
					>
						<input
							id="name"
							value={profile.name}
							onChange={(e) => set("name", e.target.value)}
							maxLength={NAME_MAX}
							autoComplete="name"
							aria-invalid={invalid("name")}
							aria-describedby={has("name") ? "name-err" : undefined}
							className={INPUT}
						/>
					</Field>
					<Field
						id="bio"
						label={
							<span className="flex justify-between gap-2">
								<span>
									{t("setup.profile.bio")} <span className="font-normal text-muted">{t("images.optional")}</span>
								</span>
								<span className={COUNTER} data-over={bioOver > 0}>
									{profile.bio.trim().length}/{BIO_MAX}
								</span>
							</span>
						}
						error={has("bio") ? t("setup.profile.bioTooLong", { count: bioOver }) : undefined}
					>
						<textarea
							id="bio"
							rows={3}
							value={profile.bio}
							onChange={(e) => set("bio", e.target.value)}
							aria-invalid={invalid("bio")}
							aria-describedby={has("bio") ? "bio-err" : undefined}
							className={`${INPUT} min-h-24 resize-y`}
						/>
					</Field>
					<ImageUploads />
					<Field id="price" label={t("setup.profile.price")} hint={t("setup.profile.priceHint")} error={has("price") ? t("setup.profile.priceRange") : undefined}>
						<div className="flex overflow-hidden rounded-md border border-strong bg-surface focus-within:border-focus focus-within:shadow-focus data-[invalid=true]:border-danger" data-invalid={has("price")}>
							<span className="flex items-center bg-surface-sunken px-3 font-semibold text-muted">Rp</span>
							<input
								id="price"
								inputMode="numeric"
								value={priceText}
								onChange={(e) => {
									const digits = e.target.value.replace(/\D/g, "").slice(0, 9);
									setPriceText(digits ? Number(digits).toLocaleString("id-ID") : "");
									set("price", digits ? Number(digits) : NaN);
								}}
								aria-invalid={invalid("price")}
								aria-describedby={has("price") ? "price-err" : "price-hint"}
								className="min-h-tap w-full min-w-0 bg-transparent px-3 py-2 text-base tabular-nums outline-none"
							/>
						</div>
					</Field>
					<div aria-live="polite" className="-mt-4 grid grid-cols-3 gap-2">
						{[1, 3, 5].map((n) => (
							<div key={n} className="rounded-md bg-surface-sunken p-2 text-center text-xs text-muted">
								{t("setup.profile.coffees", { count: n })}
								<strong className="block text-sm text-text tabular-nums">
									{Number.isInteger(profile.price) ? formatRupiah(n * profile.price) : "–"}
								</strong>
							</div>
						))}
					</div>
					<fieldset className="grid gap-1.5">
						<legend className="mb-1.5 text-sm font-semibold">{t("setup.profile.locale")}</legend>
						<div className="flex flex-wrap gap-5">
							{(["id", "en"] as const).map((l) => (
								<label key={l} className="flex min-h-tap cursor-pointer items-center gap-3">
									<input
										type="radio"
										name="locale"
										checked={profile.locale === l}
										onChange={() => set("locale", l)}
										className="size-5 accent-accent"
									/>
									<span className="font-semibold">{l === "id" ? "Bahasa Indonesia" : "English"}</span>
								</label>
							))}
						</div>
						<p className="text-sm text-muted">{t("setup.profile.localeHint")}</p>
					</fieldset>
				</div>

				<aside className="grid gap-4 lg:sticky lg:top-6">
					<fieldset className="grid gap-2">
						<legend className="mb-1.5 text-sm font-semibold">{t("setup.profile.accent")}</legend>
						<div role="group" aria-label={t("setup.profile.presets")} className="grid grid-cols-6 gap-1">
							{ACCENT_PRESETS.map(([key, color]) => (
								<button
									key={color}
									type="button"
									onClick={() => pickAccent(color)}
									aria-pressed={profile.accent === color}
									aria-label={`${t(`setup.profile.swatch.${key}`)} ${color}`}
									style={{ background: color }}
									className="aspect-square w-full rounded-full shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--kk-color-text)_18%,transparent)] aria-pressed:shadow-[0_0_0_2px_var(--kk-color-surface),0_0_0_4px_var(--kk-color-text)]"
								/>
							))}
						</div>
						<div className="flex items-center gap-2">
							<input
								type="color"
								value={profile.accent}
								onChange={(e) => pickAccent(e.target.value)}
								aria-label={t("setup.profile.pickOwn")}
								className="size-tap flex-none cursor-pointer rounded-md border border-strong bg-surface p-0.5"
							/>
							<input
								id="accent"
								value={hex}
								onChange={(e) => pickAccent(e.target.value.trim())}
								maxLength={7}
								spellCheck={false}
								aria-label={t("setup.profile.hex")}
								aria-invalid={hexInvalid || undefined}
								aria-describedby={hexInvalid ? "accent-err" : undefined}
								className={`${INPUT} font-mono lowercase`}
							/>
						</div>
						{hexInvalid && (
							<p id="accent-err" className="flex items-start gap-1.5 text-sm font-medium text-danger">
								<Icon name="alert" className="mt-0.5 size-4 flex-none" />
								{t("setup.profile.hexFormat")}
							</p>
						)}
					</fieldset>
					<AccentPreview profile={profile} />
					<div aria-label={t("setup.profile.contrast")} role="group" className="flex flex-wrap gap-1.5">
						{(
							[
								["button", accent.ratios.onFill],
								["linkLight", accent.ratios.inkLight],
								["linkDark", accent.ratios.inkDark],
							] as const
						).map(([key, ratio]) => (
							<span key={key} className="inline-flex items-center gap-1 rounded-full border border-border px-2 py-0.5 text-xs font-bold text-muted">
								{t(`setup.profile.ratio.${key}`)} <b className="text-text tabular-nums">{ratio.toFixed(1)}:1</b>
							</span>
						))}
					</div>
					{accent.warnings.length === 0 ? (
						<p className="flex items-start gap-1.5 text-sm text-muted">
							<Icon name="check-circle" className="mt-0.5 size-4 flex-none text-success" />
							{t("setup.profile.contrastOk")}
						</p>
					) : (
						<div role="status" className="flex items-start gap-3 rounded-lg border border-warning/25 bg-warning-soft px-4 py-3 text-sm text-warning">
							<Icon name="alert" className="mt-px size-5 flex-none" />
							<div className="grid gap-1">
								<p className="font-bold">{t("setup.profile.adjustedTitle")}</p>
								{accent.warnings.includes("fill_adjusted") && <p>{t("setup.profile.fillAdjusted")}</p>}
								{shifted && <p>{t("setup.profile.inkShifted")}</p>}
								{faint && <p>{t("setup.profile.lowPresence")}</p>}
							</div>
						</div>
					)}
				</aside>
			</div>

			<div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
				<button type="submit" disabled={busy} aria-busy={busy} className={`${BTN_PRIMARY} max-[479px]:w-full`}>
					{busy && <Spinner />}
					{t(busy ? "setup.profile.saving" : "setup.profile.finish")}
					{!busy && <Icon name="check" />}
				</button>
			</div>
		</form>
	);
}

/** Step 4, from docs/design/screens/setup/step-4-done.html. */
function StepDone({ profile, midtrans }: { profile: Profile; midtrans: MidtransMode | null }) {
	const { t } = useTranslation();
	const [email, setEmail] = useState("");
	useEffect(() => {
		fetch("/api/admin/account")
			.then((res) => res.json())
			.then((a: { email: string }) => setEmail(a.email), () => {});
	}, []);
	const ok = <Icon name="check-circle" className="mt-px size-5 flex-none text-success" />;
	const item = "flex items-start gap-3 rounded-md bg-surface-sunken p-3 text-sm";

	return (
		<section aria-labelledby="done-title" className={CARD}>
			<title>{t("setup.done.pageTitle")}</title>
			<div className="grid justify-items-center gap-3 text-center">
				<span aria-hidden="true" className="grid size-20 place-items-center rounded-full bg-success-soft text-success">
					<Icon name="check-circle" className="size-10" />
				</span>
				<h1 id="done-title" className="text-2xl sm:text-3xl">
					{t("setup.done.title", { name: profile.name.split(/\s+/)[0] })}
				</h1>
				<p className="text-muted">{t(midtrans ? "setup.done.body" : "setup.done.bodySkipped")}</p>
			</div>
			<ul role="list" className="grid gap-2">
				<li className={item}>
					{ok}
					<span>
						<Trans i18nKey="setup.done.admin" values={{ email }} components={{ b: <b /> }} />
					</span>
				</li>
				{midtrans ? (
					<li className={item}>
						{ok}
						<span>{t("setup.done.midtrans", { mode: t(`setup.midtrans.modeName.${midtrans}`) })}</span>
					</li>
				) : (
					<li className={item}>
						<Icon name="alert" className="mt-px size-5 flex-none text-warning" />
						<span>{t("setup.done.midtransSkipped")}</span>
					</li>
				)}
				<li className={item}>
					{ok}
					<span>{t("setup.done.profile", { price: formatRupiah(profile.price) })}</span>
				</li>
			</ul>
			<div className="grid gap-1.5">
				<span id="url-label" className="text-sm font-semibold">
					{t("setup.done.link")}
				</span>
				<CopyField labelId="url-label" value={location.origin} />
			</div>
			<div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
				<Link to="/" className={`${BTN_SECONDARY} max-[479px]:w-full`}>
					<Icon name="external" className="size-4" />
					{t("setup.done.view")}
				</Link>
				{/* shortcut: "Connect Midtrans" opens the admin placeholder until AKA-45 builds Integrations. */}
				<Link to={midtrans ? "/admin" : "/admin/integrations"} className={`${BTN_PRIMARY} ml-auto max-[479px]:w-full`}>
					{t(midtrans ? "setup.done.openAdmin" : "setup.done.connect")}
					<Icon name="arrow-right" />
				</Link>
			</div>
		</section>
	);
}

type Status = { admin: boolean; session: boolean; midtrans: MidtransMode | null; done: boolean };

/** /setup. Step 1 until an admin exists; after that only the logged-in admin sees the later steps. */
export function Setup() {
	const navigate = useNavigate();
	const [status, setStatus] = useState<Status | null>(null);
	// shortcut: a skipped step 2 is only remembered until reload, which shows step 2 again.
	const [pastMidtrans, setPastMidtrans] = useState(false);
	const [finished, setFinished] = useState<Profile | null>(null);

	useEffect(() => {
		fetch("/api/setup/status")
			.then((res) => res.json())
			.then(setStatus);
	}, []);
	const away = !status || finished ? null : status.admin && !status.session ? "/admin/login" : status.done ? "/admin" : null;
	useEffect(() => {
		if (away) navigate(away, { replace: true });
	}, [away, navigate]);

	if (!status || away) return null;
	if (finished) {
		return (
			<Wizard step={4}>
				<StepDone profile={finished} midtrans={status.midtrans} />
			</Wizard>
		);
	}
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
				<StepMidtrans
					onDone={(mode) => {
						setStatus({ ...status, midtrans: mode });
						setPastMidtrans(true);
					}}
				/>
			</Wizard>
		);
	}
	return (
		<Wizard step={3} wide>
			<StepProfile onDone={setFinished} />
		</Wizard>
	);
}
