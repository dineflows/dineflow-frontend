export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

/** Friendly client-side check. The backend repeats it by inspecting the bytes. */
export function validateImage(file: { type: string; size: number }): string | null {
  if (!IMAGE_TYPES.includes(file.type)) return "Use a JPEG, PNG or WebP image";
  if (file.size > MAX_IMAGE_BYTES) return "The image must be 5 MB or smaller";
  return null;
}