import Link from 'next/link';
import { ArrowRight, Clock } from 'lucide-react';
import CardVisual from './CardVisual';
import { isLive, type AnnouncementItem } from '@/lib/data/announcement';
import { announcementHref, deadlineText, isUrgent } from './format';

interface AnnouncementCardProps {
    item: AnnouncementItem;
    eager?: boolean;
    featured?: boolean;
}

const AnnouncementCard = ({ item, eager, featured }: AnnouncementCardProps) => {
    const live = isLive(item);
    const urgent = isUrgent(item);

    if (featured) {
        return (
            <Link
                href={announcementHref(item)}
                className="group grid overflow-hidden rounded-3xl bg-white ring-1 ring-black/5 shadow-xl shadow-black/5 transition-all hover:-translate-y-0.5 hover:shadow-2xl hover:shadow-black/10 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFBE00] md:grid-cols-12"
            >
                <div className="md:col-span-7 md:min-h-[360px] md:[&>div]:!aspect-auto">
                    <CardVisual item={item} aspect={16 / 10} sizes="(max-width: 768px) 100vw, 680px" widths={[480, 640, 960, 1280, 1600]} eager={eager} />
                </div>
                <div className="flex flex-col justify-center p-6 sm:p-8 md:col-span-5 lg:p-12">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs font-semibold">
                        {item.category && <span className="uppercase tracking-[0.14em] text-[#B88900]">{item.category}</span>}
                        {deadlineText(item) && (
                            <span
                                suppressHydrationWarning
                                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 ${urgent ? 'bg-[#FFBE00] text-[#252638]' : 'bg-gray-100 text-gray-600'}`}
                            >
                                <Clock className="h-3.5 w-3.5" />
                                {deadlineText(item)}
                            </span>
                        )}
                    </div>
                    <h3 className="mt-4 break-words font-header text-2xl font-bold leading-tight text-balance text-[#252638] lg:text-3xl">
                        {item.title}
                    </h3>
                    <p className="mt-3 line-clamp-4 text-base leading-relaxed text-gray-500">{item.description}</p>
                    <span className="mt-8 inline-flex items-center gap-2 self-start rounded-full bg-[#252638] px-5 py-2.5 text-sm font-semibold text-white transition-colors group-hover:bg-black">
                        See the details
                        <ArrowRight className="h-4 w-4 text-[#FFBE00] transition-transform group-hover:translate-x-0.5" />
                    </span>
                </div>
            </Link>
        );
    }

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
