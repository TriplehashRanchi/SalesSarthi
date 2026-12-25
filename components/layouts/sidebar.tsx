'use client';
import PerfectScrollbar from 'react-perfect-scrollbar';
import { useDispatch, useSelector } from 'react-redux';
import { useAuth } from '@/context/AuthContext';
import Link from 'next/link';
import { toggleSidebar } from '@/store/themeConfigSlice';
import AnimateHeight from 'react-animate-height';
import { IRootState } from '@/store';
import { useState, useEffect, useMemo } from 'react';
import IconCaretsDown from '@/components/icon/icon-carets-down';
import IconMenuDashboard from '@/components/icon/menu/icon-menu-dashboard';
import IconCaretDown from '@/components/icon/icon-caret-down';
import IconMenuCharts from '@/components/icon/menu/icon-menu-charts';
import IconMenuWidgets from '@/components/icon/menu/icon-menu-widgets';
import IconMenuFontIcons from '@/components/icon/menu/icon-menu-font-icons';
import IconMenuDragAndDrop from '@/components/icon/menu/icon-menu-drag-and-drop';
import IconMenuTables from '@/components/icon/menu/icon-menu-tables';
import IconMenuDatatables from '@/components/icon/menu/icon-menu-datatables';
import IconMenuForms from '@/components/icon/menu/icon-menu-forms';
import IconMenuUsers from '@/components/icon/menu/icon-menu-users';
import IconMenuPages from '@/components/icon/menu/icon-menu-pages';
import IconMenuAuthentication from '@/components/icon/menu/icon-menu-authentication';
import IconMenuDocumentation from '@/components/icon/menu/icon-menu-documentation';
import {
    IconAi,
    IconAngle,
    IconBrandFacebook,
    IconBrandFunimation,
    IconBrandVisualStudio,
    IconBrandWhatsappFilled,
    IconBuildingBank,
    IconCoins,
    IconCrown,
    IconCubeSend,
    IconCursorText,
    IconForms,
    IconHistory,
    IconLeafOff,
    IconReport,
    IconMessageChatbot,
    IconSettings,
    IconSpherePlus,
    IconUserCheck,
} from '@tabler/icons-react';
import { usePathname, useRouter } from 'next/navigation';
import { getTranslation } from '@/i18n';
import IconLaptop from '../icon/icon-laptop';
import IconNotes from '../icon/icon-notes';
import IconPlusCircle from '../icon/icon-plus-circle';
import IconUsers from '../icon/icon-users';
import IconListCheck from '../icon/icon-list-check';
import IconUserPlus from '../icon/icon-user-plus';
import IconTrendingUp from '../icon/icon-trending-up';
import IconBell from '../icon/icon-bell';
import IconMail from '../icon/icon-mail';
import IconLogout from '../icon/icon-logout';
import { getAuth, signOut } from 'firebase/auth';
import axios from 'axios';
import { Building2, CalculatorIcon, ChartCandlestick } from 'lucide-react';
import DelphiFloatingLauncher from '@/components/common/DelphiFloatingLauncher';

