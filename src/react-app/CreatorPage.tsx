// The public creator page at "/": profile header and tip box (docs/design/screens/public/creator-page.html).
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { applyAccent } from "./accent";
import { applyDefaultLang } from "./i18n";
import { BTN_PRIMARY, INPUT, JSON_HEADERS } from "./components/classes";
import { Icon } from "./components/Icon";
import { LangSwitch } from "./components/LangSwitch";
import { ThemeToggle } from "./components/ThemeToggle";
import { Alert, Field, Spinner } from "./components/ui";
import { formatRupiah } from "../shared/format";
import type { MidtransMode } from "../shared/midtrans";
import type { Profile } from "../shared/profile";
import { COFFEE_OPTIONS, MESSAGE_MAX, SUPPORTER_NAME_MAX, TIP_MAX, TIP_MIN } from "../shared/tip";

interface PageData {
	profile: Profile | null;
	avatar: string | null;
	cover: string | null;
	tipping: { acceptingTips: boolean; mode: MidtransMode | null; clientKey: string | null };
}

const SKELETON =
	"block animate-shimmer bg-[linear-gradient(90deg,var(--kk-color-skeleton)_0%,var(--kk-color-skeleton-shine)_40%,var(--kk-color-skeleton)_80%)] bg-size-[300%_100%]";
const CARD = "rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8";

const Controls = () => (
	<div className="absolute top-3 right-3 z-20 flex items-center gap-2">
		<LangSwitch />
		<ThemeToggle />
	</div>
);

export function CreatorPage() {
	const { t } = useTranslation();
	const [data, setData] = useState<PageData | null>(null);
	const [failed, setFailed] = useState(false);

	useEffect(() => {
		fetch("/api/page")
			.then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
			.then((d: PageData) => {
				if (d.profile) {
					applyAccent(d.profile.accent);
					applyDefaultLang(d.profile.locale);
					document.title = `${d.profile.name} · KirimKopi`;
				}
				setData(d);
			})
			.catch(() => setFailed(true));
	}, []);

	if (failed)
		return (
			<main className="relative grid min-h-dvh place-items-center px-gutter py-16">
				<Controls />
				<div role="alert" className="grid max-w-form justify-items-center gap-3 text-center">
					<span className="grid size-16 place-items-center rounded-full bg-danger-soft text-danger">
						<Icon name="wifi" className="size-8" />
					</span>
					<h1 className="text-2xl">{t("public.loadError.title")}</h1>
					<p className="text-muted">{t("public.loadError.body")}</p>
					<button type="button" onClick={() => location.reload()} className={`${BTN_PRIMARY} mt-2`}>
						<Icon name="refresh" className="size-4" />
						{t("public.loadError.retry")}
					</button>
				</div>
			</main>
		);

	// Before setup there is no profile yet; the page then only says it isn't accepting tips.
	const name = data?.profile?.name ?? "KirimKopi";
	return (
		<>
			<header className={`relative h-cover overflow-hidden md:h-cover-md lg:h-cover-lg ${data && !data.cover ? "kk-cover" : ""}`}>
				{data?.cover && <img src={data.cover} alt="" className="absolute inset-0 size-full object-cover" />}
				{!data && <span aria-hidden="true" className={`${SKELETON} absolute inset-0`} />}
				<Controls />
			</header>

			<main className="mx-auto grid max-w-page gap-5 px-gutter pb-12 lg:grid-cols-[minmax(0,1fr)_var(--kk-width-tipbox)] lg:gap-x-10 lg:px-gutter-lg lg:pb-16">
				<section aria-labelledby="creator-name" className="relative z-10 -mt-12 md:-mt-16">
					{data ? (
						<>
							<Avatar name={name} src={data.avatar} />
							<h1 id="creator-name" className="mt-3">
								{name}
							</h1>
							{data.profile?.bio && <p className="mt-2 max-w-prose whitespace-pre-line">{data.profile.bio}</p>}
						</>
					) : (
						<div aria-busy="true" aria-label={t("public.loading")} className="grid gap-2">
							<span aria-hidden="true" className={`${SKELETON} size-24 rounded-full lg:size-30`} />
							<span aria-hidden="true" className={`${SKELETON} mt-2 h-5 w-3/5 rounded-sm`} />
							<span aria-hidden="true" className={`${SKELETON} h-3 rounded-sm`} />
							<span aria-hidden="true" className={`${SKELETON} h-3 w-3/4 rounded-sm`} />
						</div>
					)}
				</section>

				<section aria-labelledby="tip-title" className="relative z-10 lg:sticky lg:top-6 lg:-mt-16 lg:self-start">
					{!data ? (
						<div aria-hidden="true" className={`${CARD} grid gap-4`}>
							<span className={`${SKELETON} h-5 w-3/5 rounded-sm`} />
							<div className="grid grid-cols-3 gap-2">
								{COFFEE_OPTIONS.map((n) => (
									<span key={n} className={`${SKELETON} h-24 rounded-lg`} />
								))}
							</div>
							<span className={`${SKELETON} h-tap rounded-md`} />
							<span className={`${SKELETON} h-tap rounded-md`} />
							<span className={`${SKELETON} h-control-lg rounded-full`} />
						</div>
					) : data.profile && data.tipping.acceptingTips ? (
						<TipBox
							profile={data.profile}
							mode={data.tipping.mode!}
							clientKey={data.tipping.clientKey!}
						/>
					) : (
						<div className={`${CARD} grid justify-items-center gap-3 text-center`}>
							<span className="grid size-14 place-items-center rounded-full bg-surface-sunken text-muted">
								<Icon name="clock" className="size-7" />
							</span>
							<h2 id="tip-title" className="text-xl">
								{t("public.notAccepting.title", { name })}
							</h2>
							<p className="text-muted">{t("public.notAccepting.body")}</p>
						</div>
					)}
				</section>
			</main>

			{data && (
				// shortcut: the credit is always on; AKA-44 adds the page-settings switch that hides it.
				<footer className="flex flex-wrap items-center justify-center gap-4 px-gutter pt-6 pb-10 text-sm">
					<Link to="/ketentuan" className="text-muted no-underline hover:text-text">
						{t("public.footer.terms")}
					</Link>
					<a
						href="https://github.com/akabane-er/kirimkopi"
						className="inline-flex items-center gap-1.5 text-muted no-underline hover:text-text"
					>
						{t("public.footer.madeWith")}
						<Icon name="logo" className="size-5 text-text" />
						<span className="font-display font-bold text-text">
							Kirim<span className="text-accent-ink">Kopi</span>
						</span>
						{t("public.footer.openSource")}
					</a>
				</footer>
			)}
		</>
	);
}

