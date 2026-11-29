'use client'
import Container from '@/components/custom/Container'
import HeroSection from '@/components/home/HeroSection'
import OpportunityCard from '@/components/hubs/OpportunityCard'
import { useEffect, useMemo, useState } from 'react'
import internship from '@/public/images/internship.svg'
import scholarship from '@/public/images/scholarship.svg'
import financialAid from '@/public/images/financial-aid.svg'
import Image from 'next/image'
import Link from 'next/link'
import announcement from '@/public/images/announcement.svg'
import tips from '@/public/images/tips.svg'
import correctBullet from '@/public/images/corectBullet.svg'
import { useHubs } from '@/hooks/useHubs'
import type { HubItem, Announcement } from '@/lib/data/hub'
import SkeletonLoading from '@/components/hubs/SkeletonLoading'
import POLoading from '@/components/hubs/POLoading'
import { useAnnouncements } from '@/hooks/useAnnoucement'
import EmptyState from '@/components/events/EmptyState'
import { Briefcase, TriangleAlert } from 'lucide-react'

import { OPPORTUNITY_TYPES, matchesOpportunityType } from '@/lib/data/taxonomy'
interface HubsClientProps {
    initialHubs?: HubItem[] | null
    initialAnnouncements?: Announcement[] | null
}

const HubsClient = ({ initialHubs, initialAnnouncements }: HubsClientProps) => {
    const [currentId, setCurrentId] = useState<number>(0)
    const { data: hubs, isLoading, error } = useHubs(initialHubs)
    const {
        data: announcementsData,
        isLoading: loadingAnnouncements,
    } = useAnnouncements(initialAnnouncements)

    const announcements = useMemo(() => {
        if (!announcementsData) return [];
        return [...announcementsData]
            .sort((a, b) => {
                const end = (item: typeof a) => (item.ongoing || !item.dueDate ? Number.POSITIVE_INFINITY : Date.parse(item.dueDate));
                return end(a) === end(b) ? 0 : end(b) - end(a);
            });
    }, [announcementsData]);


    const typeIcons: Record<string, typeof internship> = {
        Internship: internship,
        Scholarship: scholarship,
        'Financial Aid': financialAid,
    }

    const navItems = [
        { name: 'All', value: 'all', icon: null },
        ...OPPORTUNITY_TYPES.map((type) => ({
            name: type.label,
            value: type.value,
            icon: typeIcons[type.value] ?? null,
        })),
    ]

    const [filteredOpportunities, setFilteredOpportunities] = useState<HubItem[]>(hubs ?? [])
    useEffect(() => {
        setFilteredOpportunities(hubs ?? [])
    }, [hubs])
    useEffect(() => {
        if (currentId === 0) {
            setFilteredOpportunities(hubs ?? [])
        } else {
            const filtered = (hubs ?? []).filter(opportunity => matchesOpportunityType(opportunity.opportunityType, navItems[currentId].value))
            setFilteredOpportunities(filtered)
        }
    }, [currentId])

    const renderBorderColor = (index: number) => {
        const colors = ["bg-primary", "bg-[#B1B1B1]/50", "bg-black"];
        return colors[index % colors.length];
    }

    const applicationTips = [
        { description: "Start applications early to avoid last-minute rush." },
        { description: "Tailor your resume for each opportunity." },
        { description: "Follow up after submitting applications." },
    ]

    if (error) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <EmptyState
                    title="Failed to Load Opportunities"
                    message="We encountered an issue loading the opportunities. Please try again later."
                    icon={TriangleAlert}
                    showHomeButton={true}
                    onRefresh={() => window.location.reload()}
                />
            </div>
        )
    }



    return (
        <div className='font-poppins min-h-screen'>
            <HeroSection
                title="Explore New Opportunities"
                highlight="Opportunities"
                text='Discover upcoming opportunities—from internships to scholarships and financial support—carefully curated to help you grow and succeed.'
                images={['/images/opportunities/opportunities-2.webp','/images/opportunities/opportunities-1.webp', '/images/opportunities/opportunities-3.webp']}
                button={false}
            />
            <Container size='lg'>
                <div className='flex items-center justify-center w-full'>
                    <ul className='flex flex-wrap justify-center items-center gap-2 sm:gap-4 bg-slate-100 rounded-xl p-1.5 sm:p-2 w-full sm:w-auto'>
                        {navItems.map((item, index) => (
                            <li
                                key={index}
                                onClick={() => setCurrentId(index)}
                                className={`rounded-lg flex items-center justify-center gap-2 ${currentId === index ? 'bg-white text-black shadow-sm' : 'hover:bg-slate-200/50'} text-black font-medium px-3 sm:px-6 py-2 cursor-pointer transition-all duration-300 text-xs sm:text-sm flex-auto sm:flex-none whitespace-nowrap`}>
                                {item.icon && <Image src={item.icon} alt="" width={14} height={14} className="w-3 h-3 sm:w-auto sm:h-auto" />}
                                {item.name}
                            </li>
                        ))}
                    </ul>
                </div>
            </Container>
            <Container size='xl' className='relative'>
                <div className='grid grid-cols-1 items-start gap-8 lg:grid-cols-4 lg:grid-rows-[auto_auto]'>
                    {!isLoading && (!filteredOpportunities || filteredOpportunities.length == 0) ? <div className="order-2 lg:order-1 lg:col-span-3 lg:row-span-2">
                        <EmptyState
                            title='No opportunities found'
                            message='There are no opportunities to display at this time.'
                            icon={Briefcase}
                            showHomeButton={false}
                        />
                    </div> :
                        <div className="order-2 lg:order-1 lg:col-span-3 lg:row-span-2 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 content-start relative">
                            {isLoading ? (
                                <>
                                    <SkeletonLoading />
                                    <SkeletonLoading />
                                    <SkeletonLoading />
                                </>
                            ) : (
                                <>
                                    {filteredOpportunities?.map((opp, index) => (
                                        <OpportunityCard
                                            key={`${index}`}
                                            {...opp}
                                        />
                                    ))}
                                </>
                            )}
                            {error && <p className='text-red-500 text-sm'>Error loading opportunities</p>}
                        </div>
                    }
                    <div className="order-1 lg:order-2 lg:col-start-4 lg:row-start-1 space-y-8">
                        {
                            loadingAnnouncements ? (
                                <>
                                    <POLoading />
                                    <POLoading />
                                    <POLoading />
                                </>
                            ) : (
                                <div className='flex flex-col gap-2 shadow-md rounded-xl p-2 px-4'>
                                    <div className='flex items-center gap-4'>
                                        <Image src={announcement} alt="" />
                                        <p className='text-[#111827] font-medium text-lg'>Latest Announcements</p>
                                    </div>
                                    <div className='flex flex-col gap-2 py-2 max-h-[290px] overflow-y-auto pr-2 scrollbar-visible'>
                                        {announcements?.slice(0,3).map((announcement, index) => (
                                            <Link href={`/announcements/${encodeURIComponent(announcement.slug || announcement._id)}`} className='flex gap-4 hover:bg-slate-200/20 py-2 rounded-xl transition-all duration-300 shrink-0' key={index}>
                                                <div className={`${renderBorderColor(index)} h-16 w-1.5 shrink-0`}></div>
                                                <div className='flex flex-col gap-2'>
                                                    <p className='font-medium line-clamp-2'>{announcement.title}</p>
                                                    <p className='text-gray-600 text-sm line-clamp-2'>{announcement.description}</p>
                                                </div>
                                            </Link>
                                        ))}
                                    </div>
                                    <Link href="/announcements" className='pb-2 text-sm font-semibold text-[#252638] underline decoration-[#FFBE00] decoration-2 underline-offset-4'>
                                        See all announcements
                                    </Link>
                                </div>
                            )
                        }
                        {
                            isLoading ? (
                                <>
                                    <POLoading />
                                    <POLoading />
                                    <POLoading />
                                </>
                            ) : (
                                <div className='flex flex-col gap-4 shadow-md rounded-xl p-2 px-4'>
                                    <h1 className='font-semibold text-lg font-header'>Popular Opportunities</h1>
                                    <div className='flex flex-col gap-2 py-2'>
                                        {(hubs ?? []).slice(0, 3).map((opp, index) => (
                                            <a href={opp.source} target='_blank' className='flex gap-2 cursor-pointer hover:bg-slate-200/20 p-2 rounded-xl' key={index}>
                                                <div className='flex flex-col gap-2'>
                                                    <p className='font-medium'>{opp.title}</p>
                                                    <p className='text-gray-600 text-sm'>{(opp.description ?? '').slice(0, 50) + '...'}</p>
                                                </div>
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            )
                        }
                    </div>

                    <div className="order-3 lg:col-start-4 lg:row-start-2">
                        <div className='flex flex-col gap-4 shadow-md rounded-xl py-4 px-4 bg-black'>
                            <h1 className='flex items-center gap-2 font-semibold text-lg xl:text-xl text-primary font-header'>
                                <Image src={tips} alt="" />
                                Application Tips
                            </h1>
                            <div className='flex flex-col gap-2 py-2 text-white'>
                                {applicationTips.map((tip, index) => (
                                    <div className='flex gap-2 items-center' key={index}>
                                        <Image src={correctBullet} alt="" />
                                        <div className='flex flex-col gap-2'>
                                            <p className='text-xs sm:text-sm xl:text-base'>{tip.description}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </Container>
        </div>
    )
}

export default HubsClient