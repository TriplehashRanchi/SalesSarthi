'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Button, Loader, Modal } from '@mantine/core';
import { IconMessageCircle, IconUsers, IconBulb, IconCalendarCheck, IconChartLine, IconPhone, IconSparkles, IconLock, IconArrowRight } from '@tabler/icons-react';
import { errorText, showDate } from '@/components/renewals/renewalApi';
import { saarthiApi } from './saarthiApi';
import TaskModal from './TaskModal';
import CommandBar from './CommandBar';
import { Orb, Typed } from './Orb';
import styles from './saarthi.module.css';

const ACTIONS = [
  { task: 'plan_day', title: 'Plan my day', sub: 'Who first, and why', icon: IconCalendarCheck, tone: 'from-sky-500 to-blue-600' },
  { task: 'message', title: 'Write a message', sub: 'English, Hindi, Hinglish', icon: IconMessageCircle, tone: 'from-emerald-500 to-teal-600' },
  { task: 'meeting', title: 'Meeting briefing', sub: 'Walk in prepared', icon: IconUsers, tone: 'from-indigo-500 to-violet-600' },
  { task: 'opportunity', title: 'Explain a need', sub: 'And what to ask', icon: IconBulb, tone: 'from-fuchsia-500 to-pink-600' },
  { task: 'performance', title: 'Review my month', sub: 'Wins and leaks', icon: IconChartLine, tone: 'from-amber-500 to-orange-600', elite: true },
];
const ELITE_POINTS = ['300 questions every month', 'Daily business intelligence', 'Advanced meeting preparation', 'Business performance analysis', 'Upcoming premium AI features'];