function Avatar({ name, src }: { name: string; src: string | null }) {
	const { t } = useTranslation();
	const alt = t("public.avatarAlt", { name });
	const initials = name
		.split(/\s+/)
		.slice(0, 2)
		.map((w) => w[0])
		.join("")
		.toUpperCase();
	return (
		<span
			role={src ? undefined : "img"}
			aria-label={src ? undefined : alt}
			className="grid size-24 place-items-center overflow-hidden rounded-full bg-accent font-display text-3xl font-heading text-on-accent shadow-[0_0_0_4px_var(--kk-color-bg),var(--kk-shadow-md)] lg:size-30"
		>
			{src ? <img src={src} alt={alt} className="size-full object-cover" /> : initials}
		</span>
	);
}

// snap.js from the host that matches the mode, loaded once.
const SNAP_HOST: Record<MidtransMode, string> = {
	sandbox: "https://app.sandbox.midtrans.com",
	production: "https://app.midtrans.com",
};
interface Snap {
	pay(token: string, options: { onSuccess(): void; onPending(): void; onError(): void; onClose(): void }): void;
}
let snapLoad: Promise<Snap> | null = null;
function loadSnap(mode: MidtransMode, clientKey: string): Promise<Snap> {
	snapLoad ??= new Promise((resolve, reject) => {
		const script = document.createElement("script");
		script.src = `${SNAP_HOST[mode]}/snap/snap.js`;
		script.dataset.clientKey = clientKey;
		script.onload = () => resolve((window as unknown as { snap: Snap }).snap);
		script.onerror = () => {
			snapLoad = null; // let the next Pay try again
			script.remove();
			reject(new Error("snap.js failed to load"));
		};
		document.head.append(script);
	});
	return snapLoad;
}

type SubmitState = "idle" | "submitting" | "error" | "rate_limited";

