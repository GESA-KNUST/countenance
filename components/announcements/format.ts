import {
  announcementHref,
  endsOn,
  isLive,
  photosOf,
  type AnnouncementItem,
} from "@/lib/data/announcement";
import { resolveVideo, uploadedVideo, type VideoEmbed } from "@/lib/video-embed";

const DAY = 24 * 60 * 60 * 1000;

const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
const weekdayDayMonth = new Intl.DateTimeFormat("en-GB", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const fullDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

function parse(value: string | null | undefined) {
  const stamp = value ? Date.parse(value) : NaN;
  return Number.isNaN(stamp) ? null : new Date(stamp);
}

export function shortDate(value: string | null | undefined) {
  const date = parse(value);
  return date ? dayMonth.format(date) : "";
}

export function longDate(value: string | null | undefined) {
  const date = parse(value);
  return date ? fullDate.format(date) : "";
}

export function dateTile(value: string | null | undefined) {
  const date = parse(value);
  if (!date) return null;
  return {
    day: String(date.getUTCDate()),
    month: dayMonth.formatToParts(date).find((part) => part.type === "month")?.value ?? "",
  };
}

export function deadlineText(item: AnnouncementItem, now = Date.now()) {
  const due = parse(endsOn(item));
  if (!due) return "Ongoing";
  if (!isLive(item, now)) return `Ended ${dayMonth.format(due)}`;

  const today = Math.floor(now / DAY);
  const days = Math.floor(due.getTime() / DAY) - today;
  if (days <= 0) return "Last day today";
  if (days === 1) return "Ends tomorrow";
  if (days <= 7) return `${days} days left`;
  return `Until ${weekdayDayMonth.format(due)}`;
}

export function isUrgent(item: AnnouncementItem, now = Date.now()) {
  if (item.category === "Urgent") return true;
  const due = parse(endsOn(item));
  if (!due || !isLive(item, now)) return false;
  return Math.floor(due.getTime() / DAY) - Math.floor(now / DAY) <= 2;
}

export function actionLabel(link: string | null | undefined) {
  if (!link) return null;
  let host = "";
  let path = "";
  try {
    const url = new URL(link);
    host = url.hostname.replace(/^www\./, "");
    path = url.pathname;
  } catch {
    return "Open link";
  }

  if (host === "chat.whatsapp.com") return "Join the WhatsApp group";
  if (host === "wa.me" || host === "api.whatsapp.com") return "Message on WhatsApp";
  if (host === "whatsapp.com" && path.startsWith("/channel")) return "Follow the WhatsApp channel";
  if (host === "forms.gle" || (host === "docs.google.com" && path.startsWith("/forms"))) return "Fill the form";
  if (host === "t.me") return "Join on Telegram";
  if (host.endsWith("paystack.shop") || host.endsWith("paystack.com")) return "Visit the shop";
  if (host === "meet.google.com" || host.endsWith("zoom.us")) return "Join the meeting";
  return "Open link";
}

export function videoOf(item: AnnouncementItem): VideoEmbed | null {
  if (item.video?.url) return uploadedVideo(item.video.url, item.video.width, item.video.height);
  return resolveVideo(item.videoUrl);
}

export interface CardMedia {
  image: string | null;
  alt: string;
  video: VideoEmbed | null;
  count: number;
}

export function cardMedia(item: AnnouncementItem): CardMedia {
  const photos = photosOf(item);
  const video = videoOf(item);
  const picture = item.coverImage?.url ?? photos[0]?.url ?? null;
  const alt = item.coverImage?.description || item.coverImage?.title || item.title;

  return {
    image: picture ?? video?.thumbnail ?? item.linkPreview?.image ?? null,
    alt: picture ? alt : item.linkPreview?.title || alt,
    video,
    count: photos.length + (item.coverImage?.url && !photos.some((photo) => photo.url === item.coverImage?.url) ? 1 : 0),
  };
}

export { announcementHref };
