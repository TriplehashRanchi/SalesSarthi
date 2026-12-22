'use client';
import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Badge, Button, Loader } from '@mantine/core';
import {
  IconHeartHandshake, IconUsers, IconFlag, IconCalendarDue, IconAlertTriangle, IconShield, IconHeartbeat, IconFirstAidKit, IconPigMoney,
  IconArmchair, IconSchool, IconCreditCard, IconWheelchair, IconChartLine, IconReceiptTax, IconHomeHeart, IconGift, IconRefresh,
  IconClipboardCheck, IconChartBar, IconCalendarStats, IconConfetti, IconClipboardPlus, IconPhoneOff, IconAdjustments, IconPhone,
} from '@tabler/icons-react';
import { errorText, showDate } from '@/components/renewals/renewalApi';
import { opportunityApi, PRIORITY_COLORS, PRIORITY_LABELS, dueLabel, sources } from './opportunityApi';
import OpportunityDetail from './OpportunityDetail';
import RuleSettings from './RuleSettings';

const ICONS = {
  life: IconShield, health: IconHeartbeat, critical: IconFirstAidKit, emergency: IconPigMoney, retirement: IconArmchair, child: IconSchool,
  loans: IconCreditCard, accident: IconWheelchair, wealth: IconChartLine, tax: IconReceiptTax, estate: IconHomeHeart, birthday: IconGift,
  renewal: IconRefresh, fhc_review: IconClipboardCheck, kundli_followup: IconChartBar, annual_review: IconCalendarStats,
  anniversary: IconConfetti, no_fhc: IconClipboardPlus, no_contact: IconPhoneOff,
};
const TABS = [['all', 'All'], ['today', 'Due today'], ['overdue', 'Overdue'], ['upcoming', 'Upcoming'], ['verify', 'Verify']];
const PAGE = 15;

function Bars({ title, note, rows, selected, onSelect }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <div className="panel min-w-0 p-4">
      <h2 className="text-base font-bold dark:text-white-light">{title}</h2>
      <p className="mb-2 text-xs text-gray-500">{note}</p>
      {rows.length === 0 && <p className="py-4 text-sm text-gray-500">Nothing here right now.</p>}
      {rows.map((r) => {
        const Icon = ICONS[r.key] || IconFlag;
        return (
          <button key={r.key} type="button" onClick={() => onSelect(selected === r.key ? '' : r.key)}
            className={`flex w-full min-w-0 items-center gap-3 rounded-md border-b border-gray-100 px-1 py-2 text-left last:border-0 dark:border-gray-800 ${selected === r.key ? 'bg-primary/10' : ''}`}>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon size={18} stroke={1.7} /></span>
            <span className="min-w-0 flex-1 truncate text-sm sm:w-40 sm:flex-none">{r.title}</span>
            <span className="hidden h-2 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800 sm:block"><span className="block h-full rounded-full bg-primary" style={{ width: `${(r.count / max) * 100}%` }} /></span>
            <span className="w-8 shrink-0 text-right text-sm font-semibold">{r.count}</span>
          </button>
        );
      })}
    </div>
  );
}

