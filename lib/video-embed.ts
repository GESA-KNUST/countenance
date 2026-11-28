export type VideoProvider =
  | "youtube"
  | "vimeo"
  | "tiktok"
  | "instagram"
  | "facebook"
  | "x"
  | "drive"
  | "loom"
  | "dailymotion"
  | "streamable"
  | "file"
  | "link";

export interface VideoEmbed {
  provider: VideoProvider;
  label: string;
  source: string;
  embedUrl: string | null;
  fileUrl: string | null;
  aspect: number;
  thumbnail: string | null;
}

const LABELS: Record<VideoProvider, string> = {
  youtube: "YouTube",
  vimeo: "Vimeo",
  tiktok: "TikTok",
  instagram: "Instagram",
  facebook: "Facebook",
  x: "X",
  drive: "Google Drive",
  loom: "Loom",
  dailymotion: "Dailymotion",
  streamable: "Streamable",
  file: "Video",
  link: "Video",
};

const WIDE = 16 / 9;
const TALL = 9 / 16;

const SHORT_LINK_HOSTS = new Set([
  "vm.tiktok.com",
  "vt.tiktok.com",
  "fb.watch",
  "t.co",
]);

function parse(raw: string) {
  const value = raw.trim();
  if (!value) return null;
  try {
    const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url;
  } catch {
    return null;
  }
}

function hostOf(url: URL) {
  return url.hostname.toLowerCase().replace(/^(www\.|m\.|mobile\.|web\.)/, "");
}

function build(
  provider: VideoProvider,
  source: string,
  parts: Partial<Omit<VideoEmbed, "provider" | "label" | "source">>
): VideoEmbed {
  return {
    provider,
    label: LABELS[provider],
    source,
    embedUrl: parts.embedUrl ?? null,
    fileUrl: parts.fileUrl ?? null,
    aspect: parts.aspect ?? WIDE,
    thumbnail: parts.thumbnail ?? null,
  };
}

function youtubeId(url: URL, host: string) {
  if (host === "youtu.be") return url.pathname.split("/")[1] || null;
  if (!host.endsWith("youtube.com") && host !== "youtube-nocookie.com") return null;
  const watch = url.searchParams.get("v");
  if (watch) return watch;
  const match = url.pathname.match(/^\/(?:shorts|live|embed|v)\/([A-Za-z0-9_-]{6,})/);
  return match?.[1] ?? null;
}

function seconds(value: string | null) {
  if (!value) return 0;
  if (/^\d+s?$/.test(value)) return Number.parseInt(value, 10);
  const match = value.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  if (!match) return 0;
  return Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0);
}

export function isShortVideoLink(raw: string | null | undefined) {
  const url = raw ? parse(raw) : null;
  return url ? SHORT_LINK_HOSTS.has(hostOf(url)) : false;
}

export function resolveVideo(raw: string | null | undefined): VideoEmbed | null {
  const url = raw ? parse(raw) : null;
  if (!url) return null;

  const source = url.toString();
  const host = hostOf(url);
  const path = url.pathname;

  const ytId = youtubeId(url, host);
  if (ytId && /^[A-Za-z0-9_-]{6,}$/.test(ytId)) {
    const start = seconds(url.searchParams.get("t") ?? url.searchParams.get("start"));
    const params = new URLSearchParams({ rel: "0", modestbranding: "1", playsinline: "1" });
    if (start > 0) params.set("start", String(start));
    return build("youtube", source, {
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?${params.toString()}`,
      aspect: path.startsWith("/shorts/") ? TALL : WIDE,
      thumbnail: `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg`,
    });
  }

  if (host === "vimeo.com" || host === "player.vimeo.com") {
    const match = path.match(/(?:\/video)?\/(\d+)(?:\/([a-f0-9]+))?/);
    if (match) {
      const hash = match[2] ?? url.searchParams.get("h");
      const params = new URLSearchParams({ dnt: "1" });
      if (hash) params.set("h", hash);
      return build("vimeo", source, {
        embedUrl: `https://player.vimeo.com/video/${match[1]}?${params.toString()}`,
      });
    }
  }

  if (host.endsWith("tiktok.com")) {
    const match = path.match(/\/video\/(\d+)/) ?? path.match(/\/player\/v1\/(\d+)/);
    if (match) {
      return build("tiktok", source, {
        embedUrl: `https://www.tiktok.com/player/v1/${match[1]}?rel=0&description=1`,
        aspect: TALL,
      });
    }
  }

  if (host === "instagram.com" || host === "instagr.am") {
    const match = path.match(/^\/(?:[A-Za-z0-9_.]+\/)?(p|reel|reels|tv)\/([A-Za-z0-9_-]+)/);
    if (match) {
      const kind = match[1] === "reels" ? "reel" : match[1];
      return build("instagram", source, {
        embedUrl: `https://www.instagram.com/${kind}/${match[2]}/embed/`,
        aspect: kind === "p" ? 4 / 5 : TALL,
      });
    }
  }

  if (host === "facebook.com" || host === "fb.com") {
    const isVideo =
      /\/videos?\//.test(path) || path.startsWith("/watch") || path.startsWith("/reel/") || path.startsWith("/share/v/") || path.startsWith("/share/r/");
    if (isVideo) {
      const tall = path.startsWith("/reel/") || path.startsWith("/share/r/");
      const params = new URLSearchParams({ href: source, show_text: "false" });
      return build("facebook", source, {
        embedUrl: `https://www.facebook.com/plugins/video.php?${params.toString()}`,
        aspect: tall ? TALL : WIDE,
      });
    }
  }

  if (host === "x.com" || host === "twitter.com") {
    const match = path.match(/\/status(?:es)?\/(\d+)/);
    if (match) {
      return build("x", source, {
        embedUrl: `https://platform.twitter.com/embed/Tweet.html?id=${match[1]}&dnt=true`,
        aspect: 4 / 5,
      });
    }
  }

  if (host === "drive.google.com") {
    const match = path.match(/\/file\/d\/([A-Za-z0-9_-]+)/);
    const id = match?.[1] ?? url.searchParams.get("id");
    if (id) {
      return build("drive", source, { embedUrl: `https://drive.google.com/file/d/${id}/preview` });
    }
  }

  if (host === "loom.com") {
    const match = path.match(/\/(?:share|embed)\/([a-f0-9]+)/);
    if (match) return build("loom", source, { embedUrl: `https://www.loom.com/embed/${match[1]}` });
  }

  if (host === "dailymotion.com" || host === "dai.ly") {
    const match = host === "dai.ly" ? path.match(/^\/([A-Za-z0-9]+)/) : path.match(/\/video\/([A-Za-z0-9]+)/);
    if (match) {
      return build("dailymotion", source, {
        embedUrl: `https://www.dailymotion.com/embed/video/${match[1]}`,
        thumbnail: `https://www.dailymotion.com/thumbnail/video/${match[1]}`,
      });
    }
  }

  if (host === "streamable.com") {
    const match = path.match(/^\/(?:e\/)?([A-Za-z0-9]+)/);
    if (match) return build("streamable", source, { embedUrl: `https://streamable.com/e/${match[1]}` });
  }

  if (/\.(mp4|webm|mov|m4v|ogv)$/i.test(path)) {
    return build("file", source, { fileUrl: source });
  }

  return build("link", source, {});
}

export function uploadedVideo(url: string | null | undefined, width?: number | null, height?: number | null): VideoEmbed | null {
  if (!url) return null;
  const absolute = url.startsWith("//") ? `https:${url}` : url;
  const aspect = width && height ? width / height : WIDE;
  return build("file", absolute, { fileUrl: absolute, aspect });
}
