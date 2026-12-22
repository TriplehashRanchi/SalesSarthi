'use client';
// Plan / product name box: suggests saved names (also when the spelling is a little off), adds new ones, and lets
// the admin rename or delete them. Everything opens inside the form itself, never as a second popup.
import { useCallback, useEffect, useId, useState } from 'react';
import axios from 'axios';
import { IconPencil, IconPlus, IconTrash } from '@tabler/icons-react';
import { authHeaders } from '@/utils/authHeaders';
import { isLikelySame, matchPlans, planKey } from './planMatch';

const base = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/plan-names`;
const messageOf = (err, fallback) => err?.response?.data?.message || (err?.response ? fallback : 'Could not reach the server. Please check your internet and try again.');
const usedText = (p) => [p.customers && `${p.customers} customer${p.customers === 1 ? '' : 's'}`, p.renewals && `${p.renewals} renewal${p.renewals === 1 ? '' : 's'}`].filter(Boolean).join(' and ');
const SMALL = 'rounded-md border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-600';

// One row of the manage list, with its rename and delete steps.
function ManageRow({ plan, plans, onDone }) {
  const [mode, setMode] = useState(''); // '' | 'rename' | 'delete'
  const [name, setName] = useState(plan.name);
  const [replace, setReplace] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inUse = usedText(plan);

  const send = async (method, body) => {
    setBusy(true); setError('');
    try {
      const { data } = await axios({ method, url: `${base}/${plan.id}`, data: body, headers: await authHeaders() });
      setMode('');
      await onDone(plan.name, data.name);
    } catch (err) {
      setError(messageOf(err, 'Could not save. Please try again.'));
    } finally {
      setBusy(false);
    }
  };
  const onEnter = (fn) => (e) => { if (e.key === 'Enter') { e.preventDefault(); fn(); } };
  const rename = () => { if (name.trim()) send('put', { name }); };
  const newName = replace === '__new__' ? name.trim() : replace;

  return (
    <li className="py-2">
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <div className="break-words text-sm">{plan.name}</div>
          <div className="text-xs text-gray-500">{inUse ? `Used by ${inUse}` : 'Not used yet'}</div>
        </div>
        <button type="button" className="rounded p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-700" aria-label={`Rename ${plan.name}`} onClick={() => { setName(plan.name); setError(''); setMode('rename'); }}><IconPencil size={16} /></button>
        <button type="button" className="rounded p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20" aria-label={`Delete ${plan.name}`} onClick={() => { setName(''); setReplace(''); setError(''); setMode('delete'); }}><IconTrash size={16} /></button>
      </div>

      {mode === 'rename' && (
        <div className="mt-2 space-y-2">
          <input className="form-input w-full" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={onEnter(rename)} maxLength={100} aria-label="New plan name" autoFocus />
          {inUse && <p className="text-xs text-gray-500">The new spelling will also be applied to {inUse}.</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="rounded-md bg-blue-600 px-3 py-1.5 text-sm text-white disabled:opacity-60" disabled={busy || !name.trim()} onClick={rename}>{busy ? 'Saving…' : 'Save'}</button>
            <button type="button" className={SMALL} disabled={busy} onClick={() => setMode('')}>Cancel</button>
          </div>
        </div>
      )}

      {mode === 'delete' && (
        <div className="mt-2 space-y-2 rounded-md border border-red-200 p-2 dark:border-red-900">
          {inUse ? (
            <>
              <p className="text-sm">This plan is used by <b>{inUse}</b>. What should they have instead?</p>
              <select className="form-select w-full" value={replace} onChange={(e) => setReplace(e.target.value)} aria-label="Replace with">
                <option value="">Choose…</option>
                <option value="__new__">Type a new name</option>
                <option value="__clear__">Leave the plan name empty</option>
                {plans.filter((p) => p.id !== plan.id).map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
              </select>
              {replace === '__new__' && <input className="form-input w-full" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={onEnter(() => newName && send('delete', { replace_with: newName }))} maxLength={100} aria-label="Replacement plan name" placeholder="New plan name" />}
            </>
          ) : <p className="text-sm">Delete this plan name?</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="rounded-md bg-red-600 px-3 py-1.5 text-sm text-white disabled:opacity-60" disabled={busy || (!!inUse && !newName)}
              onClick={() => send('delete', !inUse ? {} : replace === '__clear__' ? { clear: true } : { replace_with: newName })}>
              {busy ? 'Deleting…' : inUse && replace !== '__clear__' ? 'Replace and delete' : 'Delete'}
            </button>
            <button type="button" className={SMALL} disabled={busy} onClick={() => setMode('')}>Cancel</button>
          </div>
        </div>
      )}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </li>
  );
}

export default function PlanNameInput({ value, onChange, label = 'Plan / product', className = '' }) {
  const id = useId();
  const [plans, setPlans] = useState([]);
  const [canManage, setCanManage] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [managing, setManaging] = useState(false);
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');
  const text = value || '';

  // If the list cannot be loaded the box still works as a normal text field.
  const load = useCallback(async () => {
    try {
      const { data } = await axios.get(base, { headers: await authHeaders() });
      setPlans(data.plans || []);
      setCanManage(!!data.can_manage);
    } catch (_) { /* suggestions only */ }
  }, []);
  useEffect(() => { load(); }, [load]);

  const key = planKey(text);
  const exact = key && plans.find((p) => planKey(p.name) === key);
  const matches = matchPlans(plans, text);
  const options = [...matches.map((p) => ({ name: p.name })), ...(key && !exact ? [{ name: text.trim(), isNew: true }] : [])];
  const similar = key && !exact ? plans.find((p) => isLikelySame(p.name, text)) : null;

  const pick = async (option) => {
    setOpen(false); setActive(-1); setError('');
    onChange(option.name);
    if (!option.isNew) return;
    try {
      await axios.post(base, { name: option.name }, { headers: await authHeaders() });
      await load();
    } catch (err) {
      setError(messageOf(err, 'Could not add this plan. Please try again.'));
    }
  };

  const onKeyDown = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setOpen(true); setActive((i) => Math.min(i + 1, options.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((i) => Math.max(i - 1, 0)); }
    else if (e.key === 'Enter' && open && options[active]) { e.preventDefault(); pick(options[active]); }
    else if (e.key === 'Escape' && open) { e.preventDefault(); e.stopPropagation(); setOpen(false); }
  };

  // Leaving the box: the same plan typed with other capitals or spaces takes the saved spelling.
  const onBlur = () => {
    setOpen(false); setActive(-1);
    if (exact && exact.name !== text) onChange(exact.name);
  };

  const afterChange = async (oldName, newName) => {
    if (planKey(text) === planKey(oldName)) onChange(newName || '');
    await load();
  };

  const shown = plans.filter((p) => planKey(p.name).includes(planKey(search)));

  return (
    <div className={`min-w-0 ${className}`}>
      <div className="mb-1 flex items-center justify-between gap-2">
        <label htmlFor={id} className="mb-0 text-sm font-medium">{label}</label>
        {canManage && <button type="button" className="text-xs text-blue-600 underline" onClick={() => { setSearch(''); setManaging((m) => !m); }}>{managing ? 'Close' : 'Edit plan list'}</button>}
      </div>
      <div className="relative">
        <input id={id} className="form-input w-full" value={text} maxLength={100} autoComplete="off" placeholder="Type or choose a plan"
          role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list"
          onChange={(e) => { onChange(e.target.value); setOpen(true); setActive(-1); }}
          onFocus={() => setOpen(true)} onClick={() => setOpen(true)} onBlur={onBlur} onKeyDown={onKeyDown} />
        {open && options.length > 0 && (
          <ul id={`${id}-list`} role="listbox" className="absolute left-0 right-0 z-50 mt-1 max-h-56 overflow-y-auto rounded-md border border-gray-200 bg-white py-1 shadow-lg dark:border-gray-700 dark:bg-gray-800">
            {options.map((o, i) => (
              // mousedown is stopped so the box keeps focus and the list stays open until the choice is made
              <li key={o.isNew ? '__new__' : o.name} role="option" aria-selected={i === active} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(o)}
                className={`flex cursor-pointer items-center gap-2 break-words px-3 py-2 text-sm hover:bg-blue-50 dark:hover:bg-gray-700 ${i === active ? 'bg-blue-50 dark:bg-gray-700' : ''}`}>
                {o.isNew ? <><IconPlus size={14} className="shrink-0 text-blue-600" /><span className="min-w-0 break-words text-blue-600">Add “{o.name}” as a new plan</span></> : <span className="min-w-0 break-words">{o.name}</span>}
              </li>
            ))}
          </ul>
        )}
      </div>
      {similar && !open && (
        <p className="mt-1 text-xs text-amber-600">Did you mean <button type="button" className="font-semibold underline" onClick={() => onChange(similar.name)}>{similar.name}</button>?</p>
      )}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}

      {managing && (
        <div className="mt-2 rounded-md border border-gray-200 p-2 dark:border-gray-700">
          <input className="form-input w-full" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} placeholder="Search plan names" aria-label="Search plan names" />
          {shown.length ? (
            <ul className="mt-1 max-h-72 divide-y divide-gray-100 overflow-y-auto dark:divide-gray-800">
              {shown.map((p) => <ManageRow key={p.id} plan={p} plans={plans} onDone={afterChange} />)}
            </ul>
          ) : <p className="py-3 text-center text-sm text-gray-500">No plan names found.</p>}
        </div>
      )}
    </div>
  );
}
