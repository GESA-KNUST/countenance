'use client';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, Clock } from 'lucide-react';
import Container from '../custom/Container';
import CardVisual from '../announcements/CardVisual';
import { announcementHref, deadlineText, isUrgent } from '../announcements/format';
import type { AnnouncementItem } from '@/lib/data/announcement';

const rise = {
    hidden: { opacity: 0, y: 24 },
    visible: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 100, damping: 20 } },
};

const Meta = ({ item }: { item: AnnouncementItem }) => {
    const urgent = isUrgent(item);
    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs font-semibold">
            {item.category && <span className="uppercase tracking-[0.14em] text-[#B88900]">{item.category}</span>}
            {deadlineText(item) && (
                <span
                    suppressHydrationWarning
                    className={`inline-flex items-center gap-1.5 ${urgent ? 'rounded-full bg-[#FFBE00] px-2 py-0.5 text-[#252638]' : 'text-gray-500'}`}
                >
                    <Clock className="h-3.5 w-3.5" />
                    {deadlineText(item)}
                </span>
            )}
        </div>
    );
};

const Announcements = ({ items }: { items: AnnouncementItem[] }) => {
    if (items.length === 0) return null;

    const [lead, ...rest] = items;
    const side = rest.slice(0, 3);
    const single = side.length === 0;

    return (
        <section id="announcements" aria-labelledby="announcements-title" className="scroll-mt-20 bg-white py-14 font-poppins md:py-20">
            <Container size="xl" className="!py-0">
                <motion.div
                    initial="hidden"
                    whileInView="visible"
                    viewport={{ once: true, amount: 0.1 }}
                    variants={{ hidden: {}, visible: { transition: { staggerChildren: 0.12 } } }}
                >
                    <motion.div variants={rise} className="mx-auto flex max-w-2xl flex-col items-center gap-4 text-center">
                        <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-4 py-2 text-sm font-bold uppercase tracking-wider text-[#B88900]">
                            <span className="relative flex h-2 w-2">
                                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-70 motion-reduce:animate-none" />
                                <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
                            </span>
                            {items.length} happening now
                        </span>
                        <h2 id="announcements-title" className="font-header text-3xl font-bold text-gray-900 sm:text-4xl md:text-5xl">
                            Announcements
                        </h2>
                        <p className="text-base text-gray-500 sm:text-lg">Deadlines, sign-ups and news from GESA, in one place.</p>
                    </motion.div>

                    <div className={`mt-10 grid gap-10 md:mt-14 ${single ? 'mx-auto max-w-4xl' : 'lg:grid-cols-12 lg:gap-12'}`}>
                        <motion.div variants={rise} className={single ? '' : 'lg:col-span-7'}>
                            <Link
                                href={announcementHref(lead)}
                                className={`group block rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFBE00] ${single ? 'md:grid md:grid-cols-2 md:items-center md:gap-10' : ''}`}
                            >
                                <div className="overflow-hidden rounded-2xl shadow-lg shadow-black/5 ring-1 ring-black/5">
                                    <CardVisual
                                        item={lead}
                                        aspect={16 / 10}
                                        sizes={single ? '(max-width: 768px) 100vw, 440px' : '(max-width: 1024px) 100vw, 640px'}
                                    />
                                </div>
                                <div className={single ? 'mt-6 md:mt-0' : 'mt-6'}>
                                    <Meta item={lead} />
                                    <h3 className="mt-3 break-words font-header text-xl font-bold leading-snug text-balance text-[#252638] sm:text-2xl lg:text-[1.75rem]">
                                        <span className="bg-[linear-gradient(#FFBE00,#FFBE00)] bg-[length:0%_2px] bg-left-bottom bg-no-repeat pb-0.5 transition-[background-size] duration-500 group-hover:bg-[length:100%_2px]">
                                            {lead.title}
                                        </span>
                                    </h3>
                                    <p className="mt-3 line-clamp-3 text-base leading-relaxed text-gray-600">{lead.description}</p>
                                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#252638]">
                                        Read the full notice
                                        <ArrowUpRight className="h-4 w-4 text-[#B88900] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                                    </span>
                                </div>
                            </Link>
                        </motion.div>

                        {!single && (
                            <motion.ol variants={rise} className="divide-y divide-gray-100 border-y border-gray-100 lg:col-span-5 lg:self-start">
                                {side.map((item) => (
                                    <li key={item.sys.id}>
                                        <Link
                                            href={announcementHref(item)}
                                            className="group flex gap-4 py-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFBE00]"
                                        >
                                            <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl ring-1 ring-black/5 sm:h-24 sm:w-24">
                                                <CardVisual item={item} aspect={1} sizes="96px" widths={[96, 192, 288]} compact />
                                            </div>
                                            <div className="min-w-0 flex-1">
                                                <Meta item={item} />
                                                <h3 className="mt-2 line-clamp-2 break-words font-semibold leading-snug text-[#252638] transition-colors group-hover:text-black">
                                                    {item.title}
                                                </h3>
                                                <p className="mt-1 line-clamp-1 text-sm text-gray-500">{item.description}</p>
                                            </div>
                                        </Link>
                                    </li>
                                ))}
                            </motion.ol>
                        )}
                    </div>

                    <motion.div variants={rise} className="mt-10 flex justify-center md:mt-12">
                        <Link
                            href="/announcements"
                            className="group inline-flex items-center gap-2 rounded-full border border-gray-200 px-6 py-3 text-sm font-semibold text-[#252638] transition-colors hover:border-[#252638] hover:bg-[#252638] hover:text-white"
                        >
                            {rest.length > side.length ? `See all ${items.length} announcements` : 'All announcements'}
                            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </Link>
                    </motion.div>
                </motion.div>
            </Container>
        </section>
    );
};

export default Announcements;
