'use client';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Check, Link2, Share2 } from 'lucide-react';

interface ShareBarProps {
    url: string;
    title: string;
    text?: string;
    tone?: 'light' | 'dark';
}

const Glyph = ({ d, viewBox = '0 0 24 24' }: { d: string; viewBox?: string }) => (
    <svg viewBox={viewBox} aria-hidden className="h-4 w-4" fill="currentColor">
        <path d={d} />
    </svg>
);

const WHATSAPP =
    'M11.9 2.05C10.6 0.75 8.85 0.05 7 0.05C3.2 0.05 0.1 3.15 0.1 6.95C0.1 8.15 0.4 9.35 1 10.35L0 14L3.7 13.05C4.65 13.6 5.8 13.9 7 13.9C10.8 13.9 13.9 10.8 13.9 7C13.9 5.15 13.25 3.4 11.9 2.05ZM7 12.7C5.95 12.7 4.9 12.4 4 11.85L3.8 11.7L1.65 12.25L2.2 10.15L2.05 9.9C1.4 8.95 1.1 7.95 1.1 6.95C1.1 3.7 3.75 1.05 7 1.05C8.6 1.05 10.1 1.65 11.25 2.75C12.4 3.85 13 5.4 13 7C13 10.25 10.25 12.7 7 12.7ZM10.2 8.4C10.05 8.3 9.3 7.95 9.15 7.9C9 7.85 8.9 7.8 8.8 8C8.7 8.2 8.45 8.5 8.35 8.6C8.25 8.7 8.15 8.75 8 8.65C7.85 8.55 7.35 8.4 6.75 7.85C6.3 7.4 6 6.85 5.9 6.7C5.8 6.55 5.9 6.45 6 6.35C6.1 6.25 6.2 6.1 6.3 6C6.4 5.9 6.45 5.8 6.5 5.7C6.55 5.6 6.5 5.5 6.45 5.4C6.4 5.3 6 4.55 5.85 4.2C5.7 3.85 5.55 3.9 5.45 3.9H5.15C5.05 3.9 4.9 3.95 4.75 4.1C4.6 4.25 4.2 4.6 4.2 5.35C4.2 6.1 4.75 6.8 4.85 6.9C4.95 7 6 8.7 7.6 9.35C8 9.5 8.3 9.6 8.55 9.65C8.95 9.8 9.3 9.75 9.6 9.7C9.9 9.65 10.5 9.35 10.65 9C10.8 8.65 10.8 8.35 10.75 8.3C10.7 8.25 10.35 8.5 10.2 8.4Z';
const X_LOGO =
    'M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z';
const FACEBOOK =
    'M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z';
const LINKEDIN =
    'M2.7344 12.2227H0.191431V4.04688H2.7344V12.2227ZM1.44924 2.95312C0.656274 2.95312 2.43187e-05 2.26953 2.43187e-05 1.44922C2.43187e-05 0.65625 0.656274 0 1.44924 0C2.26956 0 2.92581 0.65625 2.92581 1.44922C2.92581 2.26953 2.26956 2.95312 1.44924 2.95312ZM12.2227 12.2227H9.70706V8.25781C9.70706 7.30078 9.67971 6.09766 8.36721 6.09766C7.05471 6.09766 6.86331 7.10938 6.86331 8.17578V12.2227H4.32034V4.04688H6.75393V5.16797H6.78127C7.13674 4.53906 7.95706 3.85547 9.18752 3.85547C11.7578 3.85547 12.25 5.55078 12.25 7.73828V12.2227H12.2227Z';

const subscribe = () => () => undefined;
const nativeShare = () => typeof navigator.share === 'function';
const noNativeShare = () => false;

const ShareBar = ({ url, title, text, tone = 'light' }: ShareBarProps) => {
    const canShare = useSyncExternalStore(subscribe, nativeShare, noNativeShare);
    const [copied, setCopied] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

    useEffect(
        () => () => {
            if (timer.current) clearTimeout(timer.current);
        },
        []
    );

    const message = text ? `${title}: ${text}` : title;
    const encodedUrl = encodeURIComponent(url);

    const targets = [
        { label: 'WhatsApp', href: `https://wa.me/?text=${encodeURIComponent(`${message}\n${url}`)}`, icon: <Glyph d={WHATSAPP} viewBox="0 0 14 14" /> },
        { label: 'X', href: `https://x.com/intent/post?text=${encodeURIComponent(title)}&url=${encodedUrl}`, icon: <Glyph d={X_LOGO} /> },
        { label: 'Facebook', href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`, icon: <Glyph d={FACEBOOK} /> },
        { label: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`, icon: <Glyph d={LINKEDIN} viewBox="0 0 12.5 12.5" /> },
    ];

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(url);
        } catch {
            const field = document.createElement('textarea');
            field.value = url;
            field.setAttribute('readonly', '');
            field.style.position = 'fixed';
            field.style.opacity = '0';
            document.body.appendChild(field);
            field.select();
            document.execCommand('copy');
            field.remove();
        }
        setCopied(true);
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(() => setCopied(false), 2200);
    };

    const share = async () => {
        try {
            await navigator.share({ title, text: text ?? title, url });
        } catch (error) {
            if ((error as DOMException)?.name !== 'AbortError') copy();
        }
    };

    const dark = tone === 'dark';
    const round = `grid h-10 w-10 place-items-center rounded-full border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFBE00] ${
        dark
            ? 'border-white/15 text-white/80 hover:border-[#FFBE00] hover:bg-[#FFBE00] hover:text-[#252638]'
            : 'border-gray-200 text-gray-600 hover:border-[#252638] hover:bg-[#252638] hover:text-white'
    }`;

    return (
        <div className="flex flex-wrap items-center justify-center gap-2">
            {canShare && (
                <button
                    type="button"
                    onClick={share}
                    className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full bg-[#FFBE00] px-4 text-sm font-semibold text-[#252638] transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#252638]"
                >
                    <Share2 className="h-4 w-4" />
                    Share
                </button>
            )}
            {targets.map((target) => (
                <a
                    key={target.label}
                    href={target.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Share on ${target.label}`}
                    title={`Share on ${target.label}`}
                    className={round}
                >
                    {target.icon}
                </a>
            ))}
            <button
                type="button"
                onClick={copy}
                aria-label="Copy link"
                title="Copy link"
                className={`${round} cursor-pointer ${copied ? (dark ? '!border-[#FFBE00] !text-[#FFBE00]' : '!border-emerald-600 !text-emerald-700') : ''}`}
            >
                {copied ? <Check className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
            </button>
            <span role="status" aria-live="polite" className={`text-sm ${dark ? 'text-[#FFBE00]' : 'text-emerald-700'} ${copied ? 'opacity-100' : 'opacity-0'} transition-opacity`}>
                {copied ? 'Link copied' : ''}
            </span>
        </div>
    );
};

export default ShareBar;
