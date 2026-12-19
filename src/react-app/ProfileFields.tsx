// Profile fields shared by setup step 3 and /admin/page. Each piece renders fragments for a `grid gap-6` parent.
import { useTranslation } from "react-i18next";
import { Icon } from "./components/Icon";
import { INPUT } from "./components/classes";
import { Field } from "./components/ui";
import { HEX, type ProfileForm } from "./profileForm";
import { accentVars, kkAccent } from "../shared/accent";
import { formatRupiah } from "../shared/format";
import { ACCENT_PRESETS, BIO_MAX, NAME_MAX, type Profile, type ProfileField } from "../shared/profile";

export const COUNTER = "text-xs text-muted tabular-nums data-[over=true]:font-bold data-[over=true]:text-danger";
const initials = (name: string) =>
	name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((w) => w[0].toUpperCase())
		.join("") || "?";

const errorProps = (form: ProfileForm, f: ProfileField, hint?: string) => ({
	"aria-invalid": form.errors.includes(f) || undefined,
	"aria-describedby": form.errors.includes(f) ? `${f}-err` : hint,
});

export function NameBio({ form }: { form: ProfileForm }) {
	const { t } = useTranslation();
	const { profile, set, errors } = form;
	const nameError = !errors.includes("name")
		? undefined
		: profile.name.trim().toLowerCase() === "creator"
			? t("setup.profile.nameDefault")
			: t("setup.profile.nameRequired");
	const bioOver = profile.bio.trim().length - BIO_MAX;
	return (
		<>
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
					{...errorProps(form, "name")}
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
				error={errors.includes("bio") ? t("setup.profile.bioTooLong", { count: bioOver }) : undefined}
			>
				<textarea
					id="bio"
					rows={3}
					value={profile.bio}
					onChange={(e) => set("bio", e.target.value)}
					{...errorProps(form, "bio")}
					className={`${INPUT} min-h-24 resize-y`}
				/>
			</Field>
		</>
	);
}

export function PriceLocale({ form }: { form: ProfileForm }) {
	const { t } = useTranslation();
	const { profile, set, errors } = form;
	const bad = errors.includes("price");
	return (
		<>
			<Field id="price" label={t("setup.profile.price")} hint={t("setup.profile.priceHint")} error={bad ? t("setup.profile.priceRange") : undefined}>
				<div
					className="flex overflow-hidden rounded-md border border-strong bg-surface focus-within:border-focus focus-within:shadow-focus data-[invalid=true]:border-danger"
					data-invalid={bad}
				>
					<span className="flex items-center bg-surface-sunken px-3 font-semibold text-muted">Rp</span>
					<input
						id="price"
						inputMode="numeric"
						value={form.priceText}
						onChange={(e) => form.typePrice(e.target.value)}
						{...errorProps(form, "price", "price-hint")}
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
							<input type="radio" name="locale" checked={profile.locale === l} onChange={() => set("locale", l)} className="size-5 accent-accent" />
							<span className="font-semibold">{l === "id" ? "Bahasa Indonesia" : "English"}</span>
						</label>
					))}
				</div>
				<p className="text-sm text-muted">{t("setup.profile.localeHint")}</p>
			</fieldset>
		</>
	);
}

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

/** Swatches, colour picker, hex box, live preview, contrast ratios and warnings. */
export function AccentFields({ form }: { form: ProfileForm }) {
	const { t } = useTranslation();
	const { profile, hex, pickAccent } = form;
	const accent = kkAccent(profile.accent)!;
	const hexInvalid = !HEX.test(hex);
	const shifted = accent.warnings.some((w) => w.startsWith("ink_shifted"));
	const faint = accent.warnings.some((w) => w.startsWith("low_presence"));
	return (
		<>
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
		</>
	);
}
