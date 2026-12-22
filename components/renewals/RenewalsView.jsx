'use client';
import { Badge } from '@mantine/core';
import { IconBellRinging, IconBrandWhatsapp, IconCalendarPlus, IconCloudUpload, IconDownload, IconHistory, IconPhone, IconPlus, IconRefresh } from '@tabler/icons-react';
import { useCallback, useEffect, useState } from 'react';
import { renewalApi, errorText, money, shortMoney, showDate, leftLabel, callLink, whatsappLink, daysLeft, STATUS_COLORS, CATEGORY_COLORS } from './renewalApi';
import RenewalUpload from './RenewalUpload';
import RenewalForm from './RenewalForm';
import RenewalDetail from './RenewalDetail';
import RenewalHistory from './RenewalHistory';
import ReminderSettings from './ReminderSettings';
import RenewalAppointment from './RenewalAppointment';
import { downloadSample } from './renewalSample';

const PAGE = 50;

// One look for every action button: same height, icon + label, the main action filled and the rest quiet.
const BTN = 'inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';
const BTN_PRIMARY = 'bg-primary text-white shadow-sm hover:bg-primary/90 active:scale-[0.98]';
const BTN_SECONDARY = 'border border-gray-200 bg-white text-gray-700 hover:border-primary/40 hover:bg-primary/5 hover:text-primary dark:border-[#253b5c] dark:bg-[#0e1726] dark:text-gray-200 dark:hover:bg-[#1b2e4b]';

// The windows are worked out by the server (one definition for the cards, the tabs and the list).
// "30 days" is part of "60 days", which is part of "365 days": they are never added together.
const VIEWS = [
  { key: '365', label: 'Next 365 days', short: 'Upcoming · 365 days', tone: 'text-primary' },
  { key: '60', label: 'Next 60 days', short: 'Upcoming · 60 days', tone: 'text-success' },
  { key: '30', label: 'Next 30 days', short: 'Upcoming · 30 days', tone: 'text-warning' },
  { key: 'overdue', label: 'Past due', short: 'Past due', tone: 'text-danger' },
  { key: 'all', label: 'All renewals', short: 'All', tone: '' },
];
const CARDS = VIEWS.slice(0, 4);
const STATUS_OPTIONS = [['Pending', 'Pending'], ['Overdue', 'Overdue'], ['Paid', 'Paid'], ['Renewed', 'Renewed'], ['Other', 'Other']];

function StatusBadge({ r }) {
  return (
    <Badge color={STATUS_COLORS[r.effective_status] || 'gray'} variant="light" size="sm" className="shrink-0 normal-case">
      {r.effective_status}
    </Badge>
  );
}

function Flags({ r }) {
  return r.open_conflicts > 0 ? (
    <Badge color="yellow" variant="filled" size="xs" className="shrink-0 normal-case">
      Needs review
    </Badge>
  ) : null;
}

// Call and WhatsApp, started by the advisor. Not shown when there is no mobile number.
function QuickActions({ r, size = 'md', onBook }) {
  const call = callLink(r);
  const wa = whatsappLink(r);
  if (!call) return null;
  const cls = size === 'lg'
    ? 'inline-flex h-9 w-9 items-center justify-center rounded-full border border-gray-200 text-gray-600 transition hover:border-primary/40 hover:text-primary dark:border-[#253b5c] dark:text-gray-300'
    : 'inline-flex h-8 w-8 items-center justify-center rounded-full text-gray-500 transition hover:bg-primary/10 hover:text-primary';
  return (
    <span className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
      <a href={call} className={cls} title="Call" aria-label={`Call ${r.customer_name}`}><IconPhone size={size === 'lg' ? 18 : 17} stroke={1.8} /></a>
      <a href={wa} target="_blank" rel="noopener noreferrer" className={`${cls} hover:!text-[#25D366]`} title="WhatsApp" aria-label={`WhatsApp ${r.customer_name}`}><IconBrandWhatsapp size={size === 'lg' ? 18 : 17} stroke={1.8} /></a>
      {r.customer_id && onBook && (
        <button type="button" onClick={() => onBook(r)} className={cls} title="Book appointment" aria-label={`Book appointment with ${r.customer_name}`}><IconCalendarPlus size={size === 'lg' ? 18 : 17} stroke={1.8} /></button>
      )}
    </span>
  );
}

// Days left as a coloured chip: red within a week (or late), orange within a month, green after that.
function DaysLeft({ r }) {
  const text = leftLabel(r);
  if (!text) return <span className="text-gray-400">—</span>;
  const n = daysLeft(r.due_date);
  const color = n < 0 || n <= 7 ? 'red' : n <= 30 ? 'orange' : 'green';
  return <Badge color={color} variant="light" size="sm" className="normal-case">{text}</Badge>;
}

