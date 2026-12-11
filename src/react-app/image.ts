// Shrinks an image in the browser before upload. Re-encoding through a canvas also drops EXIF (location) data.
export type ImageKind = "avatar" | "cover";

export const INPUT_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_INPUT_BYTES = 5 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 1024 * 1024; // the Worker's limit
const BOX: Record<ImageKind, [number, number]> = { avatar: [400, 400], cover: [1600, 600] };

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
	new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

/**
 * Crops the centre to the box's shape (what the page shows anyway: the cover is a wide band, the avatar a circle),
 * shrinks it to the box without enlarging, and encodes WebP, or JPEG where the browser can't encode WebP.
 */
export async function shrinkImage(file: File, kind: ImageKind): Promise<Blob> {
	const bitmap = await createImageBitmap(file);
	const [w, h] = BOX[kind];
	const k = Math.min(bitmap.width / w, bitmap.height / h); // source pixels per box pixel
	const canvas = document.createElement("canvas");
	canvas.width = Math.round(w * Math.min(1, k));
	canvas.height = Math.round(h * Math.min(1, k));
	const [sw, sh] = [w * k, h * k];
	canvas.getContext("2d")!.drawImage(bitmap, (bitmap.width - sw) / 2, (bitmap.height - sh) / 2, sw, sh, 0, 0, canvas.width, canvas.height);
	bitmap.close();

	let type = "image/webp";
	for (const quality of [0.85, 0.7, 0.5]) {
		let blob = await toBlob(canvas, type, quality);
		if (blob && blob.type !== type) {
			type = "image/jpeg"; // the browser fell back to PNG, which can be too big
			blob = await toBlob(canvas, type, quality);
		}
		if (blob && blob.size <= MAX_UPLOAD_BYTES) return blob;
	}
	throw new Error("image still over 1 MB");
}
