import Link from 'next/link';
import { documentToReactComponents } from '@contentful/rich-text-react-renderer';
import type { Document } from '@contentful/rich-text-types';
import { ArrowLeft, ArrowUpRight, CalendarClock, Clock } from 'lucide-react';
import Container from '../custom/Container';
import ShareBar from './ShareBar';
import VideoStage from './VideoStage';
import PhotoGallery from './PhotoGallery';
import AnnouncementCard from './AnnouncementCard';
import { contentfulImage } from '@/lib/contentful-image';
import { proseRichTextOptions } from '@/lib/richTextOptions';
import { endsOn, isLive, photosOf, type AnnouncementItem } from '@/lib/data/announcement';
import { absoluteUrl } from '@/lib/seo/site';
import { actionLabel, announcementHref, deadlineText, isUrgent, longDate, videoOf } from './format';

interface AnnouncementDetailProps {
    item: AnnouncementItem;
    more: AnnouncementItem[];
}

const AnnouncementDetail = ({ item, more }: AnnouncementDetailProps) => {
    const live = isLive(item);
    const urgent = isUrgent(item);
    const video = videoOf(item);
    const allPhotos = photosOf(item);
    const linkImage = item.linkPreview?.image
        ? { url: item.linkPreview.image, title: item.linkPreview.title ?? item.title, description: null, width: item.linkPreview.width, height: item.linkPreview.height }
        : null;
    const hero = item.coverImage?.url ? item.coverImage : video ? null : allPhotos[0] ?? linkImage;
    const photos = allPhotos.filter((photo) => photo.url !== hero?.url);
    const ends = endsOn(item);
    const label = actionLabel(item.actionLink);
    const shareUrl = absoluteUrl(announcementHref(item));
    const posted = item.sys.firstPublishedAt ?? item.sys.publishedAt;
    const cover = hero
        ? contentfulImage(hero.url, {
              widths: [640, 960, 1280, 1600, 2048],
              intrinsicWidth: hero.width,
              intrinsicHeight: hero.height,
          })
        : null;
    const hasContent = Boolean(item.body?.json) || photos.length > 0;
    const showAction = Boolean(item.actionLink && label);
    let linkHost = '';
    try {
        linkHost = item.actionLink ? new URL(item.actionLink).hostname.replace(/^www\./, '') : '';
    } catch {}
    const preview = item.linkPreview;
    const previewImage = preview?.image && preview.image !== hero?.url ? preview.image : null;
    const coverAspect =
        hero?.width && hero?.height ? Math.min(Math.max(hero.width / hero.height, 4 / 5), 21 / 9) : 16 / 9;

    return (
        <article className="min-h-screen bg-white font-poppins">
            <Container size="xl" className="!pb-0">
                <Link
                    href="/announcements"
                    className="group inline-flex items-center gap-2 text-sm font-medium text-gray-500 transition-colors hover:text-[#252638]"
                >
                    <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
                    All announcements
                </Link>

                <header className="mx-auto mt-8 flex max-w-3xl flex-col items-center text-center md:mt-10">
                    <div className="flex flex-wrap items-center justify-center gap-3">
                        {item.category && (
                            <span className="font-header text-xs font-bold uppercase tracking-[0.2em] text-[#B88900]">
                                {item.category}
                            </span>
                        )}
                        {ends && (
                            <span
                                suppressHydrationWarning
                                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                                    !live ? 'bg-gray-100 text-gray-500' : urgent ? 'bg-[#FFBE00] text-[#252638]' : 'bg-[#252638] text-white'
                                }`}
                            >
                                <Clock className="h-3.5 w-3.5" />
                                {deadlineText(item)}
                            </span>
                        )}
                    </div>
                    <h1 className="mt-4 max-w-full break-words font-header text-[1.75rem] font-bold leading-tight text-balance text-[#252638] [hyphens:auto] sm:text-4xl lg:text-5xl lg:leading-[1.1]">
                        {item.title}
                    </h1>
                    <p className="mt-4 max-w-2xl text-base leading-relaxed text-gray-600 sm:mt-5 sm:text-lg md:text-xl">{item.description}</p>
                    {showAction && live && (
                        <div className="mt-7 flex w-full flex-col items-center gap-2.5">
                            <a
                                href={item.actionLink!}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#252638] px-7 py-3.5 text-base font-semibold text-white shadow-lg shadow-[#252638]/15 transition-all hover:-translate-y-0.5 hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFBE00] sm:w-auto"
                            >
                                {label}
                                <ArrowUpRight className="h-5 w-5 text-[#FFBE00] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                            </a>
                            <p suppressHydrationWarning className="text-xs text-gray-400">
                                {linkHost}
                                {ends ? ` · open until ${longDate(ends)}` : ''}
                            </p>
                        </div>
                    )}
                    {posted && <p className="mt-6 text-sm text-gray-400">Posted {longDate(posted)}</p>}
                </header>

                {(video || cover) && (
                    <div className="mt-10">
                        {video ? (
                            <VideoStage video={video} title={item.title} poster={cover?.src} />
                        ) : (
                            cover && (
                                <div className="overflow-hidden rounded-3xl bg-gray-100 shadow-xl ring-1 ring-black/5" style={{ aspectRatio: coverAspect }}>
                                    <img
                                        src={cover.src}
                                        srcSet={cover.srcSet || undefined}
                                        sizes="(max-width: 1200px) 100vw, 1152px"
                                        alt={hero?.description || hero?.title || item.title}
                                        className="h-full w-full object-cover"
                                        fetchPriority="high"
                                    />
                                </div>
                            )
                        )}
                    </div>
                )}
            </Container>

            <Container size="xl">
                <div className="mx-auto max-w-3xl">
                    {item.body?.json ? (
                        <div className="min-w-0">
                            {documentToReactComponents(
                                item.body.json as Document,
                                proseRichTextOptions(item.body.links?.assets?.block ?? [])
                            )}
                        </div>
                    ) : null}

                    {photos.length > 0 && (
                        <section aria-labelledby="photos-title" className={item.body?.json ? 'mt-12' : ''}>
                            <h2 id="photos-title" className="mb-5 font-header text-xl font-bold text-[#252638]">
                                Photos <span className="font-normal text-gray-400">({photos.length})</span>
                            </h2>
                            <PhotoGallery photos={photos} title={item.title} />
                        </section>
                    )}

                    <footer className={`flex flex-col items-center gap-10 text-center ${hasContent ? 'mt-14 border-t border-gray-100 pt-12' : 'mt-2'}`}>
                        {showAction && live && hasContent && (
                            <a
                                href={item.actionLink!}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="group flex w-full items-stretch overflow-hidden rounded-3xl border border-gray-200 bg-white text-left transition-all hover:-translate-y-0.5 hover:border-[#252638] hover:shadow-xl hover:shadow-black/5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFBE00]"
                            >
                                {previewImage && (
                                    <span className="relative hidden w-44 shrink-0 bg-gray-100 sm:block">
                                        <img src={previewImage} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
                                    </span>
                                )}
                                <span className="flex min-w-0 flex-1 flex-col justify-center gap-1 p-5 sm:p-6">
                                    <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#B88900]">{label}</span>
                                    <span className="line-clamp-2 break-words font-header text-lg font-bold leading-snug text-[#252638]">
                                        {preview?.title || item.title}
                                    </span>
                                    <span suppressHydrationWarning className="truncate text-sm text-gray-500">
                                        {preview?.siteName || linkHost}
                                        {ends ? ` · open until ${longDate(ends)}` : ''}
                                    </span>
                                </span>
                                <span className="grid w-14 shrink-0 place-items-center bg-[#252638] text-[#FFBE00] transition-colors group-hover:bg-black sm:w-16">
                                    <ArrowUpRight className="h-6 w-6 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                                </span>
                            </a>
                        )}

                        {showAction && !live && (
                            <p className="flex items-start gap-2 rounded-2xl bg-gray-50 px-5 py-4 text-left text-sm text-gray-500">
                                <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" />
                                {ends ? `This closed on ${longDate(ends)}, so the link is no longer shown.` : 'This has closed, so the link is no longer shown.'}
                            </p>
                        )}

                        <div className="flex flex-col items-center gap-3">
                            <p className="text-sm font-semibold text-[#252638]">Share this notice</p>
                            <ShareBar url={shareUrl} title={item.title} text={item.description} />
                        </div>
                    </footer>
                </div>
            </Container>

            {more.length > 0 && (
                <section aria-labelledby="more-title" className="border-t border-gray-100 bg-gray-50/70">
                    <Container size="xl">
                        <div className="flex flex-col items-center gap-2 text-center">
                            <h2 id="more-title" className="font-header text-xl font-bold text-[#252638] sm:text-2xl">More announcements</h2>
                            <Link href="/announcements" className="text-sm font-semibold text-[#252638] underline decoration-[#FFBE00] decoration-2 underline-offset-4">
                                See all of them
                            </Link>
                        </div>
                        <div className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
                            {more.map((other) => (
                                <AnnouncementCard key={other.sys.id} item={other} />
                            ))}
                        </div>
                    </Container>
                </section>
            )}
        </article>
    );
};

export default AnnouncementDetail;
