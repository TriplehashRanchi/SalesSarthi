'use client';
// One renewal with every standard field, its history, data that differs between sources, and payment confirmation.
import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Loader, Modal, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { showNotification } from '@mantine/notifications';
import { IconAlertTriangle } from '@tabler/icons-react';
import { renewalApi, errorText, money, showDate, showDateTime, leftLabel, STATUS_COLORS, CATEGORY_COLORS, FIELD_LABELS } from './renewalApi';

const METHODS = [
  ['insurer_receipt', 'Receipt or acknowledgement from the insurer'],
  ['insurer_email', 'Confirmation email from the insurer'],
  ['insurer_api', "Confirmed by the insurer's system"],
  ['bank_statement', 'Seen in the bank statement'],
  ['advisor_verified', 'I have seen the proof'],
];
const METHOD_LABEL = Object.fromEntries(METHODS);

// A line of plain words for each thing in the history.
const describe = (e) => {
  const d = e.detail || {};
  const val = (field, v) => (field === 'due_date' || field === 'policy_expiry_date' ? showDate(v) : field === 'amount_due' ? money(v) : v ?? '—');
  switch (e.event_type) {
    case 'created': return `Added${d.source ? ` (${d.source}${d.source_ref ? `: ${d.source_ref}` : ''})` : ''}.`;
    case 'updated': return `Updated: ${(d.changes || []).map((c) => `${FIELD_LABELS[c.field] || c.field} ${c.from === null || c.from === undefined ? 'set to' : `changed from ${val(c.field, c.from)} to`} ${val(c.field, c.to)}`).join('; ')}.`;
    case 'conflict_raised': return `${d.source || 'Another source'} gave a different ${(FIELD_LABELS[d.field] || d.field).toLowerCase()} (${val(d.field, d.proposed)}). The saved value (${val(d.field, d.current)}) was kept.`;
    case 'conflict_resolved': return `${FIELD_LABELS[d.field] || d.field}: ${d.decision === 'accept' ? 'the new value was used' : 'the saved value was kept'}.`;
    case 'payment_confirmed': return `Marked ${d.status} on ${showDate(d.paid_on)} (${METHOD_LABEL[d.method] || d.method}${d.reference ? `, ${d.reference}` : ''}).`;
    case 'next_cycle_created': return `Next renewal scheduled for ${showDate(d.due_date)}.`;
    case 'promise_to_pay': return `Customer promised to pay.${d.note ? ` ${d.note}` : ''}`;
    case 'payment_link_clicked': return 'Customer opened the payment link.';
    case 'payment_link_sent': return 'Payment link sent.';
    case 'reminder_sent': return `Reminder sent to the advisor: ${d.label || d.stage}.`;
    case 'reported_paid_unverified': return `The file said "${d.reported}". Not counted until the payment is confirmed with proof.`;
    default: return e.event_type;
  }
};

// The advisor reads and sends this themselves: nothing is sent to the customer automatically.
const whatsappText = (r) =>
  `Hello ${String(r.customer_name || '').trim().split(/\s+/)[0]}, this is a reminder that your ${r.insurer} ${r.product_name || 'policy'} (policy no. ${r.policy_number}) is due for renewal on ${showDate(r.due_date)}${r.amount_due ? `. The premium is ${money(r.amount_due)}` : ''}. Please let me know a convenient time to complete it.`;

function Row({ label, children }) {
  return (
    <div className="min-w-0 border-b border-gray-100 py-2 dark:border-gray-800">
      <div className="text-xs text-gray-500">{label}</div>
      <div className="break-words text-sm">{children || '—'}</div>
    </div>
  );
}

