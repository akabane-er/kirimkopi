// /admin/page, from docs/design/screens/admin/page-settings.html.
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { AccentFields, NameBio, PriceLocale } from "./ProfileFields";
import { useProfileForm, type ProfileForm } from "./profileForm";
import { Icon } from "./components/Icon";
import { ImageUploads } from "./components/ImageUploads";
import { BTN_GHOST_SM, BTN_SECONDARY_SM, INPUT, JSON_HEADERS, SKELETON } from "./components/classes";
import { Alert, Field, Spinner } from "./components/ui";
import { CONTACT_MAX, DEFAULT_PROFILE, LINK_BRANDS, LINK_TYPES, LINKS_MAX, URL_MAX, type LinkType, type Profile } from "../shared/profile";

const CARD = "grid content-start gap-6 rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8";

export function PageSettings() {
	const { t } = useTranslation();
	const [saved, setSaved] = useState<Profile | null>(null);
	const [failed, setFailed] = useState(false);
	const [round, setRound] = useState(0);

	useEffect(() => {
		fetch("/api/page")
			.then((res) => (res.ok ? res.json() : Promise.reject(res)))
			.then((d: { profile: Profile | null }) => setSaved(d.profile ?? DEFAULT_PROFILE))
			.catch(() => setFailed(true));
	}, [round]);

	return (
		<section className="grid gap-5">
			<title>{t("admin.page.pageTitle")}</title>
			<header className="flex flex-wrap items-start justify-between gap-3">
				<div className="grid gap-1">
					<h1 className="text-2xl lg:text-3xl">{t("admin.page.title")}</h1>
					<p className="max-w-prose text-sm text-muted">{t("admin.page.body")}</p>
				</div>
				<a href="/" target="_blank" className={`${BTN_SECONDARY_SM} text-text no-underline`}>
					<Icon name="external" className="size-4" />
					{t("admin.nav.viewPage")}
				</a>
			</header>
			{failed ? (
				<section role="alert" className={`${CARD} justify-items-center gap-3 py-10 text-center`}>
					<span className="grid size-14 place-items-center rounded-full bg-danger-soft text-danger">
						<Icon name="wifi" className="size-7" />
					</span>
					<h2 className="text-lg">{t("admin.page.loadError")}</h2>
					<p className="max-w-prose text-sm text-muted">{t("admin.page.loadErrorBody")}</p>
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
			) : saved ? (
				<SettingsForm saved={saved} onSaved={setSaved} />
			) : (
				<div aria-busy="true" className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
					<section aria-hidden="true" className={CARD}>
						<span className={`${SKELETON} h-5 w-2/5 rounded-sm`} />
						<span className={`${SKELETON} h-11 rounded-md`} />
						<span className={`${SKELETON} h-24 rounded-md`} />
						<span className={`${SKELETON} h-28 rounded-md`} />
					</section>
					<section aria-hidden="true" className={`${CARD} self-start`}>
						<span className={`${SKELETON} h-5 w-2/5 rounded-sm`} />
						<span className={`${SKELETON} h-11 w-4/5 rounded-md`} />
						<span className={`${SKELETON} h-24 rounded-md`} />
					</section>
				</div>
			)}
		</section>
	);
}

