'use client';
import { Badge } from '@mantine/core';
import { IconBellRinging, IconCloudUpload, IconHistory, IconPlus } from '@tabler/icons-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { renewalApi, errorText, money, showDate, leftLabel, STATUS_COLORS, CATEGORY_COLORS } from './renewalApi';
import RenewalUpload from './RenewalUpload';
import RenewalForm from './RenewalForm';
import RenewalDetail from './RenewalDetail';
import RenewalHistory from './RenewalHistory';
import ReminderSettings from './ReminderSettings';

const PAGE = 50;

// One look for every action button: same height, icon + label, the main action filled and the rest quiet.
const BTN = 'inline-flex h-10 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-4 text-sm font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/40';
const BTN_PRIMARY = 'bg-primary text-white shadow-sm hover:bg-primary/90 active:scale-[0.98]';
const BTN_SECONDARY = 'border border-gray-200 bg-white text-gray-700 hover:border-primary/40 hover:bg-primary/5 hover:text-primary dark:border-[#253b5c] dark:bg-[#0e1726] dark:text-gray-200 dark:hover:bg-[#1b2e4b]';

const pad = (n) => String(n).padStart(2, '0');
const dateText = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const inDays = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return dateText(d);
};

// The windows on the cards and tabs. "30 days" is part of "60 days" and "All"; they are never added together.
const VIEWS = [
  { key: 'all', label: 'All renewals', params: () => ({}) },
  { key: '60', label: 'Next 60 days', params: () => ({ status: 'Pending', from: dateText(new Date()), to: inDays(60) }) },
  { key: '30', label: 'Next 30 days', params: () => ({ status: 'Pending', from: dateText(new Date()), to: inDays(30) }) },
  { key: 'overdue', label: 'Past due', params: () => ({ status: 'Overdue' }) },
];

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

