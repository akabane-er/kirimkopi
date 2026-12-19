import { useEffect, useRef, useState, type FormEvent } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from "react-router";
import { Dashboard } from "./Dashboard";
import { PageSettings } from "./PageSettings";
import { TipHistory } from "./TipHistory";
import { Icon } from "./components/Icon";
import { LangSwitch } from "./components/LangSwitch";
import { ThemeToggle } from "./components/ThemeToggle";
import { EMAIL, MIN_PASSWORD } from "../shared/validate";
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
	return (
		<div className="min-h-dvh lg:grid lg:grid-cols-[var(--kk-width-admin-nav)_minmax(0,1fr)]">
			<header className="sticky top-0 z-(--kk-z-sticky) flex min-h-14 items-center gap-2 border-b border-border bg-bg/92 px-gutter py-2 backdrop-blur-[10px] lg:hidden">
				<Link to="/admin" aria-label={t("admin.nav.overview")} className="mr-auto text-text no-underline">
					<Logo />
				</Link>
				<a href="/" target="_blank" aria-label={t("admin.nav.viewPage")} className={ICON_BTN}>
					<Icon name="external" />
				</a>
				<ThemeToggle />
			</header>
			<nav
				aria-label={t("admin.nav.label")}
				className="sticky top-0 hidden h-dvh flex-col gap-1 overflow-y-auto border-r border-border bg-surface px-3 py-5 lg:flex"
			>
				<Link to="/admin" className="px-3 pb-4 text-text no-underline">
					<Logo />
				</Link>
				<NavList onLogout={logout} />
			</nav>
			<main className="mx-auto grid w-full max-w-[72rem] min-w-0 content-start gap-5 px-gutter pt-5 pb-[calc(5rem+--spacing(6))] lg:gap-6 lg:px-10 lg:pt-8 lg:pb-16">
				<Routes>
					<Route index element={<Dashboard />} />
					<Route path="account" element={<Account email={email} onSaved={setEmail} />} />
					<Route path="tips" element={<TipHistory />} />
					<Route path="page" element={<PageSettings />} />
					{/* shortcut: placeholder until AKA-45 builds integrations. */}
					<Route path="integrations" element={<Soon title={t("admin.nav.integrations")} />} />
					<Route path="*" element={<Soon title={t("common.notFound")} />} />
				</Routes>
			</main>
			<BottomNav onLogout={logout} />
		</div>
	);
}

const ICON_BTN = "inline-grid size-tap place-items-center rounded-full text-text transition hover:bg-surface-sunken";

const NAV_LINK =
	"relative flex min-h-tap w-full items-center gap-3 rounded-md px-3 text-sm font-semibold text-muted no-underline transition hover:bg-surface-sunken hover:text-text hover:no-underline aria-[current=page]:bg-accent-soft aria-[current=page]:text-text aria-[current=page]:before:absolute aria-[current=page]:before:inset-y-2 aria-[current=page]:before:left-0 aria-[current=page]:before:w-[3px] aria-[current=page]:before:rounded-[3px] aria-[current=page]:before:bg-accent-ink [&[aria-current=page]>svg]:text-accent-ink";

/** The full nav: sidebar on desktop, drawer on mobile. */
function NavList({ onLogout, onNavigate }: { onLogout: () => void; onNavigate?: () => void }) {
	const { t } = useTranslation();
	const item = (to: string, icon: string, label: string) => (
		<li>
			<NavLink to={to} end onClick={onNavigate} className={NAV_LINK}>
				<Icon name={icon} />
				{t(label)}
			</NavLink>
		</li>
	);
	return (
		<>
			<ul role="list" className="grid gap-0.5">
				{item("/admin", "grid", "admin.nav.overview")}
				{item("/admin/tips", "receipt", "admin.nav.tips")}
				<li>
					<p className="mx-3 mt-4 mb-1 text-xs font-bold tracking-caps text-muted uppercase">{t("admin.nav.settings")}</p>
				</li>
				{item("/admin/page", "palette", "admin.nav.page")}
				{item("/admin/integrations", "plug", "admin.nav.integrations")}
				{item("/admin/account", "user", "admin.nav.account")}
			</ul>
			<div className="mt-auto grid gap-2 border-t border-border pt-4">
				<a href="/" target="_blank" className={NAV_LINK}>
					<Icon name="external" />
					{t("admin.nav.viewPage")}
				</a>
				<button type="button" onClick={onLogout} className={NAV_LINK}>
					<Icon name="logout" />
					{t("admin.logout")}
				</button>
				<div className="flex items-center justify-between px-3">
					<LangSwitch />
					<ThemeToggle />
				</div>
			</div>
		</>
	);
}