export default function OpportunitiesView({ isTeam = false }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState('all');
  const [type, setType] = useState('');
  const [search, setSearch] = useState('');
  const [shown, setShown] = useState(PAGE);
  const [openId, setOpenId] = useState(null);
  const [rulesOpen, setRulesOpen] = useState(false);

  const load = useCallback(async (force) => {
    setBusy(true); setError('');
    try { setData(await opportunityApi.dashboard(force)); } catch (err) { setError(errorText(err, 'Could not load your opportunities. Please try again.')); }
    setBusy(false);
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setShown(PAGE); }, [tab, type, search]);

  const rows = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.opportunities.filter((o) => {
      if (type && o.type !== type) return false;
      if (tab === 'today' && o.due_date !== data.today) return false;
      if (tab === 'overdue' && !(o.due_date && o.due_date < data.today)) return false;
      if (tab === 'upcoming' && !(o.due_date && o.due_date > data.today)) return false;
      if (tab === 'verify' && o.priority !== 'Verify') return false;
      if (tab === 'high' && o.priority !== 'High') return false;
      return !q || `${o.customer_name} ${o.mobile || ''} ${o.title}`.toLowerCase().includes(q);
    });
  }, [data, tab, type, search]);

  if (!data) {
    return error
      ? <div className="panel p-6 text-center text-sm"><p className="mb-3 text-red-600">{error}</p><Button onClick={() => load()}>Try again</Button></div>
      : <div className="flex justify-center py-16"><Loader /></div>;
  }

  const { stats, plan, funnel, today } = data;
  const needs = data.types.filter((t) => t.kind === 'need' && t.count);
  const events = data.types.filter((t) => t.kind === 'event' && t.count);
  const total = (list) => list.reduce((n, t) => n + t.count, 0);
  const jump = (t) => { setType(''); setTab(t); document.getElementById('opp-actions')?.scrollIntoView({ behavior: 'smooth' }); };
  const cards = [
    ['Total opportunities', stats.total, IconHeartHandshake, 'bg-blue-50 text-blue-600', 'all'],
    ['Customers identified', stats.customers, IconUsers, 'bg-purple-50 text-purple-600', 'all'],
    ['High priority', stats.high, IconFlag, 'bg-teal-50 text-teal-600', 'high'],
    ['Due today', stats.due_today, IconCalendarDue, 'bg-indigo-50 text-indigo-600', 'today'],
    ['Overdue', stats.overdue, IconAlertTriangle, 'bg-red-50 text-red-600', 'overdue'],
  ];
  const steps = [['Identified', funnel.identified], ['Customers contacted', funnel.contacted], ['Meetings done', funnel.meetings], ['Proposals shared', funnel.proposals], ['Needs addressed', funnel.addressed]];
  const planItems = [['Customers to call', plan.calls], ['Meetings today', plan.meetings], ['Renewals this week', plan.renewals], ['FHC follow-ups', plan.fhc]];

  return (
    <div className="min-w-0 space-y-4">
      <div>
        <nav className="mb-1 text-sm text-gray-500"><Link href={isTeam ? '/usercustomers' : '/customers'} className="text-primary">Customers</Link> <span className="mx-1">/</span> My Opportunities</nav>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold dark:text-white-light">My Opportunities</h1>
            <p className="text-sm text-gray-500">Financial needs and customer engagement · {showDate(today)}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="default" leftIcon={<IconRefresh size={16} />} loading={busy} onClick={() => load(true)}>Refresh</Button>
            {data.can_edit_rules && <Button variant="default" leftIcon={<IconAdjustments size={16} />} onClick={() => setRulesOpen(true)}>Rules</Button>}
          </div>
        </div>
      </div>
      {error && <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {cards.map(([label, value, Icon, tone, target]) => (
          <button key={label} type="button" onClick={() => jump(target)} className="panel flex min-w-0 items-center gap-3 p-3 text-left last:col-span-2 md:last:col-span-1">
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon size={22} stroke={1.7} /></span>
            <span className="min-w-0"><span className="block text-2xl font-bold dark:text-white-light">{value}</span><span className="block text-xs text-gray-500">{label}</span></span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="panel min-w-0 p-4">
          <h2 className="text-base font-bold dark:text-white-light">Today&apos;s action plan</h2>
          <p className="mb-3 text-xs text-gray-500">What to work on first</p>
          <div className="grid grid-cols-2 gap-2">
            {planItems.map(([label, value]) => (
              <div key={label} className="rounded-lg bg-primary/5 p-3"><div className="text-2xl font-bold text-primary">{value}</div><div className="text-xs text-gray-500">{label}</div></div>
            ))}
          </div>
        </div>
        <div className="panel min-w-0 p-4">
          <h2 className="text-base font-bold dark:text-white-light">My performance this month</h2>
          <p className="mb-3 text-xs text-gray-500">How many opportunities you acted on</p>
          {steps.map(([label, value]) => (
            <div key={label} className="flex items-center gap-3 py-1">
              <span className="w-36 shrink-0 text-sm">{label}</span>
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800"><span className="block h-full rounded-full bg-success" style={{ width: `${funnel.identified ? (value / funnel.identified) * 100 : 0}%` }} /></span>
              <span className="w-8 text-right text-sm font-semibold">{value}</span>
            </div>
          ))}
        </div>
        <Bars title="Financial need opportunities" note={`${total(needs)} found from FHC and Financial Kundli`} rows={needs} selected={type} onSelect={setType} />
        <Bars title="Customer engagement opportunities" note={`${total(events)} upcoming or due`} rows={events} selected={type} onSelect={setType} />
      </div>

      <div id="opp-actions" className="panel min-w-0 p-3 sm:p-4">
        <div className="mb-3 flex flex-col gap-3 md:flex-row md:items-center">
          <h2 className="text-base font-bold dark:text-white-light">Priority customer actions</h2>
          <div className="flex gap-2 overflow-x-auto">
            {[...TABS, ['high', 'High priority']].map(([key, label]) => (
              <button key={key} type="button" onClick={() => setTab(key)} className={`shrink-0 rounded-lg border px-3 py-1.5 text-sm ${tab === key ? 'border-primary bg-primary text-white' : 'border-gray-200 text-gray-600 dark:border-gray-700 dark:text-gray-300'}`}>{label}</button>
            ))}
          </div>
          <input className="form-input md:ml-auto md:w-56" placeholder="Search customer" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        {type && <button type="button" className="mb-2 text-sm text-primary underline" onClick={() => setType('')}>Showing {data.types.find((t) => t.key === type)?.title}. Show all types</button>}

        {rows.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">{data.opportunities.length ? 'No opportunities match this view.' : 'No opportunities yet. Add customers, renewals or a Financial Health Checkup and they will appear here.'}</p>
        ) : (
          <>
            <div className="space-y-2 md:hidden">
              {rows.slice(0, shown).map((o) => (
                <div key={o.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0"><div className="truncate font-semibold">{o.customer_name}</div><div className="text-sm">{o.title}</div></div>
                    <Badge color={PRIORITY_COLORS[o.priority]}>{PRIORITY_LABELS[o.priority]}</Badge>
                  </div>
                  <div className="mt-1 text-xs text-gray-500">{o.summary}</div>
                  <div className="mt-1 text-xs text-gray-500">Due: {dueLabel(o, today)}</div>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Button variant="default" onClick={() => setOpenId(o.id)}>View</Button>
                    {o.mobile ? <Button component="a" href={`tel:${o.mobile}`} leftIcon={<IconPhone size={15} />}>Call</Button> : <Button disabled>No number</Button>}
                  </div>
                </div>
              ))}
            </div>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full">
                <thead><tr><th>Customer</th><th>Opportunity</th><th>Identified from</th><th>Due</th><th>Priority</th><th className="text-right">Action</th></tr></thead>
                <tbody>
                  {rows.slice(0, shown).map((o) => (
                    <tr key={o.id}>
                      <td className="font-semibold">{o.customer_name}{o.status !== 'Open' && <div className="text-xs font-normal text-gray-500">{o.status}</div>}</td>
                      <td>{o.title}<div className="max-w-xs truncate text-xs text-gray-500" title={o.summary}>{o.summary}</div></td>
                      <td className="text-sm">{sources(o)}</td>
                      <td className={`whitespace-nowrap text-sm ${o.due_date && o.due_date < today ? 'text-red-600' : ''}`}>{dueLabel(o, today)}</td>
                      <td><Badge color={PRIORITY_COLORS[o.priority]}>{PRIORITY_LABELS[o.priority]}</Badge></td>
                      <td>
                        <div className="flex justify-end gap-2">
                          <Button size="xs" variant="outline" onClick={() => setOpenId(o.id)}>View</Button>
                          {o.mobile && <Button size="xs" component="a" href={`tel:${o.mobile}`}>Call</Button>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length > shown && <div className="mt-3 text-center"><Button variant="default" onClick={() => setShown((n) => n + PAGE)}>Show more ({rows.length - shown} left)</Button></div>}
          </>
        )}
        <p className="mt-3 text-right text-xs text-gray-400">Please verify suitability with the customer before any advice.</p>
      </div>

      <OpportunityDetail id={openId} onClose={() => setOpenId(null)} onChanged={() => load()} isTeam={isTeam} />
      <RuleSettings opened={rulesOpen} onClose={() => setRulesOpen(false)} onSaved={() => load()} />
    </div>
  );
}