export default function RenewalsView() {
  const [view, setView] = useState('all');
  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState({});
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

  // Search waits until the person stops typing.
  useEffect(() => {
    const t = setTimeout(() => setSearch(q.trim()), 350);
    return () => clearTimeout(t);
  }, [q]);

  const paramsFor = useCallback(
    (key) => ({ ...VIEWS.find((v) => v.key === key).params(), ...(category ? { category } : {}), ...(search ? { q: search } : {}) }),
    [category, search]
  );

  const load = useCallback(
    async (offset = 0) => {
      offset ? setMore(true) : setLoading(true);
      setError('');
      try {
        const data = await renewalApi.list({ ...paramsFor(view), limit: PAGE, offset });
        setRows((old) => (offset ? [...old, ...data.renewals] : data.renewals));
        setTotal(data.total);
      } catch (err) {
        setError(errorText(err, 'Could not load your renewals. Please try again.'));
      } finally {
        setLoading(false);
        setMore(false);
      }
    },
    [view, paramsFor]
  );

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(0); }, [load, refresh]);

  // The four numbers on top follow the search and category, not the tab.
  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const out = await Promise.all(VIEWS.map((v) => renewalApi.list({ ...paramsFor(v.key), limit: 1 })));
        if (live) setCounts(Object.fromEntries(VIEWS.map((v, i) => [v.key, out[i].total])));
      } catch (_) {
        if (live) setCounts({});
      }
    })();
    return () => { live = false; };
  }, [paramsFor, refresh]);

  const changed = () => setRefresh((n) => n + 1);

  const cards = useMemo(() => [{ ...VIEWS[0], tone: 'text-primary' }, { ...VIEWS[1], tone: 'text-success' }, { ...VIEWS[2], tone: 'text-warning' }, { ...VIEWS[3], tone: 'text-danger' }], []);
  const filtered = !!(search || category || view !== 'all');

  return (
    <div className="min-w-0">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-xl font-semibold dark:text-white-light">Renewals</h1>
          <p className="text-sm text-gray-500">Track, manage and grow your renewal business.</p>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-center sm:justify-end">
          <button type="button" className={`${BTN} ${BTN_PRIMARY} col-span-2 sm:col-span-1`} onClick={() => setUploading(true)}>
            <IconCloudUpload size={18} stroke={1.8} />
            <span>Upload renewals</span>
            <span className="hidden rounded bg-white/20 px-1.5 py-0.5 text-[11px] font-medium lg:inline">Excel / CSV</span>
          </button>
          <button type="button" className={`${BTN} ${BTN_SECONDARY}`} onClick={() => setForm({ open: true, renewal: null })}>
            <IconPlus size={18} stroke={1.8} className="text-primary" />
            <span>Add renewal</span>
          </button>
          <button type="button" className={`${BTN} ${BTN_SECONDARY}`} onClick={() => setHistory(true)}>
            <IconHistory size={18} stroke={1.8} className="text-primary" />
            <span>Upload history</span>
          </button>
          <button type="button" className={`${BTN} ${BTN_SECONDARY}`} onClick={() => setReminders(true)}>
            <IconBellRinging size={18} stroke={1.8} className="text-primary" />
            <span>Reminders</span>
          </button>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((c) => (
          <button key={c.key} type="button" onClick={() => setView(c.key)} className={`panel min-w-0 p-3 text-left transition sm:p-4 ${view === c.key ? 'ring-2 ring-primary/40' : ''}`}>
            <div className="truncate text-xs text-gray-500 sm:text-sm">{c.label}</div>
            <div className={`mt-1 text-2xl font-bold sm:text-3xl ${c.tone}`}>{counts[c.key] ?? '–'}</div>
          </button>
        ))}
      </div>

      <div className="panel mt-0 max-md:!border-0 max-md:!bg-transparent max-md:!p-0 max-md:!shadow-none dark:max-md:!bg-transparent">
        <div className="-mx-1 mb-3 flex gap-2 overflow-x-auto px-1 pb-1">
          {VIEWS.map((v) => (
            <button key={v.key} type="button" onClick={() => setView(v.key)} className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-sm ${view === v.key ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600 dark:bg-[#1b2e4b] dark:text-gray-300'}`}>
              {v.label}{counts[v.key] !== undefined ? ` (${counts[v.key]})` : ''}
            </button>
          ))}
        </div>

        <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <input className="form-input w-full sm:col-span-2" placeholder="Search by name, mobile or policy number" value={q} onChange={(e) => setQ(e.target.value)} />
          <select className="form-select w-full" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All insurance types</option>
            <option value="Life">Life</option>
            <option value="Health">Health</option>
            <option value="General">General</option>
          </select>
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
            <p className="font-medium">{filtered ? 'No renewals match this view.' : 'No renewals yet.'}</p>
            {!filtered && (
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
                <li key={r.id} className="min-w-0">
                  <button type="button" className="block w-full min-w-0 py-3 text-left" onClick={() => setDetailId(r.id)}>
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
                </li>
              ))}
            </ul>

            {/* Tablet and desktop: table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="table-hover whitespace-nowrap">
                <thead>
                  <tr>
                    <th>Customer</th><th>Plan / Product</th><th>Insurer</th><th>Renewal due</th><th>Days left</th><th>Amount due</th>
                    <th className="hidden xl:table-cell">Frequency</th><th className="hidden xl:table-cell">Advisor</th><th className="hidden xl:table-cell">Source</th><th>Status</th>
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
                      <td className={r.effective_status === 'Overdue' ? 'font-semibold text-danger' : ''}>{leftLabel(r) || '—'}</td>
                      <td>{money(r.amount_due)}</td>
                      <td className="hidden xl:table-cell">{r.payment_frequency || '—'}</td>
                      <td className="hidden xl:table-cell">{r.advisor_name || (r.advisor_id === 0 ? 'You' : '—')}</td>
                      <td className="hidden xl:table-cell">{r.data_source}</td>
                      <td><div className="flex items-center gap-2"><StatusBadge r={r} /><Flags r={r} /></div></td>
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
        onSaved={() => { changed(); setDetailVersion((n) => n + 1); }}
      />
      <RenewalDetail
        renewalId={detailId}
        version={detailVersion}
        onClose={() => setDetailId(null)}
        onChanged={changed}
        onEdit={(r) => setForm({ open: true, renewal: r })}
      />
    </div>
  );
}