export default function RenewalDetail({ renewalId, version = 0, onClose, onChanged, onEdit }) {
  const isPhone = useMediaQuery('(max-width: 639px)');
  const opened = !!renewalId;
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState(false);
  const [pay, setPay] = useState({ status: 'Paid', method: '', paid_on: '', reference: '', note: '' });

  const load = useCallback(async () => {
    if (!renewalId) return;
    try { setData(await renewalApi.get(renewalId)); setError(''); } catch (err) { setError(errorText(err, 'Could not open this renewal. Please try again.')); }
  }, [renewalId, version]);
  useEffect(() => { setData(null); setPaying(false); setError(''); load(); }, [load]);

  const run = async (fn, okMessage) => {
    setBusy(true); setError('');
    try {
      await fn();
      if (okMessage) showNotification({ title: 'Saved', message: okMessage, color: 'green' });
      await load();
      onChanged?.();
    } catch (err) {
      setError(errorText(err, 'Could not save. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const r = data?.renewal;
  const open = (data?.conflicts || []).filter((c) => c.status === 'Open');
  const canConfirm = r && r.status !== 'Renewed';
  const statusOptions = r?.status === 'Paid' ? ['Renewed'] : ['Paid', 'Renewed'];

  const startPay = () => {
    setPay({ status: statusOptions[0], method: '', paid_on: new Date().toISOString().slice(0, 10), reference: '', note: '' });
    setPaying(true);
  };

  return (
    <Modal opened={opened} onClose={() => !busy && onClose()} title="Renewal details" size="lg" centered fullScreen={isPhone}>
      {!data && !error && <div className="py-10 text-center"><Loader size="sm" /></div>}
      {error && (
        <div className="mb-3 flex gap-2 rounded-md bg-red-50 p-2 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300">
          <IconAlertTriangle size={16} className="mt-0.5 shrink-0" /><span>{error}</span>
        </div>
      )}
      {r && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="break-words text-lg font-semibold">{r.customer_name}</div>
              <div className="text-sm text-gray-500">{r.insurer} · {r.policy_number}</div>
            </div>
            <div className="flex flex-wrap items-center gap-1">
              <Badge color={CATEGORY_COLORS[r.category] || 'gray'} variant="light" className="normal-case">{r.category}</Badge>
              <Badge color={STATUS_COLORS[r.effective_status] || 'gray'} variant="light" className="normal-case">{r.effective_status}</Badge>
              <Badge color={r.verified ? 'green' : 'gray'} variant="outline" className="normal-case">{r.verified ? 'Verified' : 'Not verified yet'}</Badge>
            </div>
          </div>
          {leftLabel(r) && <Text size="sm" color={r.effective_status === 'Overdue' ? 'red' : 'dimmed'}>{leftLabel(r)}</Text>}

          <div className="grid grid-cols-1 gap-x-4 sm:grid-cols-2">
            <Row label="Customer name">{r.customer_name}</Row>
            <Row label="Mobile number">{r.mobile_number}</Row>
            <Row label="Insurance company">{r.insurer}</Row>
            <Row label="Policy number">{r.policy_number}</Row>
            <Row label="Insurance type">{r.category}</Row>
            <Row label="Plan / product">{r.product_name}</Row>
            <Row label="Renewal due date">{showDate(r.due_date)}</Row>
            <Row label="Amount due">{money(r.amount_due)}</Row>
            <Row label="Payment frequency">{r.payment_frequency}</Row>
            <Row label={r.category === 'Life' ? 'Policy end / maturity date' : 'Policy expiry date'}>{showDate(r.policy_expiry_date)}</Row>
            <Row label="Assigned advisor">{r.advisor_name || (r.advisor_id === 0 ? 'You (account owner)' : null)}</Row>
            <Row label="Renewal status">{r.effective_status}{r.status === 'Pending' && r.effective_status === 'Overdue' ? ' (not paid, due date passed)' : ''}</Row>
            <Row label="Data source">{r.data_source}{r.source_ref ? ` · ${r.source_ref}` : ''}</Row>
            <Row label="Last updated">{showDateTime(r.last_updated)}</Row>
            {r.confirmation_method && <Row label="Payment confirmed">{`${showDate(r.confirmed_on)} · ${METHOD_LABEL[r.confirmation_method] || r.confirmation_method}${r.confirmation_ref ? ` · ${r.confirmation_ref}` : ''}`}</Row>}
          </div>

          {open.length > 0 && (
            <div className="rounded-md border border-yellow-300 bg-yellow-50 p-3 dark:border-yellow-700 dark:bg-yellow-900/10">
              <Text size="sm" weight={600} mb={4}>Another source gave different details</Text>
              <div className="space-y-3">
                {open.map((c) => {
                  const show = (v) => (c.field.endsWith('date') ? showDate(v) : c.field === 'amount_due' ? money(v) : v);
                  return (
                    <div key={c.id} className="text-sm">
                      <div><b>{FIELD_LABELS[c.field] || c.field}:</b> saved {show(c.current_value)}, {c.proposed_source === 'Manual' ? 'file' : c.proposed_source.toLowerCase()} says {show(c.proposed_value)}</div>
                      <div className="mt-1 flex flex-wrap gap-2">
                        <Button size="xs" compact variant="default" disabled={busy} onClick={() => run(() => renewalApi.resolve(c.id, 'keep'), 'The saved value was kept.')}>Keep saved value</Button>
                        <Button size="xs" compact disabled={busy} onClick={() => run(() => renewalApi.resolve(c.id, 'accept'), 'The new value is now used.')}>Use the new value</Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {paying ? (
            <div className="rounded-md border border-gray-200 p-3 dark:border-gray-700">
              <Text size="sm" weight={600}>Confirm payment</Text>
              <Text size="xs" color="dimmed" mb="xs">Only mark it when you have proof. A promise to pay or a click on the payment link is not a payment.</Text>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <select className="form-select w-full" value={pay.status} onChange={(e) => setPay({ ...pay, status: e.target.value })}>
                  {statusOptions.map((s) => <option key={s} value={s}>{s === 'Paid' ? 'Premium paid' : 'Policy renewed'}</option>)}
                </select>
                <input type="date" className="form-input w-full" value={pay.paid_on} max={new Date().toISOString().slice(0, 10)} onChange={(e) => setPay({ ...pay, paid_on: e.target.value })} />
                <select className="form-select w-full sm:col-span-2" value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>
                  <option value="">How do you know it was paid?</option>
                  {METHODS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                </select>
                <input className="form-input w-full sm:col-span-2" placeholder="Receipt no., transaction no. or email subject" value={pay.reference} onChange={(e) => setPay({ ...pay, reference: e.target.value })} maxLength={100} />
              </div>
              <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button variant="default" onClick={() => setPaying(false)} disabled={busy}>Cancel</Button>
                <Button color="green" loading={busy} onClick={() => run(async () => { await renewalApi.confirm(r.id, pay); setPaying(false); }, pay.status === 'Paid' ? 'Marked as paid.' : 'Marked as renewed.')}>Confirm</Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
              {canConfirm && <Button color="green" onClick={startPay} disabled={busy}>{r.status === 'Paid' ? 'Confirm renewal' : 'Confirm payment'}</Button>}
              <Button variant="default" onClick={() => onEdit?.(r)} disabled={busy}>Edit details</Button>
              {r.mobile_number && (
                <>
                  <Button component="a" href={`tel:${r.mobile_number}`} variant="default">Call</Button>
                  <Button component="a" href={`https://wa.me/91${r.mobile_number.slice(-10)}?text=${encodeURIComponent(whatsappText(r))}`} target="_blank" rel="noopener noreferrer" variant="default">WhatsApp</Button>
                </>
              )}
              {r.status === 'Pending' && <Button variant="subtle" disabled={busy} onClick={() => run(() => renewalApi.signal(r.id, 'promise_to_pay', ''), 'Saved. It is still unpaid until you confirm the payment.')}>Customer promised to pay</Button>}
            </div>
          )}

          <div>
            <Text size="sm" weight={600} mb={4}>History</Text>
            <ul className="max-h-56 space-y-2 overflow-y-auto text-sm">
              {data.events.map((e) => (
                <li key={e.id} className="min-w-0 border-l-2 border-gray-200 pl-3 dark:border-gray-700">
                  <div className="break-words">{describe(e)}</div>
                  <div className="text-xs text-gray-500">{showDateTime(e.created_at)}</div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </Modal>
  );
}
