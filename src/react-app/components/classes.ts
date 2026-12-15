// Shared class strings and fetch headers. Kept out of ui.tsx so React Fast Refresh keeps working.
export const JSON_HEADERS = { "content-type": "application/json" };

export const BTN_PRIMARY =
	"inline-flex min-h-control-lg items-center justify-center gap-2 rounded-full bg-accent px-6 text-base font-semibold text-on-accent shadow-sm transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50 aria-busy:cursor-progress aria-busy:opacity-100";
export const INPUT =
	"block min-h-tap w-full rounded-md border border-strong bg-surface px-3 py-2 text-base transition hover:border-muted focus:border-focus focus:shadow-focus aria-invalid:border-danger";
export const BTN_SECONDARY =
	"inline-flex min-h-tap items-center justify-center gap-2 rounded-full border border-strong bg-surface px-5 text-sm font-semibold transition hover:bg-surface-sunken disabled:cursor-not-allowed disabled:opacity-50 aria-busy:cursor-progress aria-busy:opacity-100";
export const BTN_GHOST =
	"inline-flex min-h-tap items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold transition hover:bg-surface-sunken";
export const BTN_SECONDARY_SM =
	"inline-flex min-h-control-sm items-center justify-center gap-1.5 rounded-full border border-strong bg-surface px-3 text-sm font-semibold transition hover:bg-surface-sunken disabled:cursor-not-allowed disabled:opacity-50";
export const BTN_GHOST_SM =
	"inline-flex min-h-control-sm items-center justify-center gap-1.5 rounded-full px-3 text-sm font-semibold transition hover:bg-surface-sunken disabled:opacity-50";
export const CARD = "rounded-xl border border-border bg-surface p-6 shadow-sm sm:p-8";
export const SKELETON =
	"block animate-shimmer bg-[linear-gradient(90deg,var(--kk-color-skeleton)_0%,var(--kk-color-skeleton-shine)_40%,var(--kk-color-skeleton)_80%)] bg-size-[300%_100%]";
