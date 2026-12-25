'use client';
import { useEffect, useState } from 'react';
import { Loader } from '@mantine/core';
import { IconSearch, IconX, IconMessageCircle, IconUsers, IconBulb } from '@tabler/icons-react';
import { errorText } from '@/components/renewals/renewalApi';

const WITH_CUSTOMER = [['message', 'Write a message', IconMessageCircle], ['meeting', 'Brief me for a meeting', IconUsers], ['opportunity', 'What do they need?', IconBulb]];

// Name a customer, then say what Saarthi should do for them.
export default function CommandBar({ api, onTask }) {
  const [q, setQ] = useState('');
  const [list, setList] = useState(null);
  const [picked, setPicked] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!q.trim() || picked) { setList(null); setError(''); return undefined; }
    let live = true;
    const timer = setTimeout(async () => {
      try {
        const rows = await api.customers(q);
        if (live) { setList(rows); setError(''); }
      } catch (err) {
        if (live) setError(errorText(err, 'Could not load your customers. Please try again.'));
      }
    }, 300);
    return () => { live = false; clearTimeout(timer); };
  }, [q, picked, api]);

  const clear = () => { setPicked(null); setQ(''); };

  return (
    <div>
      <div className="flex items-center gap-3 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 backdrop-blur focus-within:border-sky-300">
        <IconSearch size={20} className="shrink-0 text-sky-300" />
        {picked ? (
          <span className="min-w-0 flex-1 truncate font-semibold text-white">{picked.name}</span>
        ) : (
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search a customer" placeholder="Type a customer's name…"
            className="w-full min-w-0 bg-transparent text-base text-white outline-none placeholder:text-slate-400" />
        )}
        {(q || picked) && <button type="button" onClick={clear} aria-label="Clear" className="shrink-0 text-slate-300"><IconX size={18} /></button>}
      </div>

      {error && <p className="mt-2 text-sm text-rose-300">{error}</p>}
      {!picked && q.trim() && !error && (
        <div className="mt-2 max-h-56 overflow-y-auto rounded-2xl border border-white/10 bg-[#0d1330] p-1">
          {!list && <div className="flex justify-center py-3"><Loader size="sm" /></div>}
          {list?.length === 0 && <p className="px-3 py-2 text-sm text-slate-400">No customer found.</p>}
          {list?.map((c) => (
            <button key={c.id} type="button" onClick={() => setPicked(c)} className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-white hover:bg-white/10 focus-visible:bg-white/10">
              <span className="min-w-0 truncate">{c.name}</span><span className="shrink-0 text-xs text-slate-400">{c.mobile}</span>
            </button>
          ))}
        </div>
      )}
      {picked && (
        <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {WITH_CUSTOMER.map(([task, label, Icon]) => (
            <button key={task} type="button" onClick={() => { onTask(task, picked); clear(); }} className="flex items-center justify-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-slate-900">
              <Icon size={16} className="text-indigo-600" /> {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
