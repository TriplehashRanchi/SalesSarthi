'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Modal } from '@mantine/core';
import {
    IconCar, IconHome2, IconSchool, IconBuildingStore, IconUser, IconBuildingEstate, IconCrown, IconLock, IconArrowRight,
    IconCoins, IconPlant2, IconChartBar, IconStack2, IconChartLine, IconTopologyRing, IconUserCog,
} from '@tabler/icons-react';

// Dummy "Elite" pages: every card is locked until the account is enrolled. No real data is read or sent.
const PAGES = {
    credit: {
        title: 'Credit Solutions',
        sub: 'Explore financing solutions for your customers.',
        bannerA: 'Expand your ',
        bannerB: 'Financial Advisory Business',
        bannerSub: 'Unlock access to credit solutions and strategic partnerships with the Elite 1% Club.',
        unlock: 'Unlock Elite Credit Solutions',
        cards: [
            { icon: IconCar, name: 'Auto Loan', text: 'Vehicle purchase & refinancing' },
            { icon: IconHome2, name: 'Home Loan', text: 'Home purchase & balance transfer' },
            { icon: IconSchool, name: 'Education Loan', text: 'Higher education financing' },
            { icon: IconBuildingStore, name: 'Business Loan', text: 'Business funding requirements' },
            { icon: IconUser, name: 'Personal Loan', text: 'Personal financing needs' },
            { icon: IconBuildingEstate, name: 'Loan Against Property', text: 'Property-backed financing' },
        ],
    },
    wealth: {
        title: 'Wealth Solutions',
        sub: 'Explore advanced investment and portfolio capabilities.',
        bannerA: 'Expand your ',
        bannerB: 'Wealth Advisory Capabilities',
        bannerSub: 'Explore new investment verticals through the Elite 1% Club.',
        unlock: 'Unlock Elite Wealth Solutions',
        cards: [
            { icon: IconCoins, name: 'AUM & Portfolio Insights', text: 'Track authorised client assets' },
            { icon: IconPlant2, name: 'SIF', text: 'Specialized Investment Funds' },
            { icon: IconUserCog, name: 'PMS', text: 'Portfolio Management Services' },
            { icon: IconStack2, name: 'AIF', text: 'Alternative Investment Funds' },
            { icon: IconChartBar, name: 'Equities', text: 'Equity investment services' },
            { icon: IconTopologyRing, name: 'Alternative Investments', text: 'Other eligible investment opportunities' },
        ],
    },
};

const CONTACT = 'To know more, contact Amit Sharma or Yogendra Malik.';
const GOLD_BUTTON = 'rounded-xl bg-gradient-to-b from-[#f7d67a] to-[#d9a62e] text-sm font-bold text-[#3b2a04] shadow-[0_6px_16px_-6px_rgba(201,148,30,0.7)] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2';

// Gold ribbon on the right side of the banner
function Ribbon() {
    return (
        <svg className="pointer-events-none absolute inset-y-0 right-0 h-full w-2/3 opacity-30 sm:w-1/2 sm:opacity-100" viewBox="0 0 500 200" preserveAspectRatio="none" aria-hidden="true">
            <defs>
                <linearGradient id="eliteGold" x1="0" y1="1" x2="1" y2="0">
                    <stop offset="0" stopColor="#b7841f" stopOpacity="0" />
                    <stop offset="0.55" stopColor="#e3b64a" />
                    <stop offset="1" stopColor="#fbe7a6" />
                </linearGradient>
            </defs>
            <path d="M120 200 C 300 180, 390 110, 500 0 L 500 62 C 430 135, 330 185, 120 200 Z" fill="url(#eliteGold)" />
            <path d="M200 200 C 350 180, 430 135, 500 82 L 500 118 C 430 165, 340 195, 200 200 Z" fill="url(#eliteGold)" opacity="0.55" />
            <path d="M60 200 C 260 170, 370 90, 462 0" fill="none" stroke="url(#eliteGold)" strokeWidth="1.5" />
        </svg>
    );
}

// Crown inside a laurel wreath
function Emblem() {
    const leaves = [[30, 78, 55], [18, 64, 30], [14, 48, 5], [18, 32, -20], [28, 19, -45]];
    return (
        <svg viewBox="0 0 100 100" className="hidden h-24 w-24 shrink-0 text-[#e9bf55] md:block" fill="currentColor" aria-hidden="true">
            {leaves.map(([x, y, r]) => (
                <g key={y}>
                    <ellipse cx={x} cy={y} rx="3.6" ry="8" transform={`rotate(${r - 90} ${x} ${y})`} />
                    <ellipse cx={100 - x} cy={y} rx="3.6" ry="8" transform={`rotate(${90 - r} ${100 - x} ${y})`} />
                </g>
            ))}
            <path d="M32 62 L28 38 L41 49 L50 30 L59 49 L72 38 L68 62 Z" />
            <rect x="32" y="66" width="36" height="6" rx="2" />
        </svg>
    );
}

