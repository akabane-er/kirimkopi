// Form state for the creator profile, shared by setup step 3 and /admin/page.
import { useState } from "react";
import { checkProfile, type Profile, type ProfileField } from "../shared/profile";

export const HEX = /^#[0-9a-f]{6}$/i;
const priceText = (price: number) => price.toLocaleString("id-ID");

export function useProfileForm(initial: Profile) {
	const [profile, setProfile] = useState(initial);
	const [hex, setHex] = useState(initial.accent); // the text box, which may be half-typed
	const [price, setPriceText] = useState(priceText(initial.price));
	const [errors, setErrors] = useState<ProfileField[]>([]);

	const set = <K extends keyof Profile>(key: K, value: Profile[K]) => {
		setProfile((p) => ({ ...p, [key]: value }));
		// An edited field drops its error until the next submit; `links` covers every `links.N`.
		setErrors((e) => e.filter((f) => f !== key && !f.startsWith(`${key}.`)));
	};
	return {
		profile,
		hex,
		priceText: price,
		errors,
		setErrors,
		set,
		pickAccent(value: string) {
			setHex(value);
			setErrors((e) => e.filter((f) => f !== "accent"));
			if (HEX.test(value)) set("accent", value.toLowerCase());
		},
		typePrice(value: string) {
			const digits = value.replace(/\D/g, "").slice(0, 9);
			setPriceText(digits ? priceText(Number(digits)) : "");
			set("price", digits ? Number(digits) : NaN);
		},
		reset(p: Profile) {
			setProfile(p);
			setHex(p.accent);
			setPriceText(priceText(p.price));
			setErrors([]);
		},
		/** Marks what's wrong; true when the profile can be saved. */
		validate() {
			const { fields } = checkProfile({ ...profile });
			if (!HEX.test(hex) && !fields.includes("accent")) fields.push("accent");
			setErrors(fields);
			return fields.length === 0;
		},
	};
}

export type ProfileForm = ReturnType<typeof useProfileForm>;
