import path from "node:path";

export const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
export const UPLOAD_URL_PREFIX = "/uploads/";

const MIME_BY_EXTENSION: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".pdf": "application/pdf",
};

export function uploadMimeType(filename: string): string | null {
  return MIME_BY_EXTENSION[path.extname(filename).toLowerCase()] ?? null;
}

export function uploadUrl(filename: string): string {
  return `${UPLOAD_URL_PREFIX}${filename}`;
}
