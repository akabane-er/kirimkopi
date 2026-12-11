import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router";
import { Icon } from "./components/Icon";
import { LangSwitch } from "./components/LangSwitch";
import { ThemeToggle } from "./components/ThemeToggle";

const JSON_HEADERS = { "content-type": "application/json" };
const BTN_PRIMARY =
	"inline-flex min-h-control-lg w-full items-center justify-center gap-2 rounded-full bg-accent px-6 text-base font-semibold text-on-accent shadow-sm transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 aria-busy:cursor-progress aria-busy:opacity-100";
const INPUT =
	"block min-h-tap w-full rounded-md border border-strong bg-surface px-3 py-2 text-base transition hover:border-muted focus:border-focus focus:shadow-focus aria-invalid:border-danger";

const TONES = {
	success: "border-success/25 bg-success-soft text-success",
	danger: "border-danger/25 bg-danger-soft text-danger",
	warning: "border-warning/25 bg-warning-soft text-warning",
};

function Alert({ tone, icon, title, children }: { tone: keyof typeof TONES; icon: string; title?: string; children: ReactNode }) {
	return (
		<div role={tone === "success" ? "status" : "alert"} className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${TONES[tone]}`}>
			<Icon name={icon} className="mt-px size-5 flex-none" />
			<div className="grid gap-0.5">
				{title && <p className="font-bold">{title}</p>}
				<p>{children}</p>
			</div>
		</div>
	);
}

type LoginAlert = { kind: "wrong"; left: number } | { kind: "locked"; minutes: number; until: number } | { kind: "error" } | null;

/** /admin/login, from docs/design/screens/admin/login.html. */
export function Login() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const loggedOut = useLocation().state?.loggedOut === true;
	const [alert, setAlert] = useState<LoginAlert>(null);
	const [busy, setBusy] = useState(false);
	const [reveal, setReveal] = useState(false);

	// Unlock the button once the lock runs out.
	useEffect(() => {
		if (alert?.kind !== "locked") return;
		const id = setTimeout(() => setAlert(null), alert.until - Date.now());
		return () => clearTimeout(id);
	}, [alert]);

	async function submit(e: FormEvent<HTMLFormElement>) {
		e.preventDefault();
		const form = new FormData(e.currentTarget);
		setBusy(true);
		try {
			const res = await fetch("/api/admin/login", {
				method: "POST",
				headers: JSON_HEADERS,
				body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
			});
			if (res.ok) return navigate("/admin", { replace: true });
			const body = await res.json();
			if (res.status === 401) setAlert({ kind: "wrong", left: body.attemptsLeft });
			else if (res.status === 429)
				setAlert({ kind: "locked", minutes: Math.ceil(body.retryAfterSeconds / 60), until: Date.now() + body.retryAfterSeconds * 1000 });
			else setAlert({ kind: "error" });
		} catch {
			setAlert({ kind: "error" });
		} finally {
			setBusy(false);
		}
	}

	return (
		<div className="grid min-h-dvh place-items-center px-gutter py-6">
			<title>{t("admin.login.pageTitle")}</title>
			<main className="grid w-full max-w-form gap-5">
				<div className="flex items-center justify-between gap-2">
					<span className="inline-flex items-center gap-2 font-display text-lg leading-none font-bold tracking-tight">
						<Icon name="logo" className="size-7" />
						<span>
							Kirim<span className="text-accent-ink">Kopi</span>
						</span>
					</span>
					<span className="flex items-center gap-2">
						<LangSwitch />
						<ThemeToggle />
					</span>
				</div>
				<header className="grid gap-2">
					<h1 className="text-2xl">{t("admin.login.title")}</h1>
					<p className="text-muted">{t("admin.login.subtitle")}</p>
				</header>

				{loggedOut && !alert && (
					<Alert tone="success" icon="check-circle">
						{t("admin.login.loggedOut")}
					</Alert>
				)}
				{alert?.kind === "wrong" && (
					<Alert tone="danger" icon="x-circle" title={t("admin.login.wrongTitle")}>
						{t("admin.login.attemptsLeft", { count: alert.left })}
					</Alert>
				)}
				{alert?.kind === "locked" && (
					<Alert tone="warning" icon="clock" title={t("admin.login.lockedTitle")}>
						{t("admin.login.lockedBody", { count: alert.minutes })}
					</Alert>
				)}
				{alert?.kind === "error" && (
					<Alert tone="danger" icon="x-circle">
						{t("admin.login.error")}
					</Alert>
				)}

				<form onSubmit={submit} className="grid gap-4 rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8">
					<div className="grid gap-1.5">
						<label htmlFor="em" className="text-sm font-semibold">
							{t("admin.login.email")}
						</label>
						<input id="em" name="email" type="email" autoComplete="username" required className={INPUT} />
					</div>
					<div className="grid gap-1.5">
						<label htmlFor="pw" className="text-sm font-semibold">
							{t("admin.login.password")}
						</label>
						<div className="relative">
							<input
								id="pw"
								name="password"
								type={reveal ? "text" : "password"}
								autoComplete="current-password"
								required
								aria-invalid={alert?.kind === "wrong" || undefined}
								className={`${INPUT} pr-13`}
							/>
							<button
								type="button"
								onClick={() => setReveal(!reveal)}
								aria-pressed={reveal}
								aria-label={t(reveal ? "admin.login.hidePassword" : "admin.login.showPassword")}
								className="absolute top-0 right-0 inline-grid size-tap place-items-center rounded-full hover:bg-surface-sunken"
							>
								<Icon name={reveal ? "eye-off" : "eye"} />
							</button>
						</div>
					</div>
					<button type="submit" disabled={busy || alert?.kind === "locked"} aria-busy={busy} className={BTN_PRIMARY}>
						{busy && <span aria-hidden="true" className="inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />}
						{t(busy ? "admin.login.submitting" : "admin.login.submit")}
					</button>
					<p className="text-sm text-muted">
						<Trans i18nKey="admin.login.forgot" components={{ code: <code /> }} />
					</p>
				</form>
			</main>
		</div>
	);
}

/** Every /admin page except login. Sends the visitor to login without a valid session. */
export function AdminGate() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const [email, setEmail] = useState<string | null>(null);

	useEffect(() => {
		fetch("/api/admin/account")
			.then((res) => (res.ok ? res.json() : Promise.reject(res)))
			.then(
				(a: { email: string }) => setEmail(a.email),
				() => navigate("/admin/login", { replace: true }),
			);
	}, [navigate]);

	async function logout() {
		await fetch("/api/admin/logout", { method: "POST", headers: JSON_HEADERS }).catch(() => {});
		navigate("/admin/login", { replace: true, state: { loggedOut: true } });
	}

	if (!email) return null;
	// shortcut: placeholder until the admin shell and dashboard tickets land.
	return (
		<main className="mx-auto grid max-w-form gap-4 p-gutter">
			<h1>Admin</h1>
			<p className="text-muted">{email}</p>
			<button type="button" onClick={logout} className="inline-flex items-center gap-2 self-start font-semibold">
				<Icon name="logout" />
				{t("admin.logout")}
			</button>
		</main>
	);
}
