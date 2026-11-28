'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { contentfulImage } from '@/lib/contentful-image';
import type { AnnouncementImage } from '@/lib/data/announcement';

const PhotoGallery = ({ photos, title }: { photos: AnnouncementImage[]; title: string }) => {
    const [open, setOpen] = useState<number | null>(null);
    const closeRef = useRef<HTMLButtonElement>(null);
    const returnTo = useRef<HTMLElement | null>(null);
    const touchX = useRef<number | null>(null);

    const step = useCallback(
        (direction: 1 | -1) => setOpen((current) => (current === null ? current : (current + direction + photos.length) % photos.length)),
        [photos.length]
    );

    const close = useCallback(() => {
        setOpen(null);
        returnTo.current?.focus();
    }, []);

    useEffect(() => {
        if (open === null) return;
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        closeRef.current?.focus();

        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') close();
            if (event.key === 'ArrowRight') step(1);
            if (event.key === 'ArrowLeft') step(-1);
        };
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = previous;
            window.removeEventListener('keydown', onKey);
        };
    }, [open, close, step]);

    if (photos.length === 0) return null;

    const feature = photos.length >= 3;
    const current = open === null ? null : photos[open];
    const large = current ? contentfulImage(current.url, { widths: [960, 1600, 2048], intrinsicWidth: current.width }) : null;

    return (
        <>
            <div className={`grid gap-3 ${photos.length === 1 ? 'grid-cols-1' : 'grid-cols-2 sm:grid-cols-3'}`}>
                {photos.map((photo, index) => {
                    const big = feature && index === 0;
                    const thumb = contentfulImage(photo.url, { widths: big ? [480, 800, 1200] : [320, 480, 640], aspect: 1 });
                    return (
                        <button
                            key={`${photo.url}-${index}`}
                            type="button"
                            onClick={(event) => {
                                returnTo.current = event.currentTarget;
                                setOpen(index);
                            }}
                            aria-label={`Open photo ${index + 1} of ${photos.length}`}
                            className={`group relative cursor-zoom-in overflow-hidden rounded-xl bg-gray-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFBE00] ${
                                big ? 'col-span-2 row-span-2' : ''
                            } ${photos.length === 1 ? 'aspect-[16/10]' : 'aspect-square'}`}
                        >
                            <img
                                src={thumb.src}
                                srcSet={thumb.srcSet || undefined}
                                sizes={big ? '(max-width: 640px) 100vw, 640px' : '(max-width: 640px) 50vw, 320px'}
                                alt={photo.description || photo.title || ''}
                                loading="lazy"
                                decoding="async"
                                className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                            />
                        </button>
                    );
                })}
            </div>

            {current && large && open !== null && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={`${title}: photo ${open + 1} of ${photos.length}`}
                    className="fixed inset-0 z-[100] flex flex-col bg-[#0f1018]/95 backdrop-blur-sm"
                    onClick={(event) => {
                        if (event.target === event.currentTarget) close();
                    }}
                    onTouchStart={(event) => {
                        touchX.current = event.touches[0]?.clientX ?? null;
                    }}
                    onTouchEnd={(event) => {
                        const start = touchX.current;
                        const end = event.changedTouches[0]?.clientX;
                        touchX.current = null;
                        if (start === null || end === undefined) return;
                        if (Math.abs(end - start) > 50) step(end < start ? 1 : -1);
                    }}
                >
                    <div className="flex items-center justify-between px-4 py-3 text-white/80 sm:px-6">
                        <p className="text-sm tabular-nums">
                            {open + 1} / {photos.length}
                        </p>
                        <button
                            ref={closeRef}
                            type="button"
                            onClick={close}
                            aria-label="Close"
                            className="grid h-11 w-11 cursor-pointer place-items-center rounded-full hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-[#FFBE00]"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-6 sm:px-20" onClick={(event) => event.target === event.currentTarget && close()}>
                        <img
                            key={current.url}
                            src={large.src}
                            srcSet={large.srcSet || undefined}
                            sizes="100vw"
                            alt={current.description || current.title || ''}
                            className="max-h-full max-w-full rounded-lg object-contain shadow-2xl animate-in fade-in zoom-in-95 duration-200"
                        />
                        {photos.length > 1 && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => step(-1)}
                                    aria-label="Previous photo"
                                    className="absolute left-2 top-1/2 hidden h-12 w-12 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-[#FFBE00] sm:grid"
                                >
                                    <ChevronLeft className="h-6 w-6" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => step(1)}
                                    aria-label="Next photo"
                                    className="absolute right-2 top-1/2 hidden h-12 w-12 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white/10 text-white hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-[#FFBE00] sm:grid"
                                >
                                    <ChevronRight className="h-6 w-6" />
                                </button>
                            </>
                        )}
                    </div>

                    {current.description && (
                        <p className="mx-auto max-w-2xl px-6 pb-6 text-center text-sm text-white/70">{current.description}</p>
                    )}
                </div>
            )}
        </>
    );
};

export default PhotoGallery;