function TipBox({ profile, mode, clientKey }: { profile: Profile; mode: MidtransMode; clientKey: string }) {
	const { t, i18n } = useTranslation();
	const navigate = useNavigate();
	const [coffees, setCoffees] = useState<number | null>(3);
	const [amountText, setAmountText] = useState("");
	const [touched, setTouched] = useState(false);
	const [name, setName] = useState("");
	const [anonymous, setAnonymous] = useState(false);
	const [message, setMessage] = useState("");
	const [state, setState] = useState<SubmitState>("idle");

	// Warm up Snap so Pay opens it straight away; a failure here is retried on Pay.
	useEffect(() => {
		loadSnap(mode, clientKey).catch(() => {});
	}, [mode, clientKey]);

	const amount = Number(amountText.replace(/\D/g, "")) || 0;
	const total = amount || (coffees ?? 0) * profile.price;
	const outOfRange = amount > 0 && (amount < TIP_MIN || amount > TIP_MAX);
	const showRange = outOfRange && touched;
	const range = { min: formatRupiah(TIP_MIN), max: formatRupiah(TIP_MAX) };
	const submitting = state === "submitting";

	async function submit(e: FormEvent) {
		e.preventDefault();
		setTouched(true);
		if (submitting || outOfRange || total === 0) return;
		setState("submitting");
		try {
			const res = await fetch("/api/tips", {
				method: "POST",
				headers: JSON_HEADERS,
				body: JSON.stringify({
					...(amount ? { amount } : { coffees }),
					name: anonymous ? null : name.trim() || null,
					anonymous,
					message: message.trim(),
					locale: i18n.language,
				}),
			});
			if (!res.ok) return setState(res.status === 429 ? "rate_limited" : "error");
			const { orderId, token } = (await res.json()) as { orderId: string; token: string };
			const snap = await loadSnap(mode, clientKey);
			const toStatus = () => navigate(`/tip/${orderId}`);
			snap.pay(token, {
				onSuccess: toStatus,
				onPending: toStatus,
				onError: () => setState("error"),
				onClose: () => setState("idle"),
			});
		} catch {
			setState("error");
		}
	}

	const label = amount
		? t("public.tipBox.sendAmount", { total: formatRupiah(amount) })
		: coffees
			? t("public.tipBox.send", { count: coffees, total: formatRupiah(total) })
			: t("public.tipBox.pick");

	return (
		<form
			onSubmit={submit}
			noValidate
			className={`${CARD} grid gap-5 border-[color-mix(in_oklab,var(--kk-accent-ink)_30%,var(--kk-color-border))] bg-[linear-gradient(180deg,var(--kk-accent-soft)_0,var(--kk-color-surface)_6rem)] lg:shadow-lg`}
		>
			<div>
				{mode === "sandbox" && (
					<p className="mb-2 flex flex-wrap items-center gap-2">
						<span className="inline-flex items-center gap-1 rounded-full bg-info-soft px-2 py-0.5 text-xs font-bold whitespace-nowrap text-info before:size-1.5 before:rounded-full before:bg-current">
							{t("public.sandbox.badge")}
						</span>
						<span className="text-sm text-muted">{t("public.sandbox.note")}</span>
					</p>
				)}
				<h2 id="tip-title">{t("public.tipBox.title", { name: profile.name })}</h2>
				<p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-sm">
					<Icon name="cup" className="size-4 text-accent-ink" />
					{t("public.tipBox.perCoffee")} <strong>{formatRupiah(profile.price)}</strong>
				</p>
			</div>

			<fieldset className="grid grid-cols-3 gap-2">
				<legend className="sr-only">{t("public.tipBox.howMany")}</legend>
				{COFFEE_OPTIONS.map((n) => (
					<label key={n} className="group relative block cursor-pointer">
						<input
							type="radio"
							name="coffees"
							value={n}
							checked={coffees === n}
							onChange={() => {
								setCoffees(n);
								setAmountText("");
								setTouched(false);
							}}
							className="peer absolute inset-0 m-0 cursor-pointer opacity-0"
						/>
						<span className="grid justify-items-center gap-1 rounded-lg border-[length:var(--kk-border-thick)] border-strong bg-surface px-1 py-3 text-center transition ease-spring group-hover:border-accent-ink peer-checked:-translate-y-px peer-checked:border-accent-ink peer-checked:bg-accent-soft-strong peer-checked:shadow-[inset_0_0_0_1px_var(--kk-accent-ink)] peer-focus-visible:shadow-focus">
							<span aria-hidden="true" className="flex h-8 items-end justify-center text-accent-ink">
								{Array.from({ length: Math.min(n, 3) }, (_, i) => (
									<Icon key={i} name="cup-fill" className={`size-6 ${i ? "-ml-2" : ""}`} />
								))}
							</span>
							<span className="font-display text-xl font-heading">
								{n} <span className="sr-only">{t("public.tipBox.coffees", { count: n })}</span>
							</span>
							<span className="text-xs font-semibold text-muted tabular-nums group-has-checked:text-text">
								{formatRupiah(n * profile.price)}
							</span>
						</span>
						<span
							aria-hidden="true"
							className="absolute -top-1.5 -right-1.5 hidden size-5 place-items-center rounded-full bg-accent text-on-accent shadow-[0_0_0_3px_var(--kk-color-surface)] peer-checked:grid"
						>
							<Icon name="check" className="size-3" />
						</span>
					</label>
				))}
			</fieldset>

			<div className="flex items-center gap-3 text-xs font-bold tracking-caps text-muted uppercase before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
				{t("public.tipBox.or")}
			</div>

			<Field
				id="tip-amount"
				label={t("public.tipBox.custom")}
				hint={t("public.tipBox.customHint", range)}
				error={showRange ? t("public.tipBox.range", range) : undefined}
			>
				<div
					data-invalid={showRange}
					className="flex overflow-hidden rounded-md border border-strong bg-surface focus-within:border-focus focus-within:shadow-focus data-[invalid=true]:border-danger"
				>
					<span className="flex items-center bg-surface-sunken px-3 font-semibold text-muted">Rp</span>
					<input
						id="tip-amount"
						inputMode="numeric"
						autoComplete="off"
						placeholder={t("public.tipBox.customPlaceholder")}
						value={amountText}
						onChange={(e) => {
							const digits = e.target.value.replace(/\D/g, "").slice(0, 9);
							setAmountText(digits ? Number(digits).toLocaleString("id-ID") : "");
							setCoffees(null);
						}}
						onBlur={() => setTouched(amount > 0)}
						aria-invalid={showRange}
						aria-describedby={showRange ? "tip-amount-err" : "tip-amount-hint"}
						className="min-h-tap w-full min-w-0 bg-transparent px-3 py-2 text-base tabular-nums outline-none"
					/>
				</div>
			</Field>

			<div className="grid gap-1.5">
				<label htmlFor="tip-name" className="text-sm font-semibold">
					{t("public.tipBox.name")} <span className="font-normal text-muted">{t("images.optional")}</span>
				</label>
				<input
					id="tip-name"
					maxLength={SUPPORTER_NAME_MAX}
					autoComplete="nickname"
					placeholder={t("public.tipBox.namePlaceholder")}
					value={name}
					onChange={(e) => setName(e.target.value)}
					disabled={anonymous}
					className={`${INPUT} disabled:cursor-not-allowed disabled:opacity-50`}
				/>
				<label className="flex min-h-tap cursor-pointer items-start gap-3 py-2">
					<input
						type="checkbox"
						checked={anonymous}
						onChange={(e) => setAnonymous(e.target.checked)}
						className="mt-0.5 size-5 flex-none accent-accent"
					/>
					<span className="text-sm">
						<span className="block font-semibold">{t("public.tipBox.anonTitle")}</span>
						<span className="block text-muted">{t("public.tipBox.anonDesc")}</span>
					</span>
				</label>
			</div>

			<div className="grid gap-1.5">
				<div className="flex items-baseline justify-between gap-2">
					<label htmlFor="tip-msg" className="text-sm font-semibold">
						{t("public.tipBox.message")} <span className="font-normal text-muted">{t("images.optional")}</span>
					</label>
					<span aria-live="polite" className="text-xs text-muted tabular-nums">
						{message.length}/{MESSAGE_MAX}
					</span>
				</div>
				<textarea
					id="tip-msg"
					rows={3}
					maxLength={MESSAGE_MAX}
					placeholder={t("public.tipBox.messagePlaceholder", { name: profile.name })}
					value={message}
					onChange={(e) => setMessage(e.target.value)}
					className={`${INPUT} min-h-24 resize-y`}
				/>
			</div>

			<div aria-live="polite" className="flex items-center justify-between gap-3 rounded-lg bg-surface-sunken px-4 py-3">
				<span>
					<span className="text-sm text-muted">{t("public.tipBox.total")}</span>
					{!amount && coffees && (
						<span className="block text-xs text-muted">{t("public.tipBox.coffees", { count: coffees })}</span>
					)}
				</span>
				<span className="font-display text-2xl font-heading tabular-nums">{formatRupiah(total)}</span>
			</div>

			{(state === "error" || state === "rate_limited") && (
				<Alert tone="danger" icon="alert" title={t("public.tipBox.errorTitle")}>
					{t(state === "rate_limited" ? "public.tipBox.rateLimited" : "public.tipBox.errorBody")}
				</Alert>
			)}

			<button
				type="submit"
				aria-busy={submitting}
				aria-disabled={!submitting && (outOfRange || total === 0)}
				className={`${BTN_PRIMARY} w-full text-lg aria-disabled:cursor-not-allowed aria-disabled:opacity-50`}
			>
				{submitting ? <Spinner /> : <Icon name="send" />}
				{submitting ? t("public.tipBox.submitting") : label}
			</button>

			<p className="flex items-start gap-2 text-xs text-muted">
				<Icon name="lock" className="mt-0.5 size-4 flex-none" />
				{t("public.tipBox.secure", { name: profile.name })}
			</p>
		</form>
	);
}