export default function EliteSolutions({ kind = 'credit', customersHref = '/customers' }) {
    const p = PAGES[kind] || PAGES.credit;
    const [popup, setPopup] = useState(null);
    const openCard = (card) => setPopup({ title: card.name, icon: card.icon, text: `${card.text}. This is an Elite feature and your account is not enrolled yet.` });
    const openRequest = () => setPopup({ title: 'Elite access', icon: IconCrown, text: 'Online access requests are not open yet.' });
    const PopupIcon = popup?.icon;

    return (
        <div className="min-w-0 pb-2">
            <nav className="mb-2 text-sm text-gray-500" aria-label="Breadcrumb">
                <Link href={customersHref} className="text-primary hover:underline">Customers</Link>
                <span className="mx-2 text-gray-400">/</span>
                <span className="text-gray-800 dark:text-white-light">{p.title}</span>
            </nav>
            <div className="flex flex-wrap items-center gap-2 sm:gap-4">
                <h1 className="text-2xl font-extrabold tracking-tight text-[#0b1f47] dark:text-white-light sm:text-3xl">{p.title}</h1>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#e3bd5c] bg-gradient-to-b from-[#fff6da] to-[#fbe7ab] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#7a5606]">
                    <IconCrown size={14} /> Elite exclusive
                </span>
            </div>
            <p className="mb-4 mt-1 text-sm text-gray-500 sm:text-base">{p.sub}</p>

            <div className="relative mb-5 overflow-hidden rounded-2xl bg-gradient-to-br from-[#071a3d] via-[#0d2c62] to-[#123f86] shadow-lg">
                <Ribbon />
                <div className="relative flex items-center gap-5 px-5 py-6 sm:px-8 sm:py-8">
                    <Emblem />
                    <div className="min-w-0 max-w-2xl md:border-l md:border-white/20 md:pl-6">
                        <h2 className="text-xl font-bold leading-snug text-white sm:text-2xl xl:text-3xl">{p.bannerA}<span className="text-[#f2cc66]">{p.bannerB}</span></h2>
                        <p className="mt-2 text-sm text-blue-100 sm:text-base">{p.bannerSub}</p>
                    </div>
                </div>
            </div>

            <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
                {p.cards.map((card) => {
                    const Icon = card.icon;
                    return (
                        <button key={card.name} type="button" onClick={() => openCard(card)}
                            className="relative flex min-w-0 items-start gap-3 rounded-2xl border border-gray-200/80 bg-white p-4 text-left shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 dark:border-[#1b2e4b] dark:bg-[#0e1726] sm:p-5">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#eaf1ff] text-[#1a4fb4] dark:bg-[#1b2e4b] dark:text-blue-300">
                                <Icon size={26} stroke={1.6} />
                            </span>
                            <span className="flex min-w-0 flex-1 flex-col self-stretch">
                                <span className="pr-8 text-base font-bold leading-tight text-[#0b1f47] dark:text-white-light">{card.name}</span>
                                <span className="mt-1 text-sm text-gray-500">{card.text}</span>
                                <span className="mt-auto inline-flex items-center gap-1 pt-3 text-sm font-semibold text-primary">
                                    Explore solution <IconArrowRight size={16} />
                                </span>
                            </span>
                            <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#fdf1cd] text-[#b7841f] dark:bg-amber-500/15">
                                <IconLock size={15} stroke={2} />
                            </span>
                        </button>
                    );
                })}
            </div>

            <div className="relative overflow-hidden rounded-2xl border border-[#e3bd5c] bg-gradient-to-r from-[#fffdf6] to-[#fff4d3] p-5 dark:from-[#0e1726] dark:to-[#1f1a0d] sm:p-6">
                <IconCrown size={150} stroke={0.8} className="pointer-events-none absolute -right-6 -top-8 rotate-12 text-[#e3bd5c]/25" />
                <div className="relative flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="flex min-w-0 items-start gap-4 sm:items-center">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#f7d67a] to-[#d9a62e] text-white shadow-md sm:h-14 sm:w-14">
                            <IconCrown size={28} stroke={1.8} />
                        </span>
                        <div className="min-w-0">
                            <h3 className="text-lg font-bold text-[#0b1f47] dark:text-white-light sm:text-xl">{p.unlock}</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400">This feature is exclusive to eligible Elite members. {CONTACT}</p>
                        </div>
                    </div>
                    <button type="button" onClick={openRequest} className={`${GOLD_BUTTON} w-full shrink-0 px-7 py-3 md:w-auto`}>Request Elite Access</button>
                </div>
            </div>

            <Modal opened={!!popup} onClose={() => setPopup(null)} title={popup?.title} centered size="sm">
                <div className="text-center">
                    <span className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-[#fdf1cd] text-[#b7841f]">
                        {PopupIcon && <PopupIcon size={32} stroke={1.6} />}
                    </span>
                    <p className="text-sm text-gray-700 dark:text-gray-300">{popup?.text}</p>
                    <p className="mt-2 text-sm font-semibold text-[#0b1f47] dark:text-white-light">{CONTACT}</p>
                    <button type="button" onClick={() => setPopup(null)} className={`${GOLD_BUTTON} mt-5 w-full py-2.5`}>Okay</button>
                </div>
            </Modal>
        </div>
    );
}