const BN_ITEM =
	"group grid min-h-14 content-center justify-items-center gap-0.5 rounded-md p-1 text-xs font-semibold text-muted no-underline hover:text-text hover:no-underline aria-[current=page]:text-text";
const BN_PILL =
	"grid h-7 w-14 place-items-center rounded-full group-aria-[current=page]:bg-accent-soft-strong group-aria-[current=page]:text-accent-ink";

/** Mobile bottom nav: three shortcuts and a Menu button that opens the full nav in a drawer. */
function BottomNav({ onLogout }: { onLogout: () => void }) {
	const { t } = useTranslation();
	const drawer = useRef<HTMLDialogElement>(null);
	const close = () => drawer.current?.close();
	const item = (to: string, icon: string, label: string) => (
		<NavLink to={to} end className={BN_ITEM}>
			<span className={BN_PILL}>
				<Icon name={icon} />
			</span>
			<span className="max-w-full truncate">{t(label)}</span>
		</NavLink>
	);
	return (
		<>
			<nav
				aria-label={t("admin.nav.main")}
				className="fixed inset-x-0 bottom-0 z-(--kk-z-sticky) grid grid-cols-4 border-t border-border bg-surface-raised p-1 pb-[calc(--spacing(1)+env(safe-area-inset-bottom))] shadow-md lg:hidden"
			>
				{item("/admin", "grid", "admin.nav.overview")}
				{item("/admin/tips", "receipt", "admin.nav.history")}
				{item("/admin/page", "palette", "admin.nav.pageShort")}
				<button type="button" aria-haspopup="dialog" onClick={() => drawer.current?.showModal()} className={BN_ITEM}>
					<span className={BN_PILL}>
						<Icon name="menu" />
					</span>
					<span>{t("admin.nav.menu")}</span>
				</button>
			</nav>
			{/* A click on the backdrop lands on the <dialog> itself; the inner div covers the rest. */}
			<dialog
				ref={drawer}
				aria-label={t("admin.nav.label")}
				onClick={(e) => e.target === e.currentTarget && close()}
				className="m-0 ml-auto h-dvh max-h-none w-[min(20rem,88vw)] max-w-none rounded-l-xl border-0 bg-surface-raised p-0 text-text shadow-lg backdrop:bg-scrim"
			>
				<div className="flex h-full flex-col gap-1 px-3 pt-5 pb-6">
					<div className="flex items-center justify-between pl-3">
						<Logo />
						<button type="button" onClick={close} aria-label={t("admin.nav.closeMenu")} className={ICON_BTN}>
							<Icon name="x" />
						</button>
					</div>
					<NavList onLogout={onLogout} onNavigate={close} />
				</div>
			</dialog>
		</>
	);
}

/** A page that a later ticket builds. */
function Soon({ title }: { title: string }) {
	const { t } = useTranslation();
	return (
		<header className="grid gap-1">
			<h1 className="text-2xl lg:text-3xl">{title}</h1>
			<p className="text-sm text-muted">{t("admin.nav.soon")}</p>
		</header>
	);
}

type AccountField = "email" | "password" | "password2" | "currentPassword";
type AccountAlert = { kind: "wrong"; left: number } | { kind: "locked"; minutes: number } | { kind: "error" } | null;

