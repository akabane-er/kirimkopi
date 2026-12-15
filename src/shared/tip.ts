// Tip form rules shared by the creator page and POST /api/tips. Fixed, not settings (design-notes.md → TipBox).
export const COFFEE_OPTIONS = [1, 3, 5] as const;
/** Whole rupiah. The upper bound is the QRIS limit. */
export const TIP_MIN = 5_000;
export const TIP_MAX = 10_000_000;
export const SUPPORTER_NAME_MAX = 30;
export const MESSAGE_MAX = 200;

/**
 * The amount the server charges. A tier is always `coffees × price`; a custom amount is a whole number in range.
 * Returns null for anything else, including a tier sent with a different `amount`.
 */
export function tipAmount(input: { coffees?: unknown; amount?: unknown }, price: number): { amount: number; coffees: number | null } | null {
	if (!Number.isInteger(price) || price <= 0) return null;
	if (input.coffees !== undefined) {
		if (!COFFEE_OPTIONS.includes(input.coffees as (typeof COFFEE_OPTIONS)[number])) return null;
		const amount = (input.coffees as number) * price;
		if (input.amount !== undefined && input.amount !== amount) return null;
		return { amount, coffees: input.coffees as number };
	}
	const { amount } = input;
	if (typeof amount !== "number" || !Number.isInteger(amount) || amount < TIP_MIN || amount > TIP_MAX) return null;
	return { amount, coffees: null };
}
