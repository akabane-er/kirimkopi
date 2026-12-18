// Small primitives rebuilt from docs/design/base.css with utilities.
import { useState, type ComponentProps, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "./Icon";
import { INPUT } from "./classes";

const TONES = {
	success: "border-success/25 bg-success-soft text-success",
	danger: "border-danger/25 bg-danger-soft text-danger",
	warning: "border-warning/25 bg-warning-soft text-warning",
	info: "border-info/25 bg-info-soft text-info",
};

export function Alert({
	tone,
	icon,
	title,
	children,
	action,
}: {
	tone: keyof typeof TONES;
	icon: string;
	title?: string;
	children?: ReactNode;
	action?: ReactNode;
}) {
	return (
		<div
			role={tone === "danger" || tone === "warning" ? "alert" : "status"}
			className={`flex items-start gap-3 rounded-lg border px-4 py-3 text-sm ${TONES[tone]}`}
		>
			<Icon name={icon} className="mt-px size-5 flex-none" />
			<div className="grid gap-0.5">
				{title && <p className="font-bold">{title}</p>}
				{children && <p>{children}</p>}
				{action && <div className="mt-2">{action}</div>}
			</div>
		</div>
	);
}

export function Logo() {
	return (
		<span className="inline-flex items-center gap-2 font-display text-lg leading-none font-bold tracking-tight">
			<Icon name="logo" className="size-7" />
			<span>
				Kirim<span className="text-accent-ink">Kopi</span>
			</span>
		</span>
	);
}

export const Spinner = () => (
	<span aria-hidden="true" className="inline-block size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
);

/** Label, control, then the error if there is one, else the hint. Point the control's aria-describedby at `${id}-err` / `${id}-hint`. */
export function Field({
	id,
	label,
	hint,
	error,
	children,
}: {
	id: string;
	label: ReactNode;
	hint?: ReactNode;
	error?: ReactNode;
	children: ReactNode;
}) {
	return (
		<div className="grid content-start gap-1.5">
			<label htmlFor={id} className="text-sm font-semibold">
				{label}
			</label>
			{children}
			{error ? (
				<p id={`${id}-err`} className="flex items-start gap-1.5 text-sm font-medium text-danger">
					<Icon name="alert" className="mt-0.5 size-4 flex-none" />
					<span>{error}</span>
				</p>
			) : (
				hint && (
					<p id={`${id}-hint`} className="text-sm text-muted">
						{hint}
					</p>
				)
			)}
		</div>
	);
}

/** Password-type input with a show/hide button. */
export function RevealInput({
	showLabel,
	hideLabel,
	className = "",
	...props
}: ComponentProps<"input"> & { showLabel: string; hideLabel: string }) {
	const [reveal, setReveal] = useState(false);
	return (
		<div className="relative">
			<input {...props} type={reveal ? "text" : "password"} className={`${INPUT} pr-13 ${className}`} />
			<button
				type="button"
				onClick={() => setReveal(!reveal)}
				aria-pressed={reveal}
				aria-label={reveal ? hideLabel : showLabel}
				className="absolute top-0 right-0 inline-grid size-tap place-items-center rounded-full hover:bg-surface-sunken"
			>
				<Icon name={reveal ? "eye-off" : "eye"} />
			</button>
		</div>
	);
}

/** A read-only value with a copy button, e.g. the webhook URL. `labelId` names the visible label. */
export function CopyField({ labelId, value }: { labelId: string; value: string }) {
	const { t } = useTranslation();
	const [copied, setCopied] = useState(false);
	async function copy() {
		try {
			await navigator.clipboard.writeText(value);
			setCopied(true);
			setTimeout(() => setCopied(false), 2000);
		} catch {
			// No clipboard access: the value stays on screen to select by hand.
		}
	}
	return (
		<div
			aria-labelledby={labelId}
			className={`flex min-w-0 overflow-hidden rounded-md border bg-surface-sunken ${copied ? "border-success" : "border-strong"}`}
		>
			<code className="min-w-0 flex-1 self-center overflow-x-auto px-3 py-2 font-mono text-sm whitespace-nowrap">{value}</code>
			<button
				type="button"
				onClick={copy}
				className="inline-flex min-h-tap flex-none items-center gap-1.5 border-l border-strong px-3 text-sm font-semibold hover:bg-surface"
			>
				<Icon name={copied ? "check" : "copy"} className="size-4" />
				<span aria-live="polite">{t(copied ? "common.copied" : "common.copy")}</span>
			</button>
		</div>
	);
}

/** The creator's photo, or their initials on the accent colour. Size and shadow come from `className`. */
export function Avatar({ name, src, className }: { name: string; src: string | null; className: string }) {
	const { t } = useTranslation();
	const alt = t("public.avatarAlt", { name });
	const initials = (name.match(/[\p{L}\p{N}]+/gu) ?? [])
		.slice(0, 2)
		.map((w) => w[0])
		.join("")
		.toUpperCase();
	return (
		<span
			role={src ? undefined : "img"}
			aria-label={src ? undefined : alt}
			className={`grid flex-none place-items-center overflow-hidden rounded-full bg-accent font-display font-heading text-on-accent ${className}`}
		>
			{src ? <img src={src} alt={alt} className="size-full object-cover" /> : initials}
		</span>
	);
}

export type TipState = "pending" | "paid" | "failed" | "expired" | "refunded";
const BADGE: Record<TipState, string> = {
	pending: "bg-warning-soft text-warning",
	paid: "bg-success-soft text-success",
	failed: "bg-danger-soft text-danger",
	expired: "text-muted shadow-[inset_0_0_0_1px_var(--kk-color-border-strong)]",
	refunded: "text-muted shadow-[inset_0_0_0_1px_var(--kk-color-border-strong)]",
};

export function StatusBadge({ status }: { status: TipState }) {
	const { t } = useTranslation();
	return (
		<span
			className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap ${BADGE[status]} ${status === "expired" || status === "refunded" ? "" : "before:size-1.5 before:rounded-full before:bg-current"}`}
		>
			{t(`status.badge.${status}`)}
		</span>
	);
}
