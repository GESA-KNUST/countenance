import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import AnnouncementDetail from '@/components/announcements/AnnouncementDetail';
import { videoOf } from '@/components/announcements/format';
import {
    announcementSlug,
    getAnnouncementBySlug,
    getAnnouncementList,
    isLive,
    photosOf,
} from '@/lib/data/announcement';
import { ogImage } from '@/lib/data/og-image';
import { ORGANIZATION_ID, ORGANIZATION_NAME, absoluteUrl } from '@/lib/seo/site';

interface Props {
    params: Promise<{ slug: string }>;
}

export async function generateStaticParams() {
    const items = await getAnnouncementList();
    return items.map((item) => ({ slug: announcementSlug(item) }));
}

function shareImage(item: NonNullable<Awaited<ReturnType<typeof getAnnouncementBySlug>>>) {
    return item.coverImage?.url ?? photosOf(item)[0]?.url ?? videoOf(item)?.thumbnail ?? item.linkPreview?.image ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const item = await getAnnouncementBySlug(decodeURIComponent(slug));
    if (!item) return { title: 'Announcement not found' };

    const path = `/announcements/${announcementSlug(item)}`;
    const share = ogImage(shareImage(item), item.title);
    const video = videoOf(item);

    return {
        title: item.title,
        description: item.description,
        alternates: { canonical: path },
        openGraph: {
            url: path,
            title: item.title,
            description: item.description,
            type: 'article',
            images: share,
            ...(video?.fileUrl ? { videos: [{ url: video.fileUrl }] } : {}),
        },
        twitter: {
            card: 'summary_large_image',
            title: item.title,
            description: item.description,
            images: share.map((image) => image.url),
        },
    };
}

const AnnouncementPage = async ({ params }: Props) => {
    const { slug } = await params;
    const item = await getAnnouncementBySlug(decodeURIComponent(slug));
    if (!item) notFound();

    const all = await getAnnouncementList();
    const others = all.filter((other) => other.sys.id !== item.sys.id);
    const more = [...others.filter((other) => isLive(other)), ...others.filter((other) => !isLive(other))].slice(0, 3);

    const image = shareImage(item);
    const schema = {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: item.title,
        description: item.description,
        url: absoluteUrl(`/announcements/${announcementSlug(item)}`),
        datePublished: item.sys.firstPublishedAt ?? undefined,
        dateModified: item.sys.publishedAt ?? undefined,
        image: image ? ogImage(image, item.title).map((entry) => entry.url) : undefined,
        author: { '@id': ORGANIZATION_ID, '@type': 'Organization', name: ORGANIZATION_NAME },
        publisher: { '@id': ORGANIZATION_ID },
    };

    return (
        <>
            <script
                type="application/ld+json"
                suppressHydrationWarning
                dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, '\\u003c') }}
            />
            <AnnouncementDetail item={item} more={more} />
        </>
    );
};

export default AnnouncementPage;