function SettingsForm({ saved, onSaved }: { saved: Profile; onSaved: (p: Profile) => void }) {
	const { t } = useTranslation();
	const navigate = useNavigate();
	const form = useProfileForm(saved);
	const { profile, set, errors } = form;
	const [busy, setBusy] = useState(false);
	const [status, setStatus] = useState<"saved" | "error" | null>(null);
	const dirty = JSON.stringify(profile) !== JSON.stringify(saved) || form.hex !== saved.accent;

	async function save(e?: FormEvent) {
		e?.preventDefault();
		setStatus(null);
		if (!form.validate()) return;
		setBusy(true);
		try {
			const res = await fetch("/api/admin/profile", { method: "PUT", headers: JSON_HEADERS, body: JSON.stringify(profile) });
			if (res.status === 401) return navigate("/admin/login", { replace: true });
			const body = await res.json();
			if (res.status === 400) return form.setErrors(body.fields);
			if (!res.ok) throw new Error(String(res.status));
			onSaved(body.profile);
			form.reset(body.profile);
			setStatus("saved");
		} catch {
			setStatus("error");
		} finally {
			setBusy(false);
		}
	}

	const error = (f: "email" | "whatsapp", text: string) => (errors.includes(f) ? text : undefined);
	const contact = (f: "legalName" | "email" | "whatsapp" | "city", type: string, autoComplete?: string) => (
		<input
			id={f}
			type={type}
			autoComplete={autoComplete}
			maxLength={CONTACT_MAX}
			value={profile[f]}
			onChange={(e) => set(f, e.target.value)}
			aria-invalid={errors.includes(f) || undefined}
			aria-describedby={errors.includes(f) ? `${f}-err` : undefined}
			className={INPUT}
		/>
	);

	return (
		<form onSubmit={save} noValidate className="grid gap-5">
			{errors.length > 0 && <Alert tone="danger" icon="alert" title={t("setup.admin.invalid", { count: errors.length })} />}
			<div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-6">
				<div className="grid gap-5 lg:gap-6">
					<Card title={t("admin.page.profile")}>
						<NameBio form={form} />
						<ImageUploads />
						<Links form={form} />
					</Card>
					<Card title={t("admin.page.coffees")}>
						<PriceLocale form={form} />
					</Card>
					<Card title={t("admin.page.contact")}>
						<p className="-mt-3 text-sm text-muted">{t("admin.page.contactHint")}</p>
						<div className="grid gap-5 sm:grid-cols-2">
							<Field id="legalName" label={t("admin.page.legalName")}>
								{contact("legalName", "text", "name")}
							</Field>
							<Field id="email" label={t("admin.page.email")} error={error("email", t("setup.admin.emailInvalid"))}>
								{contact("email", "email", "email")}
							</Field>
							<Field id="whatsapp" label={t("admin.page.whatsapp")} error={error("whatsapp", t("admin.page.whatsappInvalid"))}>
								{contact("whatsapp", "tel", "tel")}
							</Field>
							<Field id="city" label={t("admin.page.city")}>
								{contact("city", "text", "address-level2")}
							</Field>
						</div>
						<a href="/ketentuan" target="_blank" className="justify-self-start text-sm">
							{t("admin.page.previewTerms")}
						</a>
					</Card>
				</div>
				<aside className="lg:sticky lg:top-8">
					<Card title={t("admin.page.look")}>
						<div className="grid gap-4">
							<AccentFields form={form} />
						</div>
						<label className="flex min-h-tap cursor-pointer items-center justify-between gap-3">
							<span className="grid gap-0.5">
								<span className="font-semibold">{t("admin.page.credit")}</span>
								<span className="text-sm text-muted">{t("admin.page.creditHint")}</span>
							</span>
							<input
								type="checkbox"
								role="switch"
								checked={profile.credit}
								onChange={(e) => set("credit", e.target.checked)}
								className="relative h-6 w-11 flex-none cursor-pointer appearance-none rounded-full border border-strong bg-strong transition after:absolute after:top-0.5 after:left-0.5 after:size-4.5 after:rounded-full after:bg-knob after:shadow-sm after:transition checked:border-accent-ink checked:bg-accent checked:after:translate-x-5 checked:after:bg-on-accent"
							/>
						</label>
					</Card>
				</aside>
			</div>

			<div role="status" aria-live="polite" className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-(--kk-z-sticky) empty:hidden lg:bottom-6">
				{dirty ? (
					<div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg bg-inverse px-4 py-3 text-sm font-semibold text-text-inverse shadow-lg">
						<span>{errors.length ? t("admin.page.needsFixing", { count: errors.length }) : t("admin.page.unsaved")}</span>
						<span className="flex gap-2">
							<button
								type="button"
								onClick={() => {
									form.reset(saved);
									setStatus(null);
								}}
								className="inline-flex min-h-control-sm items-center rounded-full px-3 font-semibold transition hover:bg-text-inverse/15"
							>
								{t("admin.page.discard")}
							</button>
							<button type="submit" disabled={busy} aria-busy={busy} className={`${BTN_SECONDARY_SM} text-text`}>
								{busy && <Spinner />}
								{t(busy ? "admin.page.saving" : "admin.page.save")}
							</button>
						</span>
						{status === "error" && <p className="basis-full font-normal">{t("admin.page.saveError")}</p>}
					</div>
				) : (
					status === "saved" && (
						<Alert tone="success" icon="check-circle">
							{t("admin.page.saved")}
						</Alert>
					)
				)}
			</div>
		</form>
	);
}

function Card({ title, children }: { title: string; children: ReactNode }) {
	return (
		<section className={CARD}>
			<h2 className="text-lg">{title}</h2>
			{children}
		</section>
	);
}

function Links({ form }: { form: ProfileForm }) {
	const { t } = useTranslation();
	const links = form.profile.links;
	const label = (type: LinkType) => LINK_BRANDS[type] ?? t(`admin.page.type.${type}`);
	const update = (i: number, patch: Partial<Profile["links"][number]>) =>
		form.set(
			"links",
			links.map((l, j) => (j === i ? { ...l, ...patch } : l)),
		);
	return (
		<fieldset className="grid gap-2">
			<legend className="mb-1.5 text-sm font-semibold">
				{t("admin.page.links")} <span className="font-normal text-muted">{t("admin.page.linksMax")}</span>
			</legend>
			{links.map((l, i) => {
				const bad = form.errors.includes(`links.${i}`);
				return (
					<div key={i} className="grid gap-1.5">
						<div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:grid-cols-[10rem_minmax(0,1fr)_auto]">
							<select
								value={l.type}
								onChange={(e) => update(i, { type: e.target.value as LinkType })}
								aria-label={t("admin.page.linkType")}
								className={`${INPUT} max-sm:col-span-2`}
							>
								{LINK_TYPES.map((type) => (
									<option key={type} value={type}>
										{label(type)}
									</option>
								))}
							</select>
							<input
								type="url"
								inputMode="url"
								placeholder="https://"
								maxLength={URL_MAX}
								value={l.url}
								onChange={(e) => update(i, { url: e.target.value })}
								aria-label={t("admin.page.linkUrl", { type: label(l.type) })}
								aria-invalid={bad || undefined}
								aria-describedby={bad ? `link-${i}-err` : undefined}
								className={INPUT}
							/>
							<button
								type="button"
								onClick={() => form.set("links", links.filter((_, j) => j !== i))}
								aria-label={t("admin.page.removeLink")}
								className="inline-grid size-tap place-items-center rounded-full text-muted transition hover:bg-surface-sunken hover:text-text"
							>
								<Icon name="trash" />
							</button>
						</div>
						{bad && (
							<p id={`link-${i}-err`} className="flex items-start gap-1.5 text-sm font-medium text-danger">
								<Icon name="alert" className="mt-0.5 size-4 flex-none" />
								{t("admin.page.linkHttps")}
							</p>
						)}
					</div>
				);
			})}
			{links.length < LINKS_MAX && (
				<button type="button" onClick={() => form.set("links", [...links, { type: "instagram", url: "" }])} className={`${BTN_GHOST_SM} justify-self-start`}>
					<Icon name="plus" className="size-4" />
					{t("admin.page.addLink")}
				</button>
			)}
		</fieldset>
	);
}