const greeting = () => {
  const hour = new Date().getHours();
  return hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
};
const longDate = (d) => new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
const dueText = (day, today) => {
  if (!day) return '';
  const days = Math.round((Date.parse(day) - Date.parse(today)) / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days < 0) return `${-days} ${days === -1 ? 'day' : 'days'} late`;
  return showDate(day);
};
const PURPOSE_FOR = { renewal: 'Policy renewal reminder', birthday: 'Birthday wishes', anniversary: 'Anniversary wishes', fhc_review: 'Financial review is due', annual_review: 'Financial review is due' };
const initials = (name) => String(name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
const briefingLine = (s, people) => {
  const parts = [
    s.renewals && `${s.renewals} ${s.renewals === 1 ? 'renewal' : 'renewals'}`,
    s.reviews && `${s.reviews} ${s.reviews === 1 ? 'review' : 'reviews'}`,
    s.meetings && `${s.meetings} ${s.meetings === 1 ? 'meeting' : 'meetings'}`,
  ].filter(Boolean);
  if (!parts.length) return 'I have checked your records. Nothing urgent today, so pick someone and say hello.';
  const list = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : parts[0];
  return `I have checked your records: ${list} need you.${people[0] ? ` I would start with ${people[0].name}.` : ''}`;
};
const clock = (t) => {
  const [h, m] = String(t || '').split(':').map(Number);
  return Number.isNaN(h) ? '' : `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
};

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

  const { membership: member, stats, next_meeting: next } = data;
  const elite = member.plan === 'elite';

  const start = (task, customer, purpose) => {
    const action = ACTIONS.find((a) => a.task === task);
    if (action.elite && !elite) return setUpgrade('Business performance analysis is an Elite feature.');
    if (!member.canUse) return setUpgrade(member.reason);
    setOpen({ task, title: action.title, customer, purpose });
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

  const notStarted = member.trial === 'not_started';
  const firstName = data.name ? String(data.name).split(' ')[0] : '';
  const people = data.people || [];
  const usage = elite ? `${member.remaining} of ${member.limit} questions left this month`
    : member.trial === 'active' ? `${member.remainingToday} questions left today · trial ends in ${member.daysLeft} ${member.daysLeft === 1 ? 'day' : 'days'}` : '';
  const counts = [
    [stats.renewals, 'Renewals', path.renewals],
    [stats.reviews, 'Reviews due', path.opportunities],
    [stats.opportunities, 'Opportunities', path.opportunities],
    [stats.meetings, 'Meetings today', path.meetings],
  ];

  return (
    <div className="mx-auto min-w-0 max-w-6xl space-y-5">
      <section className={`${styles.stage} rounded-3xl p-4 text-white sm:p-8`}>
        <div className={styles.aurora} aria-hidden="true"><i /><i /><i /></div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-bold tracking-wide">
            <IconSparkles size={18} className="text-sky-300" /> Saarthi AI
            {elite && <span className="flex items-center gap-1 rounded-full bg-amber-300 px-2 py-0.5 text-[10px] font-bold text-amber-950"><IconCrown size={11} /> ELITE</span>}
          </p>
          {usage && <p className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs text-slate-300">{usage}</p>}
        </div>

        <div className="mt-6 flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-7">
          <Orb size={84} />
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold leading-tight text-white sm:text-4xl">{greeting()}{firstName ? `, ${firstName}` : ''}</h1>
            <p className="mt-2 min-h-[3rem] max-w-2xl text-base text-slate-300 sm:text-lg"><Typed text={briefingLine(stats, people)} /></p>
          </div>
        </div>

        <div className="mt-5 max-w-3xl">
          <CommandBar api={api} onTask={start} />
        </div>

        <div className="mt-6 grid grid-cols-2 gap-px overflow-hidden rounded-2xl bg-white/10 sm:grid-cols-4">
          {counts.map(([value, label, href]) => (
            <Link key={label} href={href} className="bg-[#0a0f28]/80 px-4 py-3 text-white">
              <span className="block text-2xl font-extrabold">{value}</span>
              <span className="block text-xs text-slate-400">{label}</span>
            </Link>
          ))}
        </div>
      </section>

      {error && <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

      {!member.canUse && (
        <div className={`${styles.edge} flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between`}>
          <p className="text-sm font-semibold dark:text-white-light">{member.reason}</p>
          {notStarted && data.can_start_trial && <Button radius="xl" loading={starting} onClick={startTrial} leftIcon={<IconSparkles size={16} />}>Start 7-day free trial</Button>}
          {notStarted && !data.can_start_trial && <span className="text-sm text-gray-500">Ask your account admin to start it.</span>}
          {member.trial === 'ended' && <Button radius="xl" onClick={() => setUpgrade(member.reason)} leftIcon={<IconCrown size={16} />}>See Elite</Button>}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {ACTIONS.map(({ task, title, sub, icon: Icon, tone, elite: eliteOnly }) => (
          <button key={task} type="button" onClick={() => start(task)}
            className="panel relative flex min-w-0 flex-col items-start gap-3 rounded-2xl p-4 text-left last:col-span-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:last:col-span-1">
            <span className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-lg`}><Icon size={22} stroke={1.8} /></span>
            <span className="min-w-0"><span className="block text-sm font-bold dark:text-white-light">{title}</span><span className="block text-xs text-gray-500">{sub}</span></span>
            {eliteOnly && !elite && <span className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700"><IconLock size={10} /> ELITE</span>}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <section className="min-w-0 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 text-lg font-extrabold dark:text-white-light"><Orb size={22} /> Saarthi suggests you contact</h2>
            <Link href={path.opportunities} className="flex shrink-0 items-center gap-1 text-sm font-semibold text-primary">All <IconArrowRight size={15} /></Link>
          </div>
          {people.length === 0 && <div className="panel rounded-2xl py-8 text-center text-sm text-gray-500">Nobody is waiting on you today.</div>}
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {people.map((p, i) => {
              const due = dueText(p.due_date, data.today);
              const urgent = p.due_date && p.due_date <= data.today;
              const customer = p.customer_id ? { id: p.customer_id, name: p.name } : null;
              return (
                <article key={`${p.customer_id || p.name}-${i}`} style={{ animationDelay: `${i * 70}ms` }}
                  className={`${styles.rise} ${i === 0 ? `${styles.edge} md:col-span-2` : 'panel'} flex min-w-0 flex-col gap-3 rounded-2xl p-4`}>
                  <div className="flex min-w-0 items-start gap-3">
                    <span className={`${styles.glow} flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-sm font-bold`}>{initials(p.name)}</span>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-2 font-bold dark:text-white-light">{p.name}
                        {due && <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${urgent ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300' : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'}`}>{due}</span>}
                      </p>
                      <p className="text-sm text-gray-500">{p.summary || p.title}</p>
                    </div>
                  </div>
                  <div className="mt-auto flex flex-wrap gap-2">
                    {customer && <button type="button" onClick={() => start('message', customer, PURPOSE_FOR[p.type])} className={`${styles.glow} flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold`}><IconSparkles size={14} /> Draft message</button>}
                    {p.mobile && <a href={`tel:${p.mobile}`} className="flex items-center gap-1.5 rounded-full border border-gray-200 px-4 py-1.5 text-xs font-bold dark:border-gray-700"><IconPhone size={14} /> Call</a>}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <div className="min-w-0 space-y-4">
          <section className={`${styles.edge} rounded-2xl p-5`}>
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-500">Next meeting</p>
            {next ? (
              <>
                <p className="mt-2 text-lg font-extrabold dark:text-white-light">{next.full_name}</p>
                <p className="mb-4 text-sm text-gray-500">{next.day === data.today ? 'Today' : showDate(next.day)}, {clock(next.time)}{next.appointment_type ? ` · ${next.appointment_type}` : ''}</p>
                <button type="button" onClick={() => start('meeting', { id: next.customer_id, name: next.full_name })} className={`${styles.glow} flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm font-bold`}><IconSparkles size={16} /> Brief me</button>
              </>
            ) : <p className="mt-2 text-sm text-gray-500">Nothing scheduled. <Link href={path.meetings} className="font-semibold text-primary">Add a meeting</Link></p>}
          </section>

          {history.length > 0 && (
            <section className="panel rounded-2xl p-0">
              <h2 className="border-b border-gray-100 px-4 py-3 text-base font-bold dark:border-gray-800 dark:text-white-light">Saarthi wrote earlier</h2>
              <div className="max-h-72 overflow-y-auto">
                {history.map((item) => (
                  <button key={item.id} type="button" onClick={() => setOpen({ answer: item, title: item.title })} className="block w-full border-b border-gray-100 px-4 py-2.5 text-left last:border-0 dark:border-gray-800">
                    <span className="block truncate text-sm font-semibold">{item.customer ? item.customer.name : item.title}</span>
                    <span className="block truncate text-xs text-gray-500">{item.headline}</span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      <TaskModal open={open} api={api} onClose={() => setOpen(null)} onAnswer={answered} />

      <Modal opened={!!upgrade} onClose={() => setUpgrade('')} centered title={<span className="font-bold">Saarthi Elite</span>}>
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
