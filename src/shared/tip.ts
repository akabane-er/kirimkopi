// Tip form rules shared by the creator page and POST /api/tips. Fixed, not settings (design-notes.md → TipBox).
export const COFFEE_OPTIONS = [1, 3, 5] as const;
/** Whole rupiah. The upper bound is the QRIS limit. */
export const TIP_MIN = 5_000;
export const TIP_MAX = 10_000_000;
export const SUPPORTER_NAME_MAX = 30;
export const MESSAGE_MAX = 200;
