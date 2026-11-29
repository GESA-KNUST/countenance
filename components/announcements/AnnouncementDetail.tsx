import Link from 'next/link';
import { documentToReactComponents } from '@contentful/rich-text-react-renderer';
import type { Document } from '@contentful/rich-text-types';
import { ArrowLeft, ArrowUpRight, CalendarClock, Clock, Megaphone } from 'lucide-react';
import Container from '../custom/Container';
import ShareBar from './ShareBar';
import VideoStage from './VideoStage';
import PhotoGallery from './PhotoGallery';
import AnnouncementCard from './AnnouncementCard';
import { contentfulImage } from '@/lib/contentful-image';
import { proseRichTextOptions } from '@/lib/richTextOptions';
import { endsOn, isLive, photosOf, type AnnouncementItem } from '@/lib/data/announcement';
import { absoluteUrl } from '@/lib/seo/site';
import { actionLabel, announcementHref, dateTile, deadlineText, isUrgent, longDate, videoOf } from './format';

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
    const tile = dateTile(ends);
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
                        <span
                            suppressHydrationWarning
                            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                                !live ? 'bg-gray-100 text-gray-500' : urgent ? 'bg-[#FFBE00] text-[#252638]' : 'bg-[#252638] text-white'
                            }`}
                        >
                            <Clock className="h-3.5 w-3.5" />
                            {deadlineText(item)}
                        </span>
                    </div>
                    <h1 className="mt-4 max-w-full break-words font-header text-[1.75rem] font-bold leading-tight text-balance text-[#252638] [hyphens:auto] sm:text-4xl lg:text-5xl lg:leading-[1.1]">
                        {item.title}
                    </h1>
                    <p className="mt-4 max-w-2xl text-base leading-relaxed text-gray-600 sm:mt-5 sm:text-lg md:text-xl">{item.description}</p>
                    {posted && <p className="mt-4 text-sm text-gray-400">Posted {longDate(posted)}</p>}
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
                <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-16">
                    <aside className="lg:order-last">
                        <div className="rounded-3xl border border-gray-200 p-6 lg:sticky lg:top-28">
                            <div className="flex items-center gap-4">
                                {!tile && (
                                    <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-[#FFBE00] text-[#252638]">
                                        <Megaphone className="h-7 w-7" strokeWidth={2.25} />
                                    </div>
                                )}
                                {tile && (
                                    <div className={`grid h-16 w-16 shrink-0 place-items-center rounded-2xl text-center leading-none ${live ? 'bg-[#FFBE00] text-[#252638]' : 'bg-gray-100 text-gray-500'}`}>
                                        <div>
                                            <p className="font-header text-2xl font-extrabold">{tile.day}</p>
                                            <p className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.18em]">{tile.month}</p>
                                        </div>
                                    </div>
                                )}
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-gray-400">
                                        {!ends ? 'Open' : live ? 'Open until' : 'Closed on'}
                                    </p>
                                    <p className="mt-1 font-semibold text-[#252638]">{ends ? longDate(ends) : 'No end date'}</p>
                                </div>
                            </div>

                            {item.actionLink && label && (
                                live ? (
                                    <a
                                        href={item.actionLink}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="group mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-[#252638] px-5 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFBE00]"
                                    >
                                        {label}
                                        <ArrowUpRight className="h-4 w-4 text-[#FFBE00] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                                    </a>
                                ) : (
                                    <p className="mt-6 flex items-start gap-2 rounded-2xl bg-gray-50 p-4 text-sm text-gray-500">
                                        <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" />
                                        This has closed, so the link is no longer shown.
                                    </p>
                                )
                            )}

                            <div className="mt-6 border-t border-gray-100 pt-6">
                                <p className="mb-3 text-sm font-semibold text-[#252638]">Share this notice</p>
                                <ShareBar url={shareUrl} title={item.title} text={item.description} />
                            </div>
                        </div>
                    </aside>

                    <div className="min-w-0">
                        {item.body?.json ? (
                            <div className="max-w-2xl">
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

                        {!item.body?.json && photos.length === 0 && (
                            <p className="max-w-2xl text-lg leading-relaxed text-gray-500">
                                That is everything for this notice. Use the link alongside for the details, or share it with someone who needs to see it.
                            </p>
                        )}
                    </div>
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
