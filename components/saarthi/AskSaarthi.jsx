'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Loader, Modal } from '@mantine/core';
import {
  IconSparkles, IconCrown, IconDiamond, IconRefresh, IconTargetArrow, IconCalendar, IconFileText, IconCalendarCheck,
  IconChartBar, IconUsers, IconMessageCircle, IconChevronRight, IconChartLine, IconLock, IconHistory,
} from '@tabler/icons-react';
import { errorText, showDate } from '@/components/renewals/renewalApi';
import { saarthiApi } from './saarthiApi';
import TaskModal from './TaskModal';

const ACTIONS = [
  { task: 'plan_day', title: 'Plan My Day', sub: "Prioritise today's customer actions", icon: IconCalendarCheck, tone: 'bg-blue-100 text-blue-600' },
  { task: 'opportunity', title: 'My Opportunities', sub: 'Understand identified financial needs', icon: IconChartBar, tone: 'bg-violet-100 text-violet-600' },
  { task: 'meeting', title: 'Prepare for Meeting', sub: 'Get a customer briefing & agenda', icon: IconUsers, tone: 'bg-indigo-100 text-indigo-600' },
  { task: 'message', title: 'Create Customer Message', sub: 'Draft in Hindi, English or Hinglish', icon: IconMessageCircle, tone: 'bg-sky-100 text-sky-600' },
  { task: 'performance', title: 'Business Performance', sub: 'Where this month is winning and leaking', icon: IconChartLine, tone: 'bg-amber-100 text-amber-600', elite: true },
];
const ELITE_POINTS = ['300 requests every month', 'Daily business intelligence', 'Advanced meeting preparation', 'Business performance analysis', 'Upcoming premium AI features'];

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
};
const clock = (t) => {
  const [h, m] = String(t || '').split(':').map(Number);
  return Number.isNaN(h) ? '' : `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

function PlanPill({ member }) {
  if (member.plan === 'none') return null;
  const text = member.plan === 'elite' ? `${member.remaining} of ${member.limit} requests left this month`
    : member.trial === 'active' ? `Trial: ${member.daysLeft} ${member.daysLeft === 1 ? 'day' : 'days'} left • ${member.remaining} requests remaining • ${member.remainingToday} today`
    : member.trial === 'ended' ? 'Trial ended' : '7-day free trial available';
  const Icon = member.plan === 'elite' ? IconCrown : IconDiamond;
  return (
    <div className="flex items-center gap-2 self-start rounded-xl border border-violet-300 bg-violet-50 px-4 py-2 text-sm font-semibold text-violet-800 dark:border-violet-800 dark:bg-violet-950 dark:text-violet-200">
      <Icon size={18} className="shrink-0" /> <span>{text}</span>
    </div>
  );
}

export default function AskSaarthi({ isTeam = false, api = saarthiApi }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [history, setHistory] = useState([]);
  const [open, setOpen] = useState(null); // { task, customer } or { answer }
  const [upgrade, setUpgrade] = useState('');
  const [starting, setStarting] = useState(false);

  const path = isTeam
    ? { renewals: '/userrenewals', opportunities: '/useropportunities', meetings: '/userappointments' }
    : { renewals: '/renewals', opportunities: '/opportunities', meetings: '/appointments' };

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await api.home());
    } catch (err) {
      setError(errorText(err, 'Could not load Ask Saarthi AI. Please try again.'));
      return;
    }
    api.history().then(setHistory).catch(() => {});
  }, [api]);
  useEffect(() => { load(); }, [load]);

  if (!data) {
    return error
      ? <div className="panel p-6 text-center text-sm"><p className="mb-3 text-red-600">{error}</p><Button onClick={load}>Try again</Button></div>
      : <div className="flex justify-center py-16"><Loader /></div>;
  }

  const { membership: member, stats, briefing, next_meeting: next } = data;
  const elite = member.plan === 'elite';

  const start = (task, customer) => {
    const action = ACTIONS.find((a) => a.task === task);
    if (action.elite && !elite) return setUpgrade('Business performance analysis is an Elite feature.');
    if (!member.canUse) return setUpgrade(member.reason);
    setOpen({ task, title: action.title, customer });
  };
  const startTrial = async () => {
    setStarting(true); setError('');
    try {
      const updated = await api.startTrial();
      setData((d) => ({ ...d, membership: updated }));
      setUpgrade('');
    } catch (err) {
      setError(errorText(err, 'Could not start the trial. Please try again.'));
    }
    setStarting(false);
  };
  const answered = (result) => {
    setData((d) => ({ ...d, membership: result.membership }));
    setHistory((h) => [{ ...result.answer, created_at: new Date().toISOString() }, ...h].slice(0, 15));
  };

  const cards = [
    ['Renewals Due', stats.renewals, IconRefresh, 'from-blue-600 to-blue-400', path.renewals],
    ['Open Opportunities', stats.opportunities, IconTargetArrow, 'from-violet-600 to-purple-400', path.opportunities],
    ['Meetings Today', stats.meetings, IconCalendar, 'from-teal-600 to-emerald-400', path.meetings],
    ['Reviews Due', stats.reviews, IconFileText, 'from-indigo-600 to-indigo-400', path.opportunities],
  ];
  const notStarted = member.trial === 'not_started';

  return (
    <div className="mx-auto min-w-0 max-w-6xl space-y-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-extrabold sm:text-3xl dark:text-white-light">Ask Saarthi AI</h1>
            {elite && <span className="flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-1 text-xs font-bold text-amber-700"><IconCrown size={14} /> ELITE</span>}
          </div>
          <p className="text-gray-500">Your Financial Advisory Business Assistant</p>
        </div>
        <PlanPill member={member} />
      </div>

      {error && <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

      {!member.canUse && (
        <div className="flex flex-col gap-3 rounded-xl border border-violet-200 bg-gradient-to-r from-violet-50 to-blue-50 p-4 sm:flex-row sm:items-center sm:justify-between dark:border-violet-900 dark:from-violet-950 dark:to-blue-950">
          <p className="text-sm font-semibold dark:text-white-light">{member.reason}</p>
          {notStarted && data.can_start_trial && <Button loading={starting} onClick={startTrial} leftIcon={<IconSparkles size={16} />}>Start 7-day free trial</Button>}
          {notStarted && !data.can_start_trial && <span className="text-sm text-gray-500">Ask your account admin to start it.</span>}
          {member.trial === 'ended' && <Button onClick={() => setUpgrade(member.reason)} leftIcon={<IconCrown size={16} />}>See Elite</Button>}
        </div>
      )}

      <div className="border-l-4 border-violet-500 pl-4">
        <h2 className="text-xl font-extrabold sm:text-2xl dark:text-white-light">{greeting()}{data.name ? `, ${String(data.name).split(' ')[0]}` : ''}!</h2>
        <p className="text-gray-500">Here is what needs your attention today.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
        {cards.map(([label, value, Icon, tone, href]) => (
          <Link key={label} href={href} className={`flex min-w-0 flex-col gap-2 rounded-xl bg-gradient-to-br ${tone} p-4 text-white shadow-md sm:flex-row sm:items-center sm:gap-4 sm:p-5`}>
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/20"><Icon size={26} stroke={1.7} /></span>
            <span className="min-w-0"><span className="block text-3xl font-extrabold leading-tight">{value}</span><span className="block text-sm">{label}</span></span>
          </Link>
        ))}
      </div>

      <h2 className="text-xl font-extrabold dark:text-white-light">What can I help you with?</h2>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-5">
        {ACTIONS.map(({ task, title, sub, icon: Icon, tone, elite: eliteOnly }) => (
          <button key={task} type="button" onClick={() => start(task)}
            className={`panel flex min-w-0 items-center gap-4 border border-blue-100 p-4 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:border-gray-800 ${eliteOnly ? 'md:col-span-2' : ''}`}>
            <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon size={28} stroke={1.6} /></span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2 text-base font-bold dark:text-white-light">{title}
                {eliteOnly && <span className="flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-700">{elite ? <IconCrown size={11} /> : <IconLock size={11} />} ELITE</span>}
              </span>
              <span className="block text-sm text-gray-500">{sub}</span>
            </span>
            <IconChevronRight className="shrink-0 text-primary" />
          </button>
        ))}
      </div>

      <div className="panel border border-violet-100 p-4 sm:p-5 dark:border-gray-800">
        <h2 className="mb-4 text-lg font-extrabold dark:text-white-light">Your AI Business Briefing</h2>
        <div className="flex flex-col gap-4 lg:flex-row">
          <div className="flex min-w-0 flex-1 gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600"><IconSparkles size={24} /></span>
            <div className="min-w-0">
              <h3 className="font-bold text-violet-700 dark:text-violet-300">Saarthi AI</h3>
              {briefing.length
                ? <ul className="mt-1 list-disc space-y-1.5 pl-5 text-sm marker:text-primary">{briefing.map((line) => <li key={line}>{line}</li>)}</ul>
                : <p className="mt-1 text-sm text-gray-500">Nothing urgent today. A good day to reconnect with a customer.</p>}
            </div>
          </div>
          <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-4 lg:w-80 dark:border-violet-900 dark:bg-violet-950/40">
            <div className="mb-1 flex items-center gap-2 text-sm font-bold text-violet-700 dark:text-violet-300"><IconCalendar size={18} /> Next meeting</div>
            {next ? (
              <>
                <p className="font-bold dark:text-white-light">{next.full_name}</p>
                <p className="mb-3 text-sm text-gray-500">{next.day === data.today ? '' : `${showDate(next.day)} • `}{clock(next.time)}{next.appointment_type ? ` • ${next.appointment_type}` : ''}</p>
                <Button size="sm" rightIcon={<IconChevronRight size={16} />} onClick={() => start('meeting', { id: next.customer_id, name: next.full_name })}>Prepare briefing</Button>
              </>
            ) : <p className="text-sm text-gray-500">No upcoming meeting. <Link href={path.meetings} className="text-primary">Schedule one</Link></p>}
          </div>
        </div>
      </div>

      {history.length > 0 && (
        <div className="panel p-4 sm:p-5">
          <h2 className="flex items-center gap-2 text-lg font-extrabold dark:text-white-light"><IconHistory size={20} /> Recent answers</h2>
          <p className="mb-2 text-xs text-gray-500">Opening these again does not use a request.</p>
          {history.map((item) => (
            <button key={item.id} type="button" onClick={() => setOpen({ answer: item, title: item.title })} className="flex w-full min-w-0 items-center gap-3 border-b border-gray-100 py-2.5 text-left last:border-0 dark:border-gray-800">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{item.title}{item.customer ? ` · ${item.customer.name}` : ''}</span>
                <span className="block truncate text-xs text-gray-500">{item.headline}</span>
              </span>
              <span className="shrink-0 text-xs text-gray-500">{showDate(String(item.created_at).slice(0, 10))}</span>
            </button>
          ))}
        </div>
      )}

      <TaskModal open={open} api={api} onClose={() => setOpen(null)} onAnswer={answered} />

      <Modal opened={!!upgrade} onClose={() => setUpgrade('')} centered title={<span className="flex items-center gap-2 font-bold"><IconCrown size={20} className="text-amber-500" /> Saarthi AI Elite</span>}>
        <p className="mb-3 text-sm">{upgrade}</p>
        {!elite && (
          <>
            <ul className="mb-3 list-disc space-y-1 pl-5 text-sm">{ELITE_POINTS.map((p) => <li key={p}>{p}</li>)}</ul>
            <p className="mb-4 text-sm text-gray-500">To upgrade, contact Amit Sharma or Yogendra Malik.</p>
          </>
        )}
        {notStarted && data.can_start_trial && <Button fullWidth mb="xs" loading={starting} onClick={startTrial}>Start 7-day free trial</Button>}
        <Button fullWidth variant="default" onClick={() => setUpgrade('')}>Close</Button>
      </Modal>
    </div>
  );
}
