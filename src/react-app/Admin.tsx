import { useEffect, useState, type FormEvent } from "react";
import { Trans, useTranslation } from "react-i18next";
import { useLocation, useNavigate } from "react-router";
import { Icon } from "./components/Icon";
import { ImageUploads } from "./components/ImageUploads";
import { LangSwitch } from "./components/LangSwitch";
import { ThemeToggle } from "./components/ThemeToggle";
import { BTN_PRIMARY, INPUT, JSON_HEADERS } from "./components/classes";
import { Alert, Field, Logo, RevealInput, Spinner } from "./components/ui";

type LoginAlert = { kind: "wrong"; left: number } | { kind: "locked"; minutes: number; until: number } | { kind: "error" } | null;

/** /admin/login, from docs/design/screens/admin/login.html. */
export function Login() {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const loggedOut = useLocation().state?.loggedOut === true;
	const [alert, setAlert] = useState<LoginAlert>(null);
	const [busy, setBusy] = useState(false);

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
					<Logo />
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
					<Field id="em" label={t("admin.login.email")}>
						<input id="em" name="email" type="email" autoComplete="username" required className={INPUT} />
					</Field>
					<Field id="pw" label={t("admin.login.password")}>
						<RevealInput
							id="pw"
							name="password"
							autoComplete="current-password"
							required
							aria-invalid={alert?.kind === "wrong" || undefined}
							showLabel={t("admin.login.showPassword")}
							hideLabel={t("admin.login.hidePassword")}
						/>
					</Field>
					<button type="submit" disabled={busy || alert?.kind === "locked"} aria-busy={busy} className={`${BTN_PRIMARY} w-full`}>
						{busy && <Spinner />}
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
			<ImageUploads />
			<button type="button" onClick={logout} className="inline-flex items-center gap-2 self-start font-semibold">
				<Icon name="logout" />
				{t("admin.logout")}
			</button>
		</main>
	);
}