interface Banner {
    created_at: string;
    // add any additional fields if needed
}
const Sidebar = () => {
    const dispatch = useDispatch();
    const { t } = getTranslation();
    const pathname = usePathname();
    const [currentMenu, setCurrentMenu] = useState<string>('');
    const [errorSubMenu, setErrorSubMenu] = useState(false);
    const themeConfig = useSelector((state: IRootState) => state.themeConfig);
    const semidark = useSelector((state: IRootState) => state.themeConfig.semidark);
    const [todayBannerCount, setTodayBannerCount] = useState(0);

    const auth = useAuth();
    const profile = auth?.profile;
    const addOnSet = useMemo(() => new Set(profile?.add_ons || []), [profile?.add_ons]);
    const hasFinancial = addOnSet.has('FINANCIAL_KUNDLI');
    const hasBusiness = addOnSet.has('BUSINESS_KUNDLI');
    const hasRag = addOnSet.has('RAG_DASHBOARD');

    const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

    useEffect(() => {
        const fetchTodayCount = async () => {
            try {
                const { data } = await axios.get<Banner[]>(`${API_URL}/api/banners`);
                const today = new Date().toISOString().split('T')[0];

                const todays = data.filter((b: Banner) => {
                    const created = new Date(b.created_at).toISOString().split('T')[0];
                    return created === today;
                });

                setTodayBannerCount(todays.length);
            } catch (error) {
                console.log('Banner count fetch error:', error);
            }
        };

        fetchTodayCount();
    }, []);
    const toggleMenu = (value: string) => {
        setCurrentMenu((oldValue) => {
            return oldValue === value ? '' : value;
        });
    };

    

    useEffect(() => {
        const selector = document.querySelector('.sidebar ul a[href="' + window.location.pathname + '"]');
        if (selector) {
            selector.classList.add('active');
            const ul: any = selector.closest('ul.sub-menu');
            if (ul) {
                let ele: any = ul.closest('li.menu').querySelectorAll('.nav-link') || [];
                if (ele.length) {
                    ele = ele[0];
                    setTimeout(() => {
                        ele.click();
                    });
                }
            }
        }
    }, []);

    useEffect(() => {
        setActiveRoute();
        if (window.innerWidth < 1024 && themeConfig.sidebar) {
            dispatch(toggleSidebar());
        }
    }, [pathname]);

    const setActiveRoute = () => {
        let allLinks = document.querySelectorAll('.sidebar ul a.active');
        for (let i = 0; i < allLinks.length; i++) {
            const element = allLinks[i];
            element?.classList.remove('active');
        }
        const selector = document.querySelector('.sidebar ul a[href="' + window.location.pathname + '"]');
        selector?.classList.add('active');
    };

    return (
        <div className={semidark ? 'dark' : ''}>
            <nav
                className={`sidebar fixed bottom-0 top-0 z-50 h-full min-h-screen w-[260px] shadow-[5px_0_25px_0_rgba(94,92,154,0.1)] transition-all duration-300 ${pathname === '/dashboard' ? 'hidden lg:block' : ''} ${semidark ? 'text-white-dark' : ''}`}
            >
                <div className="h-full bg-white dark:bg-black">
                    <div className="flex items-center justify-between px-4 py-3">
                        <Link href="/dashboard" className="main-logo flex shrink-0 items-center">
                            <img className="ml-[5px] w-8 flex-none" src="/assets/images/logox.png" alt="logo" />
                            <span className="align-middle font-righteous text-2xl  ltr:ml-1.5 rtl:mr-1.5 dark:text-white-light lg:inline">DG Saarthi</span>
                        </Link>

                        <button
                            type="button"
                            className="collapse-icon flex h-8 w-8 items-center rounded-full transition duration-300 hover:bg-gray-500/10 rtl:rotate-180 dark:text-white-light dark:hover:bg-dark-light/10"
                            onClick={() => dispatch(toggleSidebar())}
                        >
                            <IconCaretsDown className="m-auto rotate-90" />
                        </button>
                    </div>
                    <PerfectScrollbar className="relative h-[calc(100vh-80px)]">
                        <ul className="relative space-y-0.5 p-4 py-0  font-semibold pb-28 sm:pb-0">
                            <li className="menu nav-item">
                                <button type="button" className={`${currentMenu === 'dashboard' ? 'active' : ''} nav-link group w-full`} onClick={() => toggleMenu('dashboard')}>
                                    <Link href={'/dashboard'} className="flex items-center">
                                        <IconMenuDashboard className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('dashboard')}</span>
                                    </Link>

                                    {/* <div className={currentMenu !== 'dashboard' ? '-rotate-90 rtl:rotate-90' : ''}>
                                        <IconCaretDown />
                                    </div> */}
                                </button>

                                {/* <AnimateHeight duration={300} height={currentMenu === 'dashboard' ? 'auto' : 0}>
                                    <ul className="sub-menu text-gray-500">
                                        <li>
                                            <Link href="/">{t('sales')}</Link>
                                        </li>
                                        <li>
                                            <Link href="/analytics">{t('analytics')}</Link>
                                        </li>
                                        <li>
                                            <Link href="/finance">{t('finance')}</Link>
                                        </li>
                                        {/* <li>
                                            <Link href="/crypto">{t('crypto')}</Link>
                                        </li> 
                                    </ul>
                                </AnimateHeight> */}
                            </li>

                            <li className="menu nav-item">
                                <Link href="/ask-saarthi">
                                    <div className="flex items-center">
                                        <IconMessageChatbot className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Ask Saarthi AI')}</span>
                                    </div>
                                </Link>
                            </li>

                            <li className="menu nav-item">
                                <button type="button" className={`${currentMenu === 'customer_tab' ? 'active' : ''} nav-link group w-full`} onClick={() => toggleMenu('customer_tab')}>
                                    <div className="flex items-center">
                                        <IconUserCheck className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Leads')}</span>
                                    </div>

                                    <div className={currentMenu !== 'automation' ? '-rotate-90 rtl:rotate-90' : ''}>
                                        <IconCaretDown />
                                    </div>
                                </button>

                                <AnimateHeight duration={300} height={currentMenu === 'customer_tab' ? 'auto' : 0}>
                                    <ul className="sub-menu text-gray-500">
                                        <li>
                                            <Link href="/addlead">{t('Add Leads')}</Link>
                                        </li>

                                        <li>
                                            <Link href="/leadtable">{t('All leads')}</Link>
                                        </li>

                                        {/* <li>
                                                    <Link href="/customers">{t('Clients')}</Link>
                                                </li> */}
                                    </ul>
                                </AnimateHeight>
                            </li>

                            <li className="menu nav-item">
                                <button type="button" className={`${currentMenu === 'lead' ? 'active' : ''} nav-link group w-full`} onClick={() => toggleMenu('lead')}>
                                    <div className="flex items-center">
                                        <IconListCheck className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Leads Source')}</span>
                                    </div>

                                    <div className={currentMenu !== 'lead' ? '-rotate-90 rtl:rotate-90' : ''}>
                                        <IconCaretDown />
                                    </div>
                                </button>

                                <AnimateHeight duration={300} height={currentMenu === 'lead' ? 'auto' : 0}>
                                    <ul className="sub-menu text-gray-500">
                                        <li>
                                            <Link href="/facebook-leads">{t('Facebook Leads')}</Link>
                                        </li>

                                        <li>
                                            <Link href="/webhook">{t('Lead Form')}</Link>
                                        </li>
                                    </ul>
                                </AnimateHeight>
                            </li>

                            <li className="menu nav-item">
                                <button type="button" className={`${currentMenu === 'customers' ? 'active' : ''} nav-link group w-full`} onClick={() => toggleMenu('customers')}>
                                    <div className="flex items-center">
                                        <IconSpherePlus className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Customers')}</span>
                                    </div>

                                    <div className={currentMenu !== 'customers' ? '-rotate-90 rtl:rotate-90' : ''}>
                                        <IconCaretDown />
                                    </div>
                                </button>

                                <AnimateHeight duration={300} height={currentMenu === 'customers' ? 'auto' : 0}>
                                    <ul className="sub-menu text-gray-500">
                                        <li>
                                            <Link href="/customers">{t('Customers')}</Link>
                                        </li>

                                        <li>
                                            <Link href="/opportunities">{t('My Opportunities')}</Link>
                                        </li>

                                        <li>
                                            <Link href="/renewals">{t('Renewals')}</Link>
                                        </li>
                                    </ul>
                                </AnimateHeight>
                            </li>


                            <li className="menu nav-item">
                                <Link href="/credit-solutions">
                                    <div className="flex items-center">
                                        <IconBuildingBank className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Credit Solutions')}</span>
                                        <IconCrown size={16} className="ml-2 shrink-0 text-amber-500" />
                                    </div>
                                </Link>
                            </li>

                            <li className="menu nav-item">
                                <Link href="/wealth-solutions">
                                    <div className="flex items-center">
                                        <IconCoins className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Wealth Solutions')}</span>
                                        <IconCrown size={16} className="ml-2 shrink-0 text-amber-500" />
                                    </div>
                                </Link>
                            </li>

                            {/* <li className="menu nav-item">
                                <Link href="/fhclog">
                                    <div className="flex items-center">
                                        <IconHistory className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Health Check Logs')}</span>
                                    </div>
                                </Link>
                            </li>

                            <li className="menu nav-item">
                                <Link href="/fincalc">
                                    <div className="flex items-center">
                                        <IconMenuCharts className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Fin Health Calculator')}</span>
                                    </div>
                                </Link>
                            </li> */}
                              <li className="menu nav-item">
                                <button type="button" className={`${currentMenu === 'healthcalculator' ? 'active' : ''} nav-link group w-full`} onClick={() => toggleMenu('healthcalculator')}>
                                    <div className="flex items-center">
                                        <CalculatorIcon className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Health Calculator')}</span>
                                    </div>

                                    <div className={currentMenu !== 'healthcalculator' ? '-rotate-90 rtl:rotate-90' : ''}>
                                        <IconCaretDown />
                                    </div>
                                </button>

                                <AnimateHeight duration={300} height={currentMenu === 'healthcalculator' ? 'auto' : 0}>
                                    <ul className="sub-menu text-gray-500">
                                        <li>
                                            <Link href="/fincalc">{t('Financial Health Calc')}</Link>
                                        </li>
                                        <li>
                                            <Link href="/fhclog">{t('History')}</Link>
                                        </li>
                                        <li>
                                            <Link href="/proposals">{t('Proposals')}</Link>
                                        </li>
                                    </ul>
                                </AnimateHeight>
                            </li>

                              {hasFinancial && (
                            <li className="menu nav-item">
                                <button type="button" className={`${currentMenu === 'financial' ? 'active' : ''} nav-link group w-full`} onClick={() => toggleMenu('financial')}>
                                    <div className="flex items-center">
                                        <ChartCandlestick className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Financial Kundli')}</span>
                                    </div>

                                    <div className={currentMenu !== 'financial' ? '-rotate-90 rtl:rotate-90' : ''}>
                                        <IconCaretDown />
                                    </div>
                                </button>

                                <AnimateHeight duration={300} height={currentMenu === 'financial' ? 'auto' : 0}>
                                    <ul className="sub-menu text-gray-500">
                                        <li>
                                            <Link href="/financial-kundli">{t('Financial Kundli')}</Link>
                                        </li>
                                        <li>
                                            <Link href="/financehistory">{t('History')}</Link>
                                        </li>
                                        <li>
                                            <Link href="/proposals">{t('Proposals')}</Link>
                                        </li>
                                    </ul>
                                </AnimateHeight>
                            </li>
                            )}

                            {hasBusiness && (
                             <li className="menu nav-item">
                                <button type="button" className={`${currentMenu === 'business' ? 'active' : ''} nav-link group w-full`} onClick={() => toggleMenu('business')}>
                                    <div className="flex items-center">
                                        <Building2 className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Business Kundli')}</span>
                                    </div>

                                    <div className={currentMenu !== 'business' ? '-rotate-90 rtl:rotate-90' : ''}>
                                        <IconCaretDown />
                                    </div>
                                </button>

                                <AnimateHeight duration={300} height={currentMenu === 'business' ? 'auto' : 0}>
                                    <ul className="sub-menu text-gray-500">
                                        <li>
                                            <Link href="/business-kundli">{t('Business Kundli')}</Link>
                                        </li>
                                        <li>
                                            <Link href="/history">{t('History')}</Link>
                                        </li>
                                    </ul>
                                </AnimateHeight>
                            </li>
                            )}

                            {hasRag && (
                            <li className="menu  nav-item">
                                <button type="button" className={`${currentMenu === 'agents' ? 'active' : ''} nav-link group w-full`} onClick={() => toggleMenu('agents')}>
                                    <div className="flex items-center">
                                        <IconAngle className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Rag')}</span>
                                    </div>

                                    <div className={currentMenu !== 'agents' ? '-rotate-90 rtl:rotate-90' : ''}>
                                        <IconCaretDown />
                                    </div>
                                </button>

                                <AnimateHeight duration={300} height={currentMenu === 'agents' ? 'auto' : 0}>
                                    <ul className="sub-menu text-gray-500">
                                        <li>
                                            <Link href="/agentDashboard">{t('Agent Dashboard')}</Link>
                                        </li>
                                        <li>
                                            <Link href="/assessment">{t('Assessment')}</Link>
                                        </li>
                                    </ul>
                                </AnimateHeight>
                            </li>
                            )}

                            <li className="menu nav-item">
                                <Link href="/appointments">
                                    <div className="flex items-center">
                                        <IconNotes className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Appointments')}</span>
                                    </div>
                                </Link>
                            </li>

                            <li className="menu nav-item">
                                <Link href="/followups">
                                    <div className="flex items-center">
                                        <IconHistory className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Follow Ups')}</span>
                                    </div>
                                </Link>
                            </li>

                            <li className="menu nav-item">
                                <Link href="/reminders">
                                    <div className="flex items-center">
                                        <IconBell className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Reminders')}</span>
                                    </div>
                                </Link>
                            </li>

                            <li className="menu nav-item">
                                <Link href="/adduser">
                                    <div className="flex items-center">
                                        <IconPlusCircle className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Team creation')}</span>
                                    </div>
                                </Link>
                            </li>
                            <li className="menu nav-item">
                                <Link href="/view-user">
                                    <div className="flex items-center">
                                        <IconUsers className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('My Team')}</span>
                                    </div>
                                </Link>
                            </li>

                            <li className="menu nav-item">
                                <button type="button" className={`${currentMenu === 'automation' ? 'active' : ''} nav-link group w-full`} onClick={() => toggleMenu('automation')}>
                                    <div className="flex items-center">
                                        <IconAi className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('automation')}</span>
                                    </div>

                                    <div className={currentMenu !== 'automation' ? '-rotate-90 rtl:rotate-90' : ''}>
                                        <IconCaretDown />
                                    </div>
                                </button>

                                <AnimateHeight duration={300} height={currentMenu === 'automation' ? 'auto' : 0}>
                                    <ul className="sub-menu text-gray-500">
                                        <li>
                                            <Link href="/automation">{t('WhatsApp')}</Link>
                                        </li>
                                        <li>
                                            <Link href="/emails">{t('Email')}</Link>
                                        </li>
                                        <li>
                                            <Link href="/message-templates">{t('Message Templates')}</Link>
                                        </li>
                                    </ul>
                                </AnimateHeight>
                            </li>

                            

                            {/* <li className="menu nav-item">
                                <Link href="/reports">
                                    <div className="flex items-center">
                                        <IconReport className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Report')}</span>
                                    </div>
                                </Link>
                            </li> */}
                            <li className="menu nav-item">
                                {/* DROPDOWN BUTTON */}
                                <button type="button" className={`${currentMenu === 'banner' ? 'active' : ''} nav-link group w-full`} onClick={() => toggleMenu('banner')}>
                                    <div className="flex items-center relative w-full">
                                        <IconLaptop className="shrink-0 group-hover:!text-primary" />

                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Banner Maker')}</span>

                                        {/* ---- Today Banner Count Badge ---- */}
                                        {todayBannerCount > 0 && (
                                            <span
                                                className="
                        absolute
                        right-8
                        top-1/2
                        -translate-y-1/2
                        bg-blue-600
                        text-white
                        text-[10px]
                        px-2 py-[1px]
                        rounded-full
                        shadow-md
                    "
                                            >
                                                {todayBannerCount}
                                            </span>
                                        )}
                                    </div>

                                    {/* ARROW */}
                                    <div className={currentMenu !== 'banner' ? '-rotate-90 rtl:rotate-90' : ''}>
                                        <IconCaretDown />
                                    </div>
                                </button>

                                {/* DROPDOWN */}
                                <AnimateHeight duration={300} height={currentMenu === 'banner' ? 'auto' : 0}>
                                    <ul className="sub-menu text-gray-500">
                                        <li>
                                            <Link href="/ad-banner">{t('Image Banner')}</Link>
                                        </li>
                                        <li>
                                            <Link href="/ad-banner/video">{t('Video Banner')}</Link>
                                        </li>
                                    </ul>
                                </AnimateHeight>
                            </li>

                            <li className="menu nav-item block md:hidden">
                                <DelphiFloatingLauncher variant="sidebar" />
                            </li>

                            {/* <li className="menu nav-item">
                                <Link href="/profile">
                                    <div className="flex items-center">
                                        <IconSettings className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Settings')}</span>
                                    </div>
                                </Link>
                            </li> */}

                           

                            {/* <li className="menu nav-item">
                                <Link href="/financial-kundli">
                                    <div className="flex items-center">
                                        <ChartCandlestick className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Financials Kundli')}</span>
                                    </div>
                                </Link>
                            </li> */}

                            {/* <li className="menu nav-item">
                                <Link href="/business-kundli">
                                    <div className="flex items-center">
                                        <Building2 className="shrink-0 group-hover:!text-primary" />
                                        <span className="text-black ltr:pl-3 rtl:pr-3 dark:text-[#506690] dark:group-hover:text-white-dark">{t('Business Kundli')}</span>
                                    </div>
                                </Link>
                            </li> */}

                           
                            
                        </ul>
                    </PerfectScrollbar>
                </div>
            </nav>
        </div>
    );
};

export default Sidebar;
