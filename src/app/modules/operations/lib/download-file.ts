import {
  API_URL,
  authFetch,
  refreshAccessToken,
  toApiError,
} from "@/lib/api-client";
import { getAuthHeaders } from "@/lib/auth-token";

/**
 * Binary downloads (invoice PDF, document ZIP, customs documents) that work
 * on the web and inside the Capacitor native shell.
 *
 * - Web: the shared `authFetch` (auth header, cookies, token refresh + one
 *   retry), body -> Blob -> object URL download. Filename from
 *   Content-Disposition (exposed by the backend CORS config).
 * - Native: CapacitorHttp.get with responseType "blob" (returns base64 and
 *   avoids the byte corruption of the patched fetch). On 401 it uses the shared
 *   `refreshAccessToken()` once and retries. The file is written to the cache
 *   directory and opened with the native viewer; if no app can open it (common
 *   for .zip), the share sheet lets the user save it.
 * - Presigned S3 URLs (`auth: false`) are fetched without our Authorization
 *   header (S3 rejects requests that carry one).
 */

export type DownloadOptions = {
  /** API path (e.g. "/finance/shipper/invoices/1/pdf") or an absolute URL. */
  url: string;
  /** File name used when the server does not send Content-Disposition. */
  fallbackFileName: string;
  /** Send the Authorization header. Must be false for presigned S3 URLs. */
  auth?: boolean;
  /** MIME type hint for the native file opener. */
  mimeType?: string;
};

const MIME_BY_EXT: Record<string, string> = {
  pdf: "application/pdf",
  zip: "application/zip",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
};

export class DownloadError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = "DownloadError";
    this.status = status;
  }
}

function resolveUrl(url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return `${API_URL}${url.startsWith("/") ? url : `/${url}`}`;
}

function fileNameFromDisposition(
  header: string | null | undefined,
): string | null {
  if (!header) return null;
  const star = /filename\*\s*=\s*(?:UTF-8'')?([^;]+)/i.exec(header);
  if (star?.[1]) {
    try {
      return decodeURIComponent(star[1].trim().replace(/^"|"$/g, ""));
    } catch {
      /* fall through */
    }
  }
  const plain = /filename\s*=\s*("?)([^";]+)\1/i.exec(header);
  return plain?.[2]?.trim() || null;
}

function sanitizeFileName(name: string): string {
  return name.replace(/[\\/:*?"<>|]+/g, "_").trim() || "download";
}

function mimeFor(fileName: string, hint?: string): string {
  if (hint) return hint;
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  return MIME_BY_EXT[ext] ?? "application/octet-stream";
}

async function isNativePlatform(): Promise<boolean> {
  try {
    const { Capacitor } = await import("@capacitor/core");
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

function headerValue(
  headers: Record<string, string> | undefined,
  name: string,
): string | undefined {
  if (!headers) return undefined;
  const key = Object.keys(headers).find(
    (k) => k.toLowerCase() === name.toLowerCase(),
  );
  return key ? headers[key] : undefined;
}

async function downloadNative(opts: DownloadOptions): Promise<void> {
  const { CapacitorHttp } = await import("@capacitor/core");
  const get = () =>
    CapacitorHttp.get({
      url: resolveUrl(opts.url),
      headers: opts.auth === false ? {} : getAuthHeaders({ Accept: "*/*" }),
      responseType: "blob",
    });
  let resp = await get();
  if (resp.status === 401 && opts.auth !== false && (await refreshAccessToken())) {
    resp = await get();
  }
  if (resp.status < 200 || resp.status >= 300 || !resp.data) {
    throw new DownloadError("Download failed", resp.status);
  }

  let base64 = typeof resp.data === "string" ? resp.data : String(resp.data);
  if (base64.startsWith("data:")) {
    const idx = base64.indexOf(",");
    if (idx !== -1) base64 = base64.slice(idx + 1);
  }
  base64 = base64.replace(/\s/g, "");

  const fileName = sanitizeFileName(
    fileNameFromDisposition(headerValue(resp.headers, "content-disposition")) ??
      opts.fallbackFileName,
  );

  const { Filesystem, Directory } = await import("@capacitor/filesystem");
  const saved = await Filesystem.writeFile({
    path: fileName,
    data: base64,
    directory: Directory.Cache,
  });

  try {
    const { FileOpener } = await import("@capacitor-community/file-opener");
    await FileOpener.open({
      filePath: saved.uri,
      contentType: mimeFor(fileName, opts.mimeType),
    });
  } catch {
    // No app registered for this type (e.g. ZIP) -> let the user save/share it
    const { Share } = await import("@capacitor/share");
    await Share.share({ title: fileName, files: [saved.uri] });
  }
}

async function downloadWeb(opts: DownloadOptions): Promise<void> {
  const response =
    opts.auth === false
      ? await fetch(resolveUrl(opts.url), { method: "GET", credentials: "omit" })
      : await authFetch(opts.url, { method: "GET", headers: { Accept: "*/*" } });
  if (!response.ok) {
    if (opts.auth === false) throw new DownloadError("Download failed", response.status);
    throw await toApiError(response);
  }

  const blob = await response.blob();
  const fileName = sanitizeFileName(
    fileNameFromDisposition(response.headers.get("content-disposition")) ??
      opts.fallbackFileName,
  );
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = fileName;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  // Give the browser time to start the download before revoking
  setTimeout(() => URL.revokeObjectURL(objectUrl), 30_000);
}

export async function downloadFile(opts: DownloadOptions): Promise<void> {
  if (typeof window === "undefined") return;
  if (await isNativePlatform()) {
    await downloadNative(opts);
  } else {
    await downloadWeb(opts);
  }
}
