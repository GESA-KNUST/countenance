import type { Metadata } from 'next';
import Container from '@/components/custom/Container';
import AnnouncementsBrowser from '@/components/announcements/AnnouncementsBrowser';
import { endsOn, getAnnouncementList, isLive, type AnnouncementItem } from '@/lib/data/announcement';

export const metadata: Metadata = {
    title: 'Announcements',
    alternates: { canonical: '/announcements' },
    description: 'Deadlines, sign-ups, recruitment drives and news from GESA-KNUST, the Ghana Engineering Students Association.',
    openGraph: {
        url: '/announcements',
        title: 'Announcements | GESA-KNUST',
        description: 'Deadlines, sign-ups and news from GESA-KNUST, in one place.',
    },
};

function deadline(item: AnnouncementItem) {
    const due = endsOn(item);
    return due ? Date.parse(due) : Number.POSITIVE_INFINITY;
}

function byDeadline(a: AnnouncementItem, b: AnnouncementItem) {
    return deadline(a) === deadline(b) ? 0 : deadline(a) - deadline(b);
}

const AnnouncementsPage = async () => {
    const items = await getAnnouncementList();
    const live = items.filter((item) => isLive(item)).sort(byDeadline);
    const past = items.filter((item) => !isLive(item)).sort((a, b) => byDeadline(b, a));

    return (
        <div className="min-h-screen bg-white font-poppins">
            <div className="border-b border-gray-100">
                <Container size="xl" className="!pb-12 md:!pb-16">
                    <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
                        <span className="inline-block rounded-full bg-primary/10 px-4 py-2 text-sm font-bold uppercase tracking-wider text-[#B88900]">
                            Noticeboard
                        </span>
                        <h1 className="mt-5 font-header text-3xl font-bold leading-tight text-[#252638] sm:text-4xl md:text-5xl">
                            Announcements
                        </h1>
                        <p className="mt-4 text-base leading-relaxed text-gray-500 sm:text-lg">
                            Deadlines, sign-ups and news from GESA. The ones closing soonest are first.
                        </p>
                    </div>
                </Container>
            </div>
            <Container size="xl">
                <AnnouncementsBrowser live={live} past={past} />
            </Container>
        </div>
    );
};

export default AnnouncementsPage;
