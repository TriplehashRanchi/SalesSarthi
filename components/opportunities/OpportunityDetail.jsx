'use client';
// One opportunity: why it was found, what to say, and what happened.
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { Badge, Button, Loader, Modal, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { showNotification } from '@mantine/notifications';
import { errorText, showDate, showDateTime } from '@/components/renewals/renewalApi';
import { opportunityApi, PRIORITY_COLORS, PRIORITY_LABELS, amount, drafts, whatsapp } from './opportunityApi';

const tomorrow = () => new Date(Date.now() + 86400000 - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const Section = ({ title, children }) => (
  <div>
    <div className="mb-1 text-xs font-bold uppercase tracking-wide text-gray-500">{title}</div>
    {children}
  </div>
);
const ACTION_TEXT = { Contacted: 'Customer contacted', Meeting: 'Meeting held', Proposal: 'Proposal presented', Resolved: 'Need addressed', Dismissed: 'Marked not relevant', Snoozed: 'Snoozed' };

export default function OpportunityDetail({ id, onClose, onChanged, isTeam }) {
  const isPhone = useMediaQuery('(max-width: 639px)');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [date, setDate] = useState(tomorrow());
  const [note, setNote] = useState('');
  const [message, setMessage] = useState('');

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const d = await opportunityApi.get(id);
      setData(d); setMessage(drafts(d.opportunity).message);
    } catch (err) { setError(errorText(err, 'Could not open this opportunity. Please try again.')); }
  }, [id]);
  useEffect(() => { setData(null); setError(''); setNote(''); setDate(tomorrow()); load(); }, [load]);

  const o = data?.opportunity;
  const run = async (fn, done) => {
    setBusy(true); setError('');
    try {
      await fn();
      showNotification({ message: done, color: 'green' });
      setNote('');
      await load();
      onChanged?.();
    } catch (err) { setError(errorText(err, 'Could not save. Please try again.')); }
    setBusy(false);
  };
  const mark = (status) => {
    if (status === 'Snoozed' && !date) return setError('Please choose a date first.');
    return run(() => opportunityApi.status(o.id, { status, note, snooze_until: date }), `${ACTION_TEXT[status]}. Saved.`);
  };
  const book = () => run(
    () => opportunityApi.book({ customer_id: o.customer_id, appointment_date: new Date(`${date}T11:00`).toISOString(), appointment_type: o.type === 'renewal' ? 'Renewal discussion' : 'Financial review', notes: note || o.summary }),
    'Appointment booked for 11:00 on the chosen date.');

  const d = o ? drafts(o) : null;
  return (
    <Modal opened={!!id} onClose={() => !busy && onClose()} title="Why this opportunity?" size="lg" centered fullScreen={isPhone}>
      {error && <Text size="sm" color="red" mb="sm">{error}</Text>}
      {!o ? (!error && <div className="flex justify-center py-8"><Loader /></div>) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-lg font-bold">{o.title}</div>
              <div className="text-sm text-gray-500">{o.customer_name}{o.mobile ? ` · ${o.mobile}` : ''}</div>
            </div>
            <div className="flex gap-2">
              <Badge color={PRIORITY_COLORS[o.priority]}>{PRIORITY_LABELS[o.priority]}</Badge>
              <Badge variant="outline">{o.status}</Badge>
            </div>
          </div>
          <div className="rounded-lg bg-blue-50 p-3 text-sm font-semibold text-blue-900 dark:bg-blue-900/20 dark:text-blue-200">{o.summary}{o.due_date ? ` · ${showDate(o.due_date)}` : ''}</div>

          <Section title="Based on">
            <div className="space-y-2">
              {o.evidence.map((e, i) => (
                <div key={i} className="rounded-md border border-gray-200 p-2 text-sm dark:border-gray-700">
                  <div className="font-semibold">{e.label}</div>
                  {e.required > 0 && !e.verify && (
                    <div className="mt-1 grid grid-cols-3 gap-2 text-xs">
                      <div><div className="text-gray-500">Required</div><div className="font-semibold">{amount(e.required)}</div></div>
                      <div><div className="text-gray-500">In place</div><div className="font-semibold">{amount(e.existing)}</div></div>
                      <div><div className="text-gray-500">Gap</div><div className="font-semibold text-red-600">{amount(e.gap)}</div></div>
                    </div>
                  )}
                  {e.verify && <div className="text-xs text-gray-500">No figures were recorded. Please verify with the customer.</div>}
                  {e.amount > 0 && <div className="text-xs">Amount: {amount(e.amount)}{e.emi ? ` · EMI ${amount(e.emi)} a month` : ''}</div>}
                  <div className="mt-1 text-xs text-gray-500">{e.source}{e.date ? ` · ${showDate(e.date)}` : ''}</div>
                </div>
              ))}
            </div>
          </Section>

          <Section title="What to say on the call">
            <ul className="list-disc space-y-1 pl-5 text-sm">{d.script.map((s) => <li key={s}>{s}</li>)}</ul>
          </Section>
          {d.agenda.length > 0 && (
            <Section title="Meeting agenda">
              <ol className="list-decimal space-y-1 pl-5 text-sm">{d.agenda.map((s) => <li key={s}>{s}</li>)}</ol>
            </Section>
          )}
          <Section title="WhatsApp draft (you can edit it)">
            <textarea className="form-textarea w-full text-sm" rows={3} value={message} onChange={(e) => setMessage(e.target.value)} />
          </Section>
          <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
            {o.mobile && <Button component="a" href={`tel:${o.mobile}`}>Call</Button>}
            {o.mobile && <Button component="a" color="green" href={whatsapp(o, message)} target="_blank" rel="noopener noreferrer">WhatsApp</Button>}
            {!isTeam && ['retirement', 'child', 'emergency', 'wealth', 'loans', 'tax', 'estate', 'kundli_followup'].includes(o.type) && <Button component={Link} href="/financial-kundli" variant="default">Financial Kundli</Button>}
            {o.type === 'renewal' && <Button component={Link} href={isTeam ? '/userrenewals' : '/renewals'} variant="default">Open renewals</Button>}
          </div>

          <Section title="Next step">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <input type="date" className="form-input" value={date} min={o.due_date ? undefined : tomorrow()} onChange={(e) => setDate(e.target.value)} aria-label="Date for appointment, follow-up or snooze" />
              <input className="form-input" placeholder="Note (optional)" value={note} maxLength={500} onChange={(e) => setNote(e.target.value)} />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {o.customer_id && <Button variant="light" disabled={busy} onClick={book}>Book appointment</Button>}
              {o.customer_id && <Button variant="light" disabled={busy} onClick={() => run(() => opportunityApi.followUp(o.id, { date, note }), 'Follow-up created.')}>Create follow-up</Button>}
              <Button variant="default" disabled={busy} onClick={() => mark('Snoozed')}>Snooze till date</Button>
            </div>
          </Section>
          <Section title="What happened">
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              <Button variant="default" disabled={busy} onClick={() => mark('Contacted')}>Contacted</Button>
              <Button variant="default" disabled={busy} onClick={() => mark('Meeting')}>Meeting done</Button>
              <Button variant="default" disabled={busy} onClick={() => mark('Proposal')}>Proposal shared</Button>
              <Button color="green" disabled={busy} onClick={() => mark('Resolved')}>Resolved</Button>
              <Button variant="subtle" color="gray" className="col-span-2" disabled={busy} onClick={() => mark('Dismissed')}>Not relevant</Button>
            </div>
          </Section>

          {data.history.length > 0 && (
            <Section title="History">
              <ul className="space-y-1 text-xs text-gray-600 dark:text-gray-400">
                {data.history.map((x, i) => <li key={i}>{showDateTime(x.created_at)} · {ACTION_TEXT[x.action] || x.action}{x.note ? ` · ${x.note}` : ''}</li>)}
              </ul>
            </Section>
          )}
        </div>
      )}
    </Modal>
  );
}