const monthName = (from) => (from ? new Date(`${from}T00:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : '');

export default function RenewalsView() {
  const [view, setView] = useState('365');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [insurer, setInsurer] = useState('');
  const [status, setStatus] = useState('');
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);

  const [uploading, setUploading] = useState(false);
  const [history, setHistory] = useState(false);
  const [reminders, setReminders] = useState(false);
  const [form, setForm] = useState({ open: false, renewal: null });
  const [detailId, setDetailId] = useState(null);
  const [detailVersion, setDetailVersion] = useState(0);
  const [booking, setBooking] = useState(null);
  const [product, setProduct] = useState('');

  // Search waits until the person stops typing.
  useEffect(() => {
    const t = setTimeout(() => setSearch(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  // Filters that apply to the cards, the month numbers and the list alike.
  const shared = useCallback(
    () => ({ ...(category ? { category } : {}), ...(product ? { product } : {}), ...(insurer ? { insurer_key: insurer } : {}), ...(search ? { q: search } : {}) }),
    [category, product, insurer, search]
  );

  const load = useCallback(
    async (offset = 0) => {
      offset ? setMore(true) : setLoading(true);
      setError('');
      try {
        const data = await renewalApi.list({ ...shared(), window: view, ...(status ? { status } : {}), limit: PAGE, offset });
        setRows((old) => (offset ? [...old, ...data.renewals] : data.renewals));
        setTotal(data.total);
      } catch (err) {
        setError(errorText(err, 'Could not load your renewals. Please try again.'));
      } finally {
        setLoading(false);
        setMore(false);
      }
    },
    [view, status, shared]
  );

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(0); }, [load, refresh]);

  // The cards and "this month" follow search, type and insurer, not the tab or the status.
  useEffect(() => {
    let live = true;
    renewalApi.summary(shared()).then((d) => live && setSummary(d)).catch(() => live && setSummary(null));
    return () => { live = false; };
  }, [shared, refresh]);

  const changed = () => setRefresh((n) => n + 1);
  const anyFilter = !!(search || category || product || insurer || status);
  const reset = () => { setQ(''); setSearch(''); setCategory(''); setProduct(''); setInsurer(''); setStatus(''); };
  const count = (key) => summary?.windows?.[key]?.count;
  const month = summary?.month;

  return (
    <div className="min-w-0">
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="shrink-0">
          <h1 className="text-xl font-semibold dark:text-white-light">Renewals</h1>
          <p className="text-sm text-gray-500">Track, manage and grow your renewal business.</p>
        </div>
        {/* One line on tablet / desktop; on a phone: big upload button, then four tiles */}
        <div className="flex flex-col gap-2 md:flex-row md:flex-nowrap md:items-center md:gap-1.5 md:overflow-x-auto md:pb-0.5 lg:justify-end">
          <button type="button" className={`${BTN} ${BTN_PRIMARY} h-11 w-full md:h-9 md:w-auto md:!px-3 md:!text-[13px]`} onClick={() => setUploading(true)}>
            <IconCloudUpload size={17} stroke={1.8} />
            <span>Upload renewals</span>
            <span className="rounded bg-white/20 px-1.5 py-0.5 text-[11px] font-medium">Excel / CSV</span>
          </button>
          <div className="grid grid-cols-4 gap-2 md:flex md:flex-nowrap md:gap-2">
            {[
              { label: 'Add renewal', short: 'Add', icon: IconPlus, onClick: () => setForm({ open: true, renewal: null }) },
              { label: 'Sample file', short: 'Sample', icon: IconDownload, onClick: downloadSample },
              { label: 'Upload history', short: 'History', icon: IconHistory, onClick: () => setHistory(true) },
              { label: 'Reminders', short: 'Reminders', icon: IconBellRinging, onClick: () => setReminders(true) },
            ].map(({ label, short, icon: Icon, onClick }) => (
              <button key={label} type="button" title={label} onClick={onClick}
                className={`${BTN} ${BTN_SECONDARY} h-14 min-w-0 flex-col !gap-1 !px-1 text-[11px] md:h-9 md:flex-row md:!gap-1.5 md:!px-2.5 md:!text-[13px]`}>
                <Icon size={18} stroke={1.8} className="shrink-0 text-primary" />
                <span className="max-w-full truncate md:hidden">{short}</span>
                <span className="hidden md:inline">{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Counts and the premium that is still to come in; each card opens its list */}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {CARDS.map((c) => (
          <button key={c.key} type="button" onClick={() => setView(c.key)} className={`panel min-w-0 p-3 text-left transition sm:p-4 ${view === c.key ? 'ring-2 ring-primary/40' : ''}`}>
            <div className="truncate text-xs text-gray-500 sm:text-sm">{c.short}</div>
            <div className={`mt-1 text-2xl font-bold sm:text-3xl ${c.tone}`}>{count(c.key) ?? '–'}</div>
            <div className="mt-1 truncate text-xs text-gray-500">
              Potential premium <span className="font-semibold text-gray-700 dark:text-gray-200">{summary ? shortMoney(summary.windows[c.key].premium) : '–'}</span>
            </div>
          </button>
        ))}
      </div>

      {/* This month: what fell due, what is confirmed as collected */}
      {month && (
        <div className="panel mb-4 min-w-0 p-3 sm:p-4">
          <div className="mb-3 flex flex-wrap items-baseline justify-between gap-1">
            <div className="text-sm font-semibold dark:text-white-light">Renewal performance · {monthName(month.from)}</div>
            <div className="text-xs text-gray-500">Collected counts only payments confirmed with proof</div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="min-w-0">
              <div className="text-xs text-gray-500">Premium due this month</div>
              <div className="text-xl font-bold">{shortMoney(month.premium_due)}</div>
              <div className="text-xs text-gray-500">{month.renewals_due} renewal{month.renewals_due === 1 ? '' : 's'}</div>
            </div>
            <div className="min-w-0">
              <div className="text-xs text-gray-500">Confirmed premium collected</div>
              <div className="text-xl font-bold text-success">{shortMoney(month.premium_collected)}</div>
              <div className="text-xs text-gray-500">{month.renewals_collected} renewal{month.renewals_collected === 1 ? '' : 's'}</div>
            </div>
            <div className="min-w-0">
              <div className="text-xs text-gray-500">Collection achievement</div>
              <div className="text-xl font-bold text-primary">{month.achievement_percent === null ? '—' : `${month.achievement_percent}%`}</div>
              <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-[#1b2e4b]" role="progressbar" aria-valuenow={month.achievement_percent || 0} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min(month.achievement_percent || 0, 100)}%` }} />
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="panel mt-0 max-md:!border-0 max-md:!bg-transparent max-md:!p-0 max-md:!shadow-none dark:max-md:!bg-transparent">
        <div className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
          {VIEWS.map((v) => (
            <button key={v.key} type="button" onClick={() => setView(v.key)} className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${view === v.key ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600 dark:bg-[#1b2e4b] dark:text-gray-300'}`}>
              {v.label}{count(v.key) !== undefined ? ` (${count(v.key)})` : ''}
            </button>
          ))}
        </div>

        <div className="mb-4 grid grid-cols-2 gap-2 lg:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))_auto]">
          <input className="form-input col-span-2 w-full lg:col-span-1" placeholder="Search by name, mobile or policy number" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="form-select w-full" aria-label="Insurance type" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All types</option>
            <option value="Life">Life</option>
            <option value="Health">Health</option>
            <option value="General">General</option>
          </select>
          <select className="form-select w-full" aria-label="Product" value={product} onChange={(e) => setProduct(e.target.value)}>
            <option value="">All products</option>
            {(summary?.products || []).map((p) => <option key={p.name} value={p.name}>{p.name}</option>)}
          </select>
          <select className="form-select w-full" aria-label="Insurer" value={insurer} onChange={(e) => setInsurer(e.target.value)}>
            <option value="">All insurers</option>
            {(summary?.insurers || []).map((i) => <option key={i.key} value={i.key}>{i.name}</option>)}
          </select>
          <select className="form-select w-full" aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {STATUS_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <button type="button" className={`${BTN} ${BTN_SECONDARY} col-span-2 lg:col-span-1`} onClick={reset} disabled={!anyFilter}>
            <IconRefresh size={16} stroke={1.8} />
            <span>Reset</span>
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-md bg-red-50 p-3 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300">
            {error}{' '}<button type="button" className="font-semibold underline" onClick={() => load(0)}>Try again</button>
          </div>
        )}

        {loading ? (
          <p className="py-10 text-center text-gray-500">Loading your renewals…</p>
        ) : !rows.length && !error ? (
          <div className="py-10 text-center text-gray-500">
            <p className="font-medium">{anyFilter || view !== 'all' ? 'No renewals match this view.' : 'No renewals yet.'}</p>
            {anyFilter || view !== 'all' ? (
              <p className="mt-1 text-sm">
                {view !== 'all' && <button type="button" className="font-semibold text-primary underline" onClick={() => setView('all')}>Show all renewals</button>}
                {view !== 'all' && anyFilter && ' or '}
                {anyFilter && <button type="button" className="font-semibold text-primary underline" onClick={reset}>clear the filters</button>}.
              </p>
            ) : (
              <p className="mt-1 text-sm">
                <button type="button" className="font-semibold text-primary underline" onClick={() => setUploading(true)}>Upload an Excel or CSV file</button> or <button type="button" className="font-semibold text-primary underline" onClick={() => setForm({ open: true, renewal: null })}>add one renewal</button> to get started.
              </p>
            )}
          </div>
        ) : (
          <>
            {/* Phone: one card per renewal */}
            <ul className="divide-y divide-gray-200 md:hidden dark:divide-[#1b2e4b]">
              {rows.map((r) => (
                <li key={r.id} className="min-w-0 py-3">
                  <button type="button" className="block w-full min-w-0 text-left" onClick={() => setDetailId(r.id)}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="break-words font-semibold dark:text-white-light">{r.customer_name}</div>
                        <div className="break-words text-xs text-gray-500">{r.product_name || r.category} · {r.insurer}</div>
                        <div className="break-all text-xs text-gray-500">Policy {r.policy_number}</div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1"><StatusBadge r={r} /><Flags r={r} /></div>
                    </div>
                    <div className="mt-2 flex items-end justify-between gap-2 text-sm">
                      <div>
                        <div>{showDate(r.due_date)}{r.payment_frequency ? ` · ${r.payment_frequency}` : ''}</div>
                        <div className={`text-xs ${r.effective_status === 'Overdue' ? 'text-danger' : 'text-gray-500'}`}>{leftLabel(r)}</div>
                      </div>
                      <div className="font-semibold">{money(r.amount_due)}</div>
                    </div>
                  </button>
                  {callLink(r) && <div className="mt-2 flex justify-end"><QuickActions r={r} size="lg" onBook={setBooking} /></div>}
                </li>
              ))}
            </ul>

            {/* Tablet and desktop: table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="table-hover whitespace-nowrap">
                <thead>
                  <tr>
                    <th>Customer</th><th>Plan / Product</th><th>Insurer</th><th>Renewal due</th><th>Days left</th><th>Amount due</th>
                    <th className="hidden xl:table-cell">Frequency</th><th className="hidden xl:table-cell">Advisor</th><th className="hidden xl:table-cell">Source</th><th>Status</th><th>Contact</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id} className="cursor-pointer" onClick={() => setDetailId(r.id)}>
                      <td>
                        <div className="font-semibold">{r.customer_name}</div>
                        <div className="text-xs text-gray-500">{r.mobile_number || 'No mobile number'}</div>
                      </td>
                      <td>
                        <div className="flex items-center gap-2">
                          <Badge color={CATEGORY_COLORS[r.category] || 'gray'} variant="light" size="xs" className="normal-case">{r.category}</Badge>
                          <span>{r.product_name || '—'}</span>
                        </div>
                        <div className="text-xs text-gray-500">{r.policy_number}</div>
                      </td>
                      <td>{r.insurer}</td>
                      <td>{showDate(r.due_date)}</td>
                      <td><DaysLeft r={r} /></td>
                      <td>{money(r.amount_due)}</td>
                      <td className="hidden xl:table-cell">{r.payment_frequency || '—'}</td>
                      <td className="hidden xl:table-cell">{r.advisor_name || (r.advisor_id === 0 ? 'You' : '—')}</td>
                      <td className="hidden xl:table-cell">{r.data_source}</td>
                      <td><div className="flex items-center gap-2"><StatusBadge r={r} /><Flags r={r} /></div></td>
                      <td><QuickActions r={r} onBook={setBooking} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {rows.length < total && (
              <div className="mt-4 text-center">
                <button type="button" className="btn btn-outline-primary" disabled={more} onClick={() => load(rows.length)}>
                  {more ? 'Loading…' : `Show more (${total - rows.length} left)`}
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <RenewalUpload opened={uploading} onClose={() => setUploading(false)} onSuccess={changed} onOpenHistory={() => { setUploading(false); setHistory(true); }} />
      <RenewalHistory opened={history} onClose={() => setHistory(false)} />
      <ReminderSettings opened={reminders} onClose={() => setReminders(false)} />
      <RenewalForm
        opened={form.open}
        renewal={form.renewal}
        onClose={() => setForm({ open: false, renewal: null })}
        onSaved={() => { changed(); setDetailVersion((n) => n + 1); setDetailId(null); }}
      />
      <RenewalAppointment renewal={booking} onClose={() => setBooking(null)} onBooked={changed} />
      <RenewalDetail
        renewalId={detailId}
        hidden={form.open || !!booking}
        version={detailVersion}
        onClose={() => setDetailId(null)}
        onChanged={changed}
        onEdit={(r) => setForm({ open: true, renewal: r })}
        onBook={setBooking}
      />
    </div>
  );
}
