import { describe, expect, it } from "vitest";
import { tipAmount, TIP_MAX, TIP_MIN } from "./tip";
import { PRICE_MAX, PRICE_MIN } from "./profile";

describe("tipAmount", () => {
	it("prices the tiers as coffees × price", () => {
		expect(tipAmount({ coffees: 1 }, 5_000)).toEqual({ amount: 5_000, coffees: 1 });
		expect(tipAmount({ coffees: 3 }, 7_500)).toEqual({ amount: 22_500, coffees: 3 });
		expect(tipAmount({ coffees: 5 }, 5_000)).toEqual({ amount: 25_000, coffees: 5 });
	});

	it("accepts only the 1, 3 and 5 tiers", () => {
		for (const coffees of [0, 2, 4, 6, -1, 3.5, "3", null]) expect(tipAmount({ coffees }, 5_000)).toBeNull();
	});

	it("rejects a tier sent with a tampered amount", () => {
		expect(tipAmount({ coffees: 3, amount: 100 }, 5_000)).toBeNull();
		expect(tipAmount({ coffees: 3, amount: 15_000 }, 5_000)).toEqual({ amount: 15_000, coffees: 3 });
	});

	it("keeps a custom amount between the min and max", () => {
		expect(tipAmount({ amount: TIP_MIN }, 5_000)).toEqual({ amount: TIP_MIN, coffees: null });
		expect(tipAmount({ amount: TIP_MAX }, 5_000)).toEqual({ amount: TIP_MAX, coffees: null });
		expect(tipAmount({ amount: TIP_MIN - 1 }, 5_000)).toBeNull();
		expect(tipAmount({ amount: TIP_MAX + 1 }, 5_000)).toBeNull();
	});

	it("rejects non-integer and missing amounts", () => {
		for (const amount of [20_000.5, "20000", NaN, Infinity, null]) expect(tipAmount({ amount }, 5_000)).toBeNull();
		expect(tipAmount({}, 5_000)).toBeNull();
	});

	it("stays within the tip range across the whole price range", () => {
		expect(tipAmount({ coffees: 1 }, PRICE_MIN)!.amount).toBeGreaterThanOrEqual(TIP_MIN);
		expect(tipAmount({ coffees: 5 }, PRICE_MAX)!.amount).toBeLessThanOrEqual(TIP_MAX);
		expect(tipAmount({ coffees: 1 }, 0)).toBeNull();
		expect(tipAmount({ coffees: 1 }, NaN)).toBeNull();
	});
});
