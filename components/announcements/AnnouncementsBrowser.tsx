'use client';
import { useMemo, useState } from 'react';
import { Megaphone } from 'lucide-react';
import AnnouncementCard from './AnnouncementCard';
import type { AnnouncementItem } from '@/lib/data/announcement';

interface AnnouncementsBrowserProps {
    live: AnnouncementItem[];
    past: AnnouncementItem[];
}

const ALL = 'All';

const AnnouncementsBrowser = ({ live, past }: AnnouncementsBrowserProps) => {
    const [category, setCategory] = useState(ALL);

    const categories = useMemo(() => {
        const found = new Set<string>();
        for (const item of [...live, ...past]) if (item.category) found.add(item.category);
        return [ALL, ...found];
    }, [live, past]);

    const keep = (item: AnnouncementItem) => category === ALL || item.category === category;
    const shownLive = live.filter(keep);
    const shownPast = past.filter(keep);

    return (
        <>
            {categories.length > 2 && (
                <div role="tablist" aria-label="Filter by category" className="-mx-6 flex gap-2 overflow-x-auto px-6 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
                    {categories.map((name) => {
                        const active = name === category;
                        return (
                            <button
                                key={name}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => setCategory(name)}
                                className={`shrink-0 cursor-pointer rounded-full border px-4 py-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFBE00] ${
                                    active
                                        ? 'border-[#252638] bg-[#252638] text-white'
                                        : 'border-gray-200 text-gray-600 hover:border-[#252638] hover:text-[#252638]'
                                }`}
                            >
                                {name}
                            </button>
                        );
                    })}
                </div>
            )}

            <section aria-labelledby="open-title" className="mt-10">
                <h2 id="open-title" className="text-center font-header text-xl font-bold text-[#252638] sm:text-2xl">
                    Happening now <span className="font-normal text-gray-400">({shownLive.length})</span>
                </h2>
                {shownLive.length === 1 ? (
                    <div className="mt-6">
                        <AnnouncementCard item={shownLive[0]} eager featured />
                    </div>
                ) : shownLive.length > 0 ? (
                    <div className={`mt-6 grid gap-x-8 gap-y-12 sm:grid-cols-2 ${shownLive.length === 2 ? '' : 'lg:grid-cols-3'}`}>
                        {shownLive.map((item, index) => (
                            <AnnouncementCard key={item.sys.id} item={item} eager={index < 3} />
                        ))}
                    </div>
                ) : (
                    <div className="mx-auto mt-6 flex max-w-2xl items-center gap-4 rounded-2xl border border-dashed border-gray-300 p-6 text-gray-500">
                        <Megaphone className="h-6 w-6 shrink-0 text-[#B88900]" />
                        <p>Nothing is open right now{category !== ALL ? ` under ${category}` : ''}. New notices show up here as soon as they are posted.</p>
                    </div>
                )}
            </section>

            {shownPast.length > 0 && (
                <section aria-labelledby="past-title" className="mt-20">
                    <h2 id="past-title" className="text-center font-header text-xl font-bold text-[#252638] sm:text-2xl">
                        Past announcements <span className="font-normal text-gray-400">({shownPast.length})</span>
                    </h2>
                    <div className="mt-6 grid gap-x-8 gap-y-12 opacity-90 sm:grid-cols-2 lg:grid-cols-3">
                        {shownPast.map((item) => (
                            <AnnouncementCard key={item.sys.id} item={item} />
                        ))}
                    </div>
                </section>
            )}
        </>
    );
};

export default AnnouncementsBrowser;
