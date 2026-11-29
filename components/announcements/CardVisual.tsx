import { Images, Megaphone, Play } from 'lucide-react';
import { contentfulImage } from '@/lib/contentful-image';
import { endsOn, type AnnouncementItem } from '@/lib/data/announcement';
import { cardMedia, dateTile } from './format';

interface CardVisualProps {
    item: AnnouncementItem;
    aspect: number;
    sizes: string;
    widths?: number[];
    compact?: boolean;
    eager?: boolean;
}

const CardVisual = ({ item, aspect, sizes, widths = [320, 480, 640, 960, 1280], compact, eager }: CardVisualProps) => {
    const media = cardMedia(item);
    const tile = dateTile(endsOn(item));

    let picture: React.ReactNode;
    if (media.image) {
        const image = contentfulImage(media.image, { widths, aspect });
        picture = (
            <img
                src={image.src}
                srcSet={image.srcSet || undefined}
                sizes={sizes}
                alt={media.alt}
                loading={eager ? 'eager' : 'lazy'}
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            />
        );
    } else if (media.video?.fileUrl) {
        picture = (
            <video
                src={`${media.video.fileUrl}#t=0.5`}
                preload="metadata"
                muted
                playsInline
                aria-hidden
                tabIndex={-1}
                className="absolute inset-0 h-full w-full object-cover"
            />
        );
    } else {
        picture = (
            <div aria-hidden className="absolute inset-0 overflow-hidden bg-[#FFBE00]">
                <div className="absolute inset-0 opacity-[0.12] [background-image:repeating-linear-gradient(135deg,#252638_0_1px,transparent_1px_14px)]" />
                {!tile && (
                    <div className={`absolute ${compact ? 'inset-0 grid place-items-center' : 'left-6 bottom-5'} text-[#252638]`}>
                        <Megaphone className={compact ? 'h-8 w-8' : 'h-16 w-16 sm:h-20 sm:w-20'} strokeWidth={2.25} />
                    </div>
                )}
                {tile && (
                    <div className={`absolute ${compact ? 'inset-0 grid place-items-center' : 'left-6 bottom-5'} text-[#252638]`}>
                        <div className={compact ? 'text-center leading-none' : 'leading-none'}>
                            <p className={`font-header font-extrabold tracking-tight ${compact ? 'text-3xl' : 'text-7xl sm:text-8xl'}`}>
                                {tile.day}
                            </p>
                            <p className={`font-header font-bold uppercase tracking-[0.2em] ${compact ? 'mt-1 text-[10px]' : 'mt-2 text-sm'}`}>
                                {tile.month}
                            </p>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="relative h-full w-full overflow-hidden bg-[#1c1d2b]" style={{ aspectRatio: aspect }}>
            {picture}
            {media.video && (
                <span
                    className={`absolute flex items-center gap-1.5 rounded-full bg-black/65 font-semibold text-white backdrop-blur-sm ${compact ? 'bottom-1.5 left-1.5 p-1.5' : 'bottom-3 left-3 py-1.5 pl-1.5 pr-3 text-xs'}`}
                >
                    <span className="grid h-5 w-5 place-items-center rounded-full bg-[#FFBE00] text-[#252638]">
                        <Play className="h-2.5 w-2.5 translate-x-px" fill="currentColor" />
                    </span>
                    {!compact && (media.video.provider === 'file' || media.video.provider === 'link' ? 'Video' : media.video.label)}
                </span>
            )}
            {!compact && media.count > 1 && (
                <span className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-black/65 px-2.5 py-1.5 text-xs font-semibold text-white backdrop-blur-sm">
                    <Images className="h-3.5 w-3.5" />
                    {media.count}
                </span>
            )}
        </div>
    );
};

export default CardVisual;
