'use client';
import Image from 'next/image';

import whatsapp from '../public/images/whatsapp.svg'
import ig from '../public/images/ig.svg'
import linkedin from '../public/images/linkedIn.svg'
import x from '../public/images/x.svg'
import { Button } from '../components/ui/button';
import Link from 'next/link';
import { Separator } from '../components/ui/separator';

import { useState, FormEvent } from 'react';
import { siteLink, useSiteBase } from '@/hooks/useSiteBase';
import { SITE_CONTACT_FALLBACK, type SiteContact } from '@/lib/data/site-contact';

const Footer = ({ contact = SITE_CONTACT_FALLBACK }: { contact?: SiteContact }) => {
  const siteBase = useSiteBase();
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  const handleSubscribe = (e: FormEvent) => {
    e.preventDefault();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus('error');
      return;
    }

    setStatus('loading');
    setTimeout(() => {
      setStatus('success');
      setEmail('');
      setTimeout(() => setStatus('idle'), 5000);
    }, 1500);
  };

  const socialLinks = [
    { img: whatsapp, to: contact.whatsapp },
    { img: x, to: contact.x },
    { img: ig, to: contact.instagram },
    { img: linkedin, to: contact.linkedin },
  ].filter((link) => Boolean(link.to))

  const pageLinks = [
    {
      title: "Popular Search",
      path: [
        { page: "Personality of the Week", to: "/" },
        { page: "GESA blog", to: "/blog" },
        { page: "Apply for Scholarship", to: "/" },
      ]
    },
    {
      title: "Quick Links",
      path: [
        { page: "Events", to: "/events" },
        { page: "Executives", to: "/executives" },
        { page: "Clubs and Societies", to: "/clubs" },
        { page: "Opportunities Hub", to: "/hubs" },
        { page: "Announcements", to: "/announcements" },
        { page: "Gallery", to: "/gallery" },
      ]
    },
    {
      title: "Discovery",
      path: [
        { page: "Campus", to: "/" },
        { page: "KNUST", to: "https://www.knust.edu.gh/" },
        { page: "Privacy Policy", to: "/privacy" },
      ]
    },
  ]

  return (
    <div className='md:px-page-x py-12 px-page-sx font-poppins bg-black text-white'>
      <div className='max-w-360 flex flex-col gap-6 mx-auto'>

        {/* section 1 */}
        <div className='flex flex-col lg:flex-row justify-between gap-10'>
          <div className='flex flex-col gap-6 flex-1'>
            <div className='flex items-start gap-4'>
              <Image src="/images/logo2.svg" width={50} height={50} alt='logo' className="w-12 h-12" />
              <div className='flex flex-col'>
                <h3 className='text-primary font-semibold text-2xl'>GESA-KNUST</h3>
                <p className='text-sm text-warm-gray'>Kwame Nkrumah University of <br className='hidden md:block' /> Science and Technology</p>
                <p className='text-sm text-warm-gray'>College of Engineering</p>
              </div>
            </div>

            <div className='flex flex-wrap gap-10 items-start'>
              <div className='flex flex-col gap-2'>
                <h3 className='text-sm font-bold text-primary'>Contact Us</h3>
                <a href={`tel:${contact.phone.replace(/\s+/g, '')}`} className='text-warm-gray hover:underline'>
                  {contact.phone}
                </a>
              </div>
              <div className='flex flex-col gap-2'>
                <h3 className='text-sm font-bold text-primary'>Email</h3>
                <a href={`mailto:${contact.email}`} className='text-warm-gray hover:underline'>
                  {contact.email}
                </a>
              </div>
            </div>

            <div className='flex flex-col gap-4'>
              <h3 className='text-sm font-bold text-primary'>Follow us on social media</h3>
              <div className='flex items-center gap-6 flex-wrap'>
                {socialLinks.map((link, i) => (
                  <a href={link.to} target="_blank" rel="noopener noreferrer" key={i} className="hover:scale-110 transition-transform cursor-pointer">
                    <Image src={link.img} alt='logo' />
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* section2 */}
          <div className='flex flex-col gap-8 flex-1'>
            <div className='space-y-6'>
              <h3 className='text-primary font-semibold'>Keep Yourself Up to Date(GESA Newsletter)</h3>
              {status === 'success' ? (
                <div className='bg-white/5 border border-primary/30 p-4 rounded-lg text-center font-medium animate-fade-in'>
                  <span className="text-primary text-lg font-bold">Thank you for subscribing.</span>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className='bg-white/8 lg:w-[600px] w-full flex flex-col sm:flex-row items-center p-2 rounded relative'>
                  <input
                    type="email"
                    placeholder='Your Email'
                    className='p-4 outline-none text-sm flex-1 w-full bg-transparent text-white placeholder:text-gray-400 focus:bg-transparent'
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (status === 'error') setStatus('idle');
                    }}
                    required
                  />
                  <Button
                    type="submit"
                    className="font-poppins font-semibold h-full bg-white/10 hover:bg-white/20 cursor-pointer w-full sm:w-auto min-w-[100px]"
                    disabled={status === 'loading'}
                  >
                    {status === 'loading' ? 'Sending...' : 'Subscribe'}
                  </Button>
                  {status === 'error' && (
                    <p className="absolute -bottom-6 left-0 text-xs text-red-500">Please enter a valid email address.</p>
                  )}
                </form>
              )}
            </div>

            {/* links */}
            <div className='flex flex-wrap gap-10 justify-between'>
              {pageLinks.map((link, i) => (
                <div className='space-y-4 text-sm min-w-[140px]' key={i}>
                  <h3 className='font-bold text-primary'>{link.title}</h3>
                  <ul className='text-warm-gray space-y-4'>
                    {link.path.map((link, i) => (
                      <li key={i}>
                        <Link href={siteLink(siteBase, link.to)} className='hover:underline transition-all'>{link.page}</Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>

        <Separator className="bg-white/10" />

        {/* bottom */}
        <div className='flex flex-col sm:flex-row justify-between gap-4 text-warm-gray text-sm text-center'>
          <h2>&copy;{new Date().getFullYear()}  GESA KNUST - All rights reserved</h2>
          {/* <div className='flex gap-2 items-center justify-center sm:justify-start'>
            <Link href={siteLink(siteBase, "/")}>Privacy</Link>
            <span className='block rounded-full w-1 h-1 bg-white/80'></span>
            <Link href={siteLink(siteBase, "/")}>Terms &amp; Conditions</Link>
          </div> */}
        </div>
      </div>
    </div>
  )
}

export default Footer;
