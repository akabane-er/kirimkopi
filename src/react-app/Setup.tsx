import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { Icon } from "./components/Icon";
import { LangSwitch } from "./components/LangSwitch";
import { ThemeToggle } from "./components/ThemeToggle";
import { BTN_PRIMARY, INPUT, JSON_HEADERS } from "./components/classes";
import { Alert, Field, Logo, RevealInput, Spinner } from "./components/ui";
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

type Status = { admin: boolean; session: boolean };

/** /setup. Step 1 until an admin exists; after that only the logged-in admin sees the later steps. */
export function Setup() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const [status, setStatus] = useState<Status | null>(null);

	useEffect(() => {
		fetch("/api/setup/status")
			.then((res) => res.json())
			.then(setStatus);
	}, []);
	const locked = status?.admin && !status.session;
	useEffect(() => {
		if (locked) navigate("/admin/login", { replace: true });
	}, [locked, navigate]);

	if (!status || locked) return null;
	if (!status.admin) {
		return (
			<Wizard step={1}>
				<StepAdmin onDone={() => setStatus({ admin: true, session: true })} />
			</Wizard>
		);
	}
	// shortcut: placeholder for step 2 until AKA-34 builds the Midtrans step.
	return (
		<Wizard step={2}>
			<section className={CARD}>
				<CardHeader step={2} title={t("setup.steps.midtrans")} />
			</section>
		</Wizard>
	);
}
