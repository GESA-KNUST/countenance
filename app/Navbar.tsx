'use client'
import React, { useRef, useState, useEffect, useSyncExternalStore } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { createPortal } from "react-dom";
import Image from 'next/image';
import Logo from '../public/images/logo.svg'
import Link from 'next/link';
import { siteLink, useSiteBase } from '@/hooks/useSiteBase';
import { usePathname } from 'next/navigation';
import { Menu, X, ChevronDown, ShoppingBag, ArrowUpRight } from 'lucide-react';

const STORE_URL = 'https://store.gesaknust.com';

const noop = () => () => {};

const Navbar = () => {
  const siteBase = useSiteBase();
  const currentPath = usePathname()
  const [isOpen, setIsOpen] = useState(false);
  const [openSubmenu, setOpenSubmenu] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({
    left: 0,
    width: 0,
    opacity: 0,
  });

  useEffect(() => {
    setIsOpen(false);
    setOpenSubmenu(null);
  }, [currentPath]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setOpenSubmenu(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const leavingRef = useRef(false);
  const mounted = useSyncExternalStore(noop, () => true, () => false);

  useEffect(() => {
    if (!isOpen) return;
    const { body, documentElement: html } = document;
    const scrollY = window.scrollY;
    const saved = { html: html.style.overflow, body: body.style.cssText };
    leavingRef.current = false;
    html.style.overflow = 'hidden';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = '0';
    body.style.right = '0';
    body.style.width = '100%';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => {
      html.style.overflow = saved.html;
      body.style.cssText = saved.body;
      if (!leavingRef.current) window.scrollTo({ top: scrollY, behavior: 'instant' });
      document.removeEventListener('keydown', onKey);
    };
  }, [isOpen]);

  const leave = () => {
    leavingRef.current = true;
    setIsOpen(false);
  };

  const navItems = [
    { name: 'Home', link: '/' },
    {
      name: 'Academics',
      sublinks: [
        { name: 'Faculties', link: '/faculty' },
        { name: 'Departments', link: '/department' },
      ]
    },
    { name: 'GESA Blog', link: '/blog' },
    { name: 'Events', link: '/events' },
    { name: 'Executives', link: '/executives' },
    {
      name: 'Community',
      sublinks: [
        { name: 'Opportunities Hub', link: '/hubs' },
        { name: 'Clubs and Societies', link: '/clubs' },
      ]
    },
    { name: 'Gallery', link: '/gallery' },
    { name: 'Team', link: '/team' },
    { name: 'Contact Us', link: '/contact-us' },
  ]

  return (
    <div className='flex items-center justify-between md:px-page-x lg:py-page-y px-page-sx font-poppins max-w-360 mx-auto h-(--navbar-height) relative z-[999]'>
      <Link href={siteLink(siteBase, "/")}>
        <Image src={Logo} alt='logo' />
      </Link>
      <div className='hidden lg:flex items-center gap-3 xl:gap-4'>
        <ul
          onMouseLeave={() => {
            setPosition((pv) => ({
              ...pv,
              opacity: 0,
            }));
          }}
          className='flex items-center gap-1 xl:gap-2'
        >
          {navItems.map((nav, i) => {
            if (nav.sublinks) {
              const isSubActive = nav.sublinks.some(sub =>
                currentPath === sub.link || (sub.link !== '/' && currentPath?.startsWith(`${sub.link}/`))
              );
              const isExpanded = openSubmenu === nav.name;

              return (
                <Tab
                  key={i}
                  setPosition={setPosition}
                  onClick={() => setOpenSubmenu(isExpanded ? null : nav.name)}
                >
                  <div
                    className={`font-semibold cursor-pointer ${isSubActive ? 'bg-primary rounded-full' : ''} lg:px-3 xl:px-4 md:py-3 py-1.5 flex items-center gap-1 select-none whitespace-nowrap`}
                  >
                    {nav.name}
                    <ChevronDown
                      size={16}
                      className={`transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}
                    />
                  </div>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 10 }}
                        transition={{ duration: 0.2 }}
                        className="absolute top-full left-0 pt-2 z-50"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="bg-white border border-gray-100 shadow-2xl rounded-[1.5rem] p-2 min-w-[220px]">
                          {nav.sublinks.map((sub, si) => (
                            <Link
                              key={si}
                              href={siteLink(siteBase, sub.link)}
                              onClick={() => setOpenSubmenu(null)}
                              className={`block px-4 py-3 rounded-xl transition-all duration-300 ${currentPath === sub.link ? 'bg-primary/10 text-primary font-bold' : 'hover:bg-primary/5 text-gray-700 hover:text-primary'}`}
                            >
                              {sub.name}
                            </Link>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </Tab>
              );
            }

            const isActive = currentPath === nav.link ||
              (currentPath.startsWith('/blog/') && nav.link === '/blog') ||
              (nav.link !== '/' && currentPath?.startsWith(`${nav.link}/`));

            return (
              <Tab setPosition={setPosition} key={i}>
                <Link
                  href={siteLink(siteBase, nav.link!)}
                  className={`font-semibold ${isActive ? 'bg-primary rounded-full' : ''} lg:px-3 xl:px-4 md:py-3 py-1.5 whitespace-nowrap`}
                >
                  <span suppressHydrationWarning>{nav.name}</span>
                </Link>
              </Tab>
            )
          })}
          <Cursor position={position} />
        </ul>
        <a
          href={STORE_URL}
          className='group inline-flex shrink-0 items-center gap-2 rounded-full bg-[#252638] py-2 pl-2 pr-4 text-xs font-semibold uppercase text-white transition-all hover:-translate-y-0.5 hover:bg-black hover:shadow-lg hover:shadow-[#252638]/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary xl:py-2.5 xl:text-sm'
        >
          <span className='grid h-7 w-7 place-items-center rounded-full bg-primary text-[#252638] transition-transform group-hover:rotate-[-8deg] xl:h-8 xl:w-8'>
            <ShoppingBag size={16} strokeWidth={2.5} />
          </span>
          GESA Store
          <ArrowUpRight size={16} className='text-primary transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5' />
        </a>
      </div>

      <div className='lg:hidden'>
        <button
          type='button'
          aria-label='Open menu'
          aria-expanded={isOpen}
          onClick={() => setIsOpen(true)}
          className='grid place-items-center text-primary cursor-pointer'
        >
          <Menu strokeWidth={3} size={30} />
        </button>

        {mounted && createPortal(
        <AnimatePresence>
          {isOpen && (
            <motion.div
              key='mobile-menu'
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', ease: [0.32, 0.72, 0, 1], duration: 0.35 }}
              role='dialog'
              aria-modal='true'
              aria-label='Menu'
              className='fixed inset-0 z-[1000] flex h-dvh flex-col bg-white font-poppins'
            >
              <div className='flex shrink-0 items-center justify-between px-6 py-4'>
                <Link href={siteLink(siteBase, "/")} onClick={leave}>
                  <Image src={Logo} alt='logo' />
                </Link>
                <button
                  type='button'
                  aria-label='Close menu'
                  onClick={() => {
                    setIsOpen(false);
                    setOpenSubmenu(null);
                  }}
                  className='p-2 text-primary hover:bg-primary/10 cursor-pointer rounded-full transition duration-300'
                >
                  <X strokeWidth={3} size={28} />
                </button>
              </div>

              <nav className='min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-6 pb-6 [-webkit-overflow-scrolling:touch]'>
                <ul className="flex flex-col gap-2">
                  {navItems.map((nav, i) => (
                    <li key={i} className="flex flex-col">
                      {nav.sublinks ? (
                        <div className="flex flex-col">
                          <button
                            type='button'
                            aria-expanded={openSubmenu === nav.name}
                            onClick={() => setOpenSubmenu(openSubmenu === nav.name ? null : nav.name)}
                            className={`flex items-center justify-between w-full py-3 px-4 rounded-2xl font-bold text-lg transition-colors ${openSubmenu === nav.name ? 'bg-primary/10 text-primary' : 'text-gray-900 hover:bg-gray-50'}`}
                          >
                            {nav.name}
                            <ChevronDown
                              size={20}
                              className={`transition-transform duration-300 ${openSubmenu === nav.name ? 'rotate-180' : ''}`}
                            />
                          </button>

                          <AnimatePresence initial={false}>
                            {openSubmenu === nav.name && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: 'auto', opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.25, ease: 'easeOut' }}
                                className="overflow-hidden"
                              >
                                <div className="flex flex-col gap-2 mt-2 ml-4 border-l-2 border-primary/20 pl-4 py-2">
                                  {nav.sublinks.map((sub, si) => (
                                    <Link
                                      key={si}
                                      href={siteLink(siteBase, sub.link)}
                                      className={`block py-3 px-4 font-semibold text-base transition duration-300 rounded-xl ${currentPath === sub.link ? 'bg-primary text-white' : 'text-gray-600 hover:text-primary'}`}
                                      onClick={leave}
                                    >
                                      {sub.name}
                                    </Link>
                                  ))}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      ) : (
                        <Link
                          href={siteLink(siteBase, nav.link!)}
                          className={`block py-3 px-4 font-bold text-lg transition duration-300 rounded-2xl ${(currentPath === nav.link || (currentPath.startsWith('/blog/') && nav.link === '/blog'))
                            ? 'bg-primary text-white'
                            : 'text-gray-900 hover:bg-primary/5'
                            }`}
                          onClick={leave}
                        >
                          {nav.name}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </nav>

              <div className='shrink-0 border-t border-gray-100 bg-white px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]'>
                <a
                  href={STORE_URL}
                  onClick={leave}
                  className='group flex items-center gap-4 rounded-3xl bg-[#252638] p-4 text-white transition-colors hover:bg-black'
                >
                  <span className='grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-primary text-[#252638]'>
                    <ShoppingBag size={22} strokeWidth={2.5} />
                  </span>
                  <span className='min-w-0 flex-1'>
                    <span className='block text-lg font-bold uppercase tracking-wide'>GESA Store</span>
                    <span className='block text-sm text-white/60'>The students&apos; store</span>
                  </span>
                  <ArrowUpRight size={22} className='shrink-0 text-primary transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5' />
                </a>
              </div>
            </motion.div>
          )}
        </AnimatePresence>,
          document.body
        )}
      </div>
    </div>
  )
}

export default Navbar;

interface Position {
  left: number;
  width: number;
  opacity: number;
}

interface TabProps {
  children: React.ReactNode;
  setPosition: React.Dispatch<React.SetStateAction<Position>>;
  onClick?: () => void;
}

const Tab = ({ children, setPosition, onClick = () => { } }: TabProps) => {
  const ref = useRef<HTMLLIElement>(null);

  return (
    <li
      ref={ref}
      onClick={onClick}
      onMouseEnter={() => {
        if (!ref?.current) return;

        const { width } = ref.current.getBoundingClientRect();

        setPosition({
          left: ref.current.offsetLeft,
          width,
          opacity: 1,
        });
      }}
      className="relative z-10 block cursor-pointer text-xs uppercase text-black xl:text-sm"
    >
      {children}
    </li>
  );
};

const Cursor = ({ position }: { position: Position }) => {
  return (
    <motion.li
      animate={{
        ...position,
      }}
      className="absolute z-0 h-7 rounded-full bg-primary md:h-12"
    />
  );
};