export const MAX_VIDEO_BYTES = 300 * 1024 * 1024;
export const VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm", "video/x-m4v"];

export function isVideoStagingConfigured() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

export function isStagedVideoUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.hostname.endsWith(".public.blob.vercel-storage.com") && url.pathname.startsWith("/video-staging/");
  } catch {
    return false;
  }
}
