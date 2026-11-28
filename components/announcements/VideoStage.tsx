'use client';
import { useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import type { VideoEmbed } from '@/lib/video-embed';

interface VideoStageProps {
    video: VideoEmbed;
    title: string;
    poster?: string | null;
}

const VideoStage = ({ video, title, poster }: VideoStageProps) => {
    const facade = poster ?? video.thumbnail;
    const [playing, setPlaying] = useState(!facade || video.provider === 'file');
    const tall = video.aspect < 1;

    if (video.provider === 'link' || (!video.embedUrl && !video.fileUrl)) {
        return (
            <a
                href={video.source}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-4 rounded-2xl bg-[#252638] p-5 text-white transition-colors hover:bg-[#2f3047]"
            >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#FFBE00] text-[#252638]">
                    <Play className="h-5 w-5 translate-x-px" fill="currentColor" />
                </span>
                <span className="min-w-0">
                    <span className="block font-semibold">Watch the video</span>
                    <span className="block truncate text-sm text-white/60">{video.source}</span>
                </span>
                <ExternalLink className="ml-auto h-4 w-4 shrink-0 text-white/50 transition-colors group-hover:text-[#FFBE00]" />
            </a>
        );
    }

    const frame = (
        <div
            className={`relative mx-auto w-full overflow-hidden rounded-2xl bg-black shadow-2xl ring-1 ring-black/10 ${tall ? 'max-w-[400px]' : ''}`}
            style={{ aspectRatio: video.aspect }}
        >
            {video.fileUrl ? (
                <video
                    src={video.fileUrl}
                    poster={facade ?? undefined}
                    controls
                    playsInline
                    preload="metadata"
                    className="absolute inset-0 h-full w-full bg-black object-contain"
                />
            ) : playing ? (
                <iframe
                    src={`${video.embedUrl}${video.provider === 'youtube' || video.provider === 'vimeo' ? '&autoplay=1' : ''}`}
                    title={title}
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="absolute inset-0 h-full w-full border-0"
                />
            ) : (
                <button
                    type="button"
                    onClick={() => setPlaying(true)}
                    aria-label={`Play video: ${title}`}
                    className="group absolute inset-0 cursor-pointer"
                >
                    <img src={facade as string} alt="" className="absolute inset-0 h-full w-full object-cover" />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent transition-opacity group-hover:opacity-80" />
                    <span className="absolute left-1/2 top-1/2 grid h-[72px] w-[72px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-[#FFBE00] text-[#252638] shadow-xl transition-transform duration-300 group-hover:scale-110 group-focus-visible:scale-110">
                        <Play className="h-7 w-7 translate-x-0.5" fill="currentColor" />
                    </span>
                    <span className="absolute bottom-4 left-4 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                        {video.label}
                    </span>
                </button>
            )}
        </div>
    );

    return (
        <figure>
            {frame}
            {video.provider !== 'file' && (
                <figcaption className={`mx-auto mt-3 flex items-center justify-between gap-3 text-sm text-gray-500 ${tall ? 'max-w-[400px]' : ''}`}>
                    <span>Video on {video.label}</span>
                    <a
                        href={video.source}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 font-medium text-[#252638] underline decoration-[#FFBE00] decoration-2 underline-offset-4 hover:text-black"
                    >
                        Open on {video.label}
                        <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                </figcaption>
            )}
        </figure>
    );
};

export default VideoStage;