/** /admin/account, from docs/design/screens/admin/account.html. */
function Account({ email, onSaved }: { email: string; onSaved: (email: string) => void }) {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const [form, setForm] = useState({ email, password: "", password2: "", currentPassword: "" });
	const [errors, setErrors] = useState<AccountField[]>([]);
	const [alert, setAlert] = useState<AccountAlert>(null);
	const [saved, setSaved] = useState<"password" | "email" | null>(null);
	const [busy, setBusy] = useState(false);

	const set = (key: AccountField, value: string) => {
		setForm((f) => ({ ...f, [key]: value }));
		setErrors((e) => e.filter((f) => f !== key));
		setSaved(null);
	};

	async function save(e: FormEvent) {
		e.preventDefault();
		const bad = [
			EMAIL.test(form.email.trim()) ? null : "email",
			form.password === "" || form.password.length >= MIN_PASSWORD ? null : "password",
			form.password2 === form.password ? null : "password2",
			form.currentPassword ? null : "currentPassword",
		].filter((f) => f !== null) as AccountField[];
		setErrors(bad);
		setAlert(null);
		setSaved(null);
		if (bad.length) return;
		setBusy(true);
		try {
			const res = await fetch("/api/admin/account", {
				method: "PUT",
				headers: JSON_HEADERS,
				body: JSON.stringify({ email: form.email, password: form.password, currentPassword: form.currentPassword }),
			});
			if (res.status === 401) return navigate("/admin/login", { replace: true });
			const body = await res.json();
			if (res.ok) {
				onSaved(body.email);
				setForm({ email: body.email, password: "", password2: "", currentPassword: "" });
				setSaved(body.loggedOutOthers ? "password" : "email");
			} else if (res.status === 403) setAlert({ kind: "wrong", left: body.attemptsLeft });
			else if (res.status === 429) setAlert({ kind: "locked", minutes: Math.ceil(body.retryAfterSeconds / 60) });
			else if (res.status === 400) setErrors(body.fields);
			else setAlert({ kind: "error" });
		} catch {
			setAlert({ kind: "error" });
		} finally {
			setBusy(false);
		}
	}

	const has = (f: AccountField) => errors.includes(f);
	const aria = (f: AccountField, hint?: string) => ({
		"aria-invalid": has(f) || undefined,
		"aria-describedby": has(f) ? `${f}-err` : hint,
	});

	return (
		<section className="grid gap-5">
			<title>{t("admin.account.pageTitle")}</title>
			<header className="grid gap-2">
				<h1 className="text-2xl">{t("admin.account.title")}</h1>
				<p className="text-muted">{t("admin.account.body")}</p>
			</header>
			<form onSubmit={save} noValidate className="grid max-w-prose gap-5 rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8">
				{alert?.kind === "wrong" && (
					<Alert tone="danger" icon="x-circle" title={t("admin.account.wrongTitle")}>
						{t("admin.account.nothingChanged")} {t("admin.login.attemptsLeft", { count: alert.left })}
					</Alert>
				)}
				{alert?.kind === "locked" && (
					<Alert tone="warning" icon="clock" title={t("admin.login.lockedTitle")}>
						{t("admin.login.lockedBody", { count: alert.minutes })}
					</Alert>
				)}
				{alert?.kind === "error" && (
					<Alert tone="danger" icon="x-circle">
						{t("admin.account.error")}
					</Alert>
				)}
				<Field id="email" label={t("admin.login.email")} error={has("email") ? t("setup.admin.emailInvalid") : undefined}>
					<input
						id="email"
						type="email"
						autoComplete="username"
						value={form.email}
						onChange={(e) => set("email", e.target.value)}
						className={INPUT}
						{...aria("email")}
					/>
				</Field>
				<div className="grid gap-5 sm:grid-cols-2">
					<Field
						id="password"
						label={
							<>
								{t("admin.account.newPassword")} <span className="font-normal text-muted">{t("images.optional")}</span>
							</>
						}
						hint={has("password") ? undefined : t("admin.account.newPasswordHint")}
						error={has("password") ? t("setup.admin.passwordShort", { count: form.password.length }) : undefined}
					>
						<input
							id="password"
							type="password"
							autoComplete="new-password"
							value={form.password}
							onChange={(e) => set("password", e.target.value)}
							className={INPUT}
							{...aria("password", "password-hint")}
						/>
					</Field>
					<Field
						id="password2"
						label={t("admin.account.repeatPassword")}
						error={has("password2") ? t("setup.admin.passwordMismatch") : undefined}
					>
						<input
							id="password2"
							type="password"
							autoComplete="new-password"
							value={form.password2}
							onChange={(e) => set("password2", e.target.value)}
							className={INPUT}
							{...aria("password2")}
						/>
					</Field>
				</div>
				<hr className="border-border" />
				<Field
					id="currentPassword"
					label={t("admin.account.currentPassword")}
					hint={has("currentPassword") ? undefined : t("admin.account.currentPasswordHint")}
					error={has("currentPassword") ? t("admin.account.currentPasswordRequired") : undefined}
				>
					<input
						id="currentPassword"
						type="password"
						autoComplete="current-password"
						value={form.currentPassword}
						onChange={(e) => set("currentPassword", e.target.value)}
						className={INPUT}
						{...aria("currentPassword", "currentPassword-hint")}
						aria-invalid={has("currentPassword") || alert?.kind === "wrong" || undefined}
					/>
				</Field>
				<div role="status" aria-live="polite">
					{saved && (
						<Alert tone="success" icon="check-circle">
							{t(saved === "password" ? "admin.account.savedPassword" : "admin.account.saved")}
						</Alert>
					)}
				</div>
				<button
					type="submit"
					disabled={busy || alert?.kind === "locked"}
					aria-busy={busy}
					className={`${BTN_PRIMARY} justify-self-end max-[479px]:w-full`}
				>
					{busy && <Spinner />}
					{t(busy ? "admin.account.saving" : "admin.account.save")}
				</button>
			</form>
		</section>
	);
}
