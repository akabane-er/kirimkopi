import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "./Icon";
import { Alert, Spinner } from "./ui";
import { BTN_GHOST_SM, BTN_SECONDARY_SM } from "./classes";
import { INPUT_TYPES, MAX_INPUT_BYTES, shrinkImage, type ImageKind } from "../image";

type Urls = Record<ImageKind, string | null>;

/** Avatar and cover upload, from the "Foto profil & sampul" field of setup step 3. Saves as soon as a file is picked. */
export function ImageUploads() {
	const { t } = useTranslation();
	const [urls, setUrls] = useState<Urls | null>(null);
	const [busy, setBusy] = useState<ImageKind | null>(null);
	const [error, setError] = useState<{ name: string; reason: "type" | "failed" } | null>(null);
	const avatarInput = useRef<HTMLInputElement>(null);
	const coverInput = useRef<HTMLInputElement>(null);

	useEffect(() => {
		fetch("/api/page")
			.then((res) => res.json())
			.then((p: Urls) => setUrls({ avatar: p.avatar, cover: p.cover }));
	}, []);

	async function upload(kind: ImageKind, file: File | undefined) {
		if (!file) return;
		setError(null);
		if (!INPUT_TYPES.includes(file.type) || file.size > MAX_INPUT_BYTES) return setError({ name: file.name, reason: "type" });
		setBusy(kind);
		try {
			const blob = await shrinkImage(file, kind);
			const res = await fetch(`/api/admin/uploads/${kind}`, { method: "POST", headers: { "content-type": blob.type }, body: blob });
			if (!res.ok) throw new Error(String(res.status));
			const { url } = await res.json();
			setUrls((u) => u && { ...u, [kind]: url });
		} catch {
			setError({ name: file.name, reason: "failed" });
		} finally {
			setBusy(null);
		}
	}

	async function removeAvatar() {
		setBusy("avatar");
		const res = await fetch("/api/admin/uploads/avatar", { method: "DELETE" }).catch(() => null);
		if (res?.ok) setUrls((u) => u && { ...u, avatar: null });
		setBusy(null);
	}

	const fileInput = (kind: ImageKind, ref: React.RefObject<HTMLInputElement | null>) => (
		<input
			ref={ref}
			type="file"
			accept={INPUT_TYPES.join(",")}
			tabIndex={-1}
			aria-hidden="true"
			className="hidden"
			onChange={(e) => {
				void upload(kind, e.target.files?.[0]);
				e.target.value = ""; // so picking the same file again still fires
			}}
		/>
	);
	const pickButton = (kind: ImageKind, label: string, ref: React.RefObject<HTMLInputElement | null>) => (
		<button type="button" onClick={() => ref.current?.click()} disabled={busy !== null} className={BTN_SECONDARY_SM}>
			{busy === kind ? <Spinner /> : <Icon name="upload" className="size-4" />}
			{label}
		</button>
	);

	if (!urls) return null;
	return (
		<div role="group" aria-labelledby="images-label" className="grid gap-3">
			<span id="images-label" className="text-sm font-semibold">
				{t("images.label")} <span className="font-normal text-muted">{t("images.optional")}</span>
			</span>
			{fileInput("cover", coverInput)}
			{fileInput("avatar", avatarInput)}

			{urls.cover ? (
				<div className="relative h-28 overflow-hidden rounded-lg">
					<img src={urls.cover} alt={t("images.coverAlt")} className="size-full object-cover" />
					<span className="absolute right-2 bottom-2">{pickButton("cover", t("images.changeCover"), coverInput)}</span>
				</div>
			) : (
				<div className="grid h-28 place-items-center gap-2 rounded-lg border-[1.5px] border-dashed border-strong bg-surface-sunken p-3 text-sm text-muted">
					<span className="flex items-center gap-2">
						<Icon name="image" />
						{t("images.noCover")}
					</span>
					{pickButton("cover", t("images.uploadCover"), coverInput)}
				</div>
			)}

			<div className="flex items-center gap-3">
				<span className="grid size-16 flex-none place-items-center overflow-hidden rounded-full bg-surface-sunken text-muted shadow-md ring-4 ring-surface">
					{urls.avatar ? <img src={urls.avatar} alt={t("images.avatarAlt")} className="size-full object-cover" /> : <Icon name="user" className="size-8" />}
				</span>
				<div className="grid gap-1">
					<div className="flex flex-wrap items-center gap-2">
						{pickButton("avatar", t("images.uploadAvatar"), avatarInput)}
						{urls.avatar && (
							<button type="button" onClick={removeAvatar} disabled={busy !== null} className={BTN_GHOST_SM}>
								{t("images.remove")}
							</button>
						)}
					</div>
					<p className="text-sm text-muted">{t("images.hint")}</p>
				</div>
			</div>

			{error && (
				<Alert tone="danger" icon="x-circle" title={t("images.errorTitle", { name: error.name })}>
					{t(error.reason === "type" ? "images.errorType" : "images.errorFailed")}
				</Alert>
			)}
		</div>
	);
}
