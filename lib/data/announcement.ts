import { gql } from "graphql-request";
import { CONTENTFUL_REVALIDATE_SECONDS, requestTolerant } from "../contentful-client";
import { LogError } from "../logger";
import { isShortVideoLink } from "../video-embed";
import { getLinkPreview, type LinkPreview } from "../link-preview";
import type { EmbeddedAsset } from "../richTextOptions";

export interface AnnouncementImage {
  url: string;
  title?: string | null;
  description?: string | null;
  width?: number | null;
  height?: number | null;
}

export interface AnnouncementVideoAsset {
  url: string;
  contentType?: string | null;
  title?: string | null;
  width?: number | null;
  height?: number | null;
}

export interface AnnouncementItem {
  sys: { id: string; firstPublishedAt?: string | null; publishedAt?: string | null };
  title: string;
  description: string;
  dueDate?: string | null;
  ongoing?: boolean | null;
  actionLink?: string | null;
  slug?: string | null;
  category?: string | null;
  videoUrl?: string | null;
  coverImage?: AnnouncementImage | null;
  photosCollection?: { items: (AnnouncementImage | null)[] } | null;
  video?: AnnouncementVideoAsset | null;
  linkPreview?: LinkPreview | null;
  body?: {
    json: unknown;
    links?: { assets?: { block?: EmbeddedAsset[] } };
  } | null;
}

const GET_ANNOUNCEMENT_LIST = gql`
  query AnnouncementList {
    announcementsCollection(order: [order_ASC], limit: 60) {
      items {
        sys { id firstPublishedAt publishedAt }
        title
        description
        dueDate
        ongoing
        actionLink
        slug
        category
        videoUrl
        coverImage { url title description width height }
        photosCollection(limit: 12) { items { url title description width height } }
        video { url contentType title width height }
      }
    }
  }
`;

const GET_ANNOUNCEMENT_BODY = gql`
  query AnnouncementBody($id: String!) {
    announcements(id: $id) {
      body {
        json
        links {
          assets {
            block { sys { id } url title description width height }
          }
        }
      }
    }
  }
`;

export function announcementSlug(item: Pick<AnnouncementItem, "slug" | "sys">) {
  return item.slug || item.sys.id;
}

export function announcementHref(item: Pick<AnnouncementItem, "slug" | "sys">) {
  return `/announcements/${encodeURIComponent(announcementSlug(item))}`;
}

function endOfDay(date: string) {
  const stamp = Date.parse(`${date.slice(0, 10)}T23:59:59Z`);
  return Number.isNaN(stamp) ? null : stamp;
}

export function endsOn(item: Pick<AnnouncementItem, "dueDate" | "ongoing">) {
  return item.ongoing ? null : item.dueDate || null;
}

export function isLive(item: Pick<AnnouncementItem, "dueDate" | "ongoing">, now = Date.now()) {
  const due = endsOn(item);
  const end = due ? endOfDay(due) : null;
  return end === null || end >= now;
}

export function photosOf(item: AnnouncementItem): AnnouncementImage[] {
  return (item.photosCollection?.items ?? []).filter((photo): photo is AnnouncementImage => Boolean(photo?.url));
}

async function expandShortLink(link: string) {
  try {
    const res = await fetch(link, {
      method: "GET",
      redirect: "follow",
      signal: AbortSignal.timeout(4000),
      headers: { "User-Agent": "Mozilla/5.0 (compatible; GESA-KNUST)" },
      next: { revalidate: CONTENTFUL_REVALIDATE_SECONDS },
    });
    return res.url || link;
  } catch {
    return link;
  }
}

async function withExpandedLinks(items: AnnouncementItem[]) {
  return Promise.all(
    items.map(async (item) => {
      const [videoUrl, linkPreview] = await Promise.all([
        item.videoUrl && isShortVideoLink(item.videoUrl) ? expandShortLink(item.videoUrl) : item.videoUrl,
        item.actionLink ? getLinkPreview(item.actionLink) : null,
      ]);
      return { ...item, videoUrl, linkPreview };
    })
  );
}

export async function getAnnouncementList(): Promise<AnnouncementItem[]> {
  try {
    const data = await requestTolerant<{
      announcementsCollection: { items: (AnnouncementItem | null)[] } | null;
    }>(GET_ANNOUNCEMENT_LIST);
    const items = (data.announcementsCollection?.items ?? []).filter(
      (item): item is AnnouncementItem => Boolean(item?.title)
    );
    return await withExpandedLinks(items);
  } catch (error) {
    LogError("[getAnnouncementList]", error);
    return [];
  }
}

export async function getLiveAnnouncements(): Promise<AnnouncementItem[]> {
  const items = await getAnnouncementList();
  return items.filter((item) => isLive(item));
}

export async function getAnnouncementBySlug(slug: string) {
  const items = await getAnnouncementList();
  const item = items.find((candidate) => announcementSlug(candidate) === slug);
  if (!item) return null;

  try {
    const data = await requestTolerant<{
      announcements: { body: AnnouncementItem["body"] } | null;
    }>(GET_ANNOUNCEMENT_BODY, { id: item.sys.id });
    return { ...item, body: data.announcements?.body ?? null };
  } catch (error) {
    LogError("[getAnnouncementBySlug]", slug, error);
    return item;
  }
}
