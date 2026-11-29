import Link from 'next/link';
import { Clock } from 'lucide-react';
import CardVisual from './CardVisual';
import { isLive, type AnnouncementItem } from '@/lib/data/announcement';
import { announcementHref, deadlineText, isUrgent } from './format';

const AnnouncementCard = ({ item, eager }: { item: AnnouncementItem; eager?: boolean }) => {
    const live = isLive(item);
    const urgent = isUrgent(item);

    return (
        <Link
            href={announcementHref(item)}
            className="group flex flex-col rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFBE00]"
        >
            <div className={`overflow-hidden rounded-2xl ring-1 ring-black/5 ${live ? '' : 'grayscale-[0.6]'}`}>
                <CardVisual item={item} aspect={16 / 10} sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 360px" eager={eager} />
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-semibold">
                {item.category && <span className="uppercase tracking-[0.14em] text-[#B88900]">{item.category}</span>}
                {deadlineText(item) && (
                    <span
                        suppressHydrationWarning
                        className={`inline-flex items-center gap-1.5 ${urgent ? 'rounded-full bg-[#FFBE00] px-2 py-0.5 text-[#252638]' : 'text-gray-400'}`}
                    >
                        <Clock className="h-3.5 w-3.5" />
                        {deadlineText(item)}
                    </span>
                )}
            </div>
            <h3 className="mt-2 break-words font-header text-lg font-bold leading-snug text-balance text-[#252638] transition-colors group-hover:text-black">
                <span className="bg-[linear-gradient(#FFBE00,#FFBE00)] bg-[length:0%_2px] bg-left-bottom bg-no-repeat transition-[background-size] duration-500 group-hover:bg-[length:100%_2px]">
                    {item.title}
                </span>
            </h3>
            <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-gray-500">{item.description}</p>
        </Link>
    );
};

export default AnnouncementCard;
