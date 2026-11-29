export interface LinkPreview {
  url: string;
  image: string | null;
  width: number | null;
  height: number | null;
  title: string | null;
  siteName: string | null;
}

const MAX_BYTES = 512 * 1024;
const PRIVATE_HOST = /^(localhost|.*\.local|.*\.internal)$/i;
const IP_LITERAL = /^(\d{1,3}(\.\d{1,3}){3}|[0-9a-f:]*:[0-9a-f:.]*)$/i;

function isPublicHttps(raw: string) {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    const host = url.hostname.replace(/^\[|\]$/g, "");
    if (PRIVATE_HOST.test(host) || IP_LITERAL.test(host)) return null;
    return url;
  } catch {
    return null;
  }
}

function decode(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
    .trim();
}

function metaTags(html: string) {
  const tags = new Map<string, string>();
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const key = tag.match(/\b(?:property|name|itemprop)\s*=\s*["']([^"']+)["']/i)?.[1]?.toLowerCase();
    const content = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i);
    const value = content?.[1] ?? content?.[2];
    if (key && value && !tags.has(key)) tags.set(key, decode(value));
  }
  return tags;
}

async function readHead(res: Response) {
  const reader = res.body?.getReader();
  if (!reader) return "";
  const decoder = new TextDecoder();
  let html = "";
  let size = 0;
  while (size < MAX_BYTES) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    html += decoder.decode(value, { stream: true });
    if (/<\/head>/i.test(html)) break;
  }
  reader.cancel().catch(() => undefined);
  return html;
}

function number(value: string | undefined) {
  const parsed = value ? Number.parseInt(value, 10) : NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export async function getLinkPreview(raw: string | null | undefined, revalidate = 86400): Promise<LinkPreview | null> {
  const url = raw ? isPublicHttps(raw) : null;
  if (!url) return null;

  try {
    const res = await fetch(url, {
      redirect: "follow",
      signal: AbortSignal.timeout(5000),
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; GESA-KNUST link preview; +https://gesaknust.com)",
        Accept: "text/html,application/xhtml+xml",
      },
      next: { revalidate },
    });
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("html")) return null;

    const tags = metaTags(await readHead(res));
    const imageRaw = tags.get("og:image:secure_url") ?? tags.get("og:image") ?? tags.get("twitter:image") ?? tags.get("twitter:image:src") ?? tags.get("image");
    let image: string | null = null;
    if (imageRaw) {
      try {
        const resolved = new URL(imageRaw, res.url || url);
        if (resolved.protocol === "http:") resolved.protocol = "https:";
        image = resolved.protocol === "https:" ? resolved.toString() : null;
      } catch {
        image = null;
      }
    }

    const title = tags.get("og:title") ?? tags.get("twitter:title") ?? null;
    const siteName = tags.get("og:site_name") ?? null;
    if (!image && !title) return null;

    return {
      url: url.toString(),
      image,
      width: image ? number(tags.get("og:image:width")) : null,
      height: image ? number(tags.get("og:image:height")) : null,
      title,
      siteName,
    };
  } catch {
    return null;
  }
}
