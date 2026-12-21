'use client';
// Add one renewal by hand, or correct the details of a saved one. Goes through the same checks as an uploaded row.
import { useEffect, useState } from 'react';
import { Button, Modal, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { showNotification } from '@mantine/notifications';
import { IconAlertTriangle } from '@tabler/icons-react';
import { renewalApi, errorText } from './renewalApi';

const EMPTY = { customer_name: '', mobile_number: '', insurer: '', policy_number: '', category: '', product_name: '', due_date: '', amount_due: '', payment_frequency: '', policy_expiry_date: '', advisor_id: '' };

function Field({ label, required, hint, children }) {
  return (
    <label className="block min-w-0">
      <span className="mb-1 block text-sm font-medium">{label}{required && <span className="text-red-500"> *</span>}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-gray-500">{hint}</span>}
    </label>
  );
}

// renewal: a saved renewal to correct, or null to add a new one.
export default function RenewalForm({ opened, onClose, onSaved, renewal = null }) {
  const isPhone = useMediaQuery('(max-width: 639px)');
  const editing = !!renewal;
  const [form, setForm] = useState(EMPTY);
  const [setup, setSetup] = useState({ advisors: [], can_choose_advisor: false });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!opened) return undefined;
    setError('');
    setForm(renewal ? {
      customer_name: renewal.customer_name || '', mobile_number: renewal.mobile_number || '', insurer: renewal.insurer, policy_number: renewal.policy_number,
      category: renewal.category, product_name: renewal.product_name || '', due_date: renewal.due_date || '', amount_due: renewal.amount_due ?? '',
      payment_frequency: renewal.payment_frequency || '', policy_expiry_date: renewal.policy_expiry_date || '', advisor_id: String(renewal.advisor_id),
    } : EMPTY);
    let live = true;
    renewalApi.fields().then((d) => {
      if (!live) return;
      setSetup(d);
      if (!renewal) setForm((f) => ({ ...f, advisor_id: String((d.advisors.find((a) => a.owner) || d.advisors[0])?.id ?? '') }));
    }).catch(() => {});
    return () => { live = false; };
  }, [opened, renewal]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const life = form.category === 'Life';
  const hg = form.category === 'Health' || form.category === 'General';

  const save = async () => {
    setError('');
    if (!form.customer_name.trim()) return setError('Please enter the customer name.');
    if (!form.insurer.trim()) return setError('Please enter the insurance company.');
    if (!form.policy_number.trim()) return setError('Please enter the policy number.');
    if (!form.category) return setError('Please choose Life, Health or General.');
    if (!form.due_date && !(hg && form.policy_expiry_date)) return setError('Please enter the renewal due date.');
    setBusy(true);
    try {
      const body = { ...form, amount_due: form.amount_due === '' ? null : form.amount_due, due_date: form.due_date || null, policy_expiry_date: form.policy_expiry_date || null, payment_frequency: life ? form.payment_frequency || null : null };
      if (!setup.can_choose_advisor) delete body.advisor_id;
      else body.advisor_id = Number(form.advisor_id);
      const res = editing ? await renewalApi.update(renewal.id, body) : await renewalApi.create(body);
      showNotification({ title: editing ? 'Saved' : 'Done', message: editing ? (res.changed ? 'Changes saved.' : 'Nothing was changed.') : res.message, color: 'green' });
      onSaved?.(res);
      onClose();
    } catch (err) {
      setError(errorText(err, 'Could not save this renewal. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal opened={opened} onClose={() => !busy && onClose()} title={editing ? 'Edit renewal' : 'Add renewal'} size="lg" centered fullScreen={isPhone}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Customer name" required><input className="form-input w-full" value={form.customer_name} onChange={set('customer_name')} maxLength={100} /></Field>
        <Field label="Mobile number" hint="Used to match the customer and to contact them."><input className="form-input w-full" inputMode="tel" value={form.mobile_number} onChange={set('mobile_number')} maxLength={20} /></Field>
        <Field label="Insurance company" required><input className="form-input w-full" value={form.insurer} onChange={set('insurer')} disabled={editing} maxLength={100} /></Field>
        <Field label="Policy number" required><input className="form-input w-full" value={form.policy_number} onChange={set('policy_number')} disabled={editing} maxLength={60} /></Field>
        <Field label="Insurance type" required hint={editing ? undefined : 'Life renews by instalment. Health and General renew when the policy term ends.'}>
          <select className="form-select w-full" value={form.category} onChange={set('category')} disabled={editing}>
            <option value="">Choose…</option>
            <option value="Life">Life</option>
            <option value="Health">Health</option>
            <option value="General">General</option>
          </select>
        </Field>
        <Field label="Plan / product"><input className="form-input w-full" value={form.product_name} onChange={set('product_name')} maxLength={150} /></Field>
        <Field label="Renewal due date" required={!hg} hint={hg ? 'Leave empty to use the policy expiry date.' : undefined}><input type="date" className="form-input w-full" value={form.due_date} onChange={set('due_date')} /></Field>
        <Field label="Amount due" hint="The actual instalment or renewal premium."><input className="form-input w-full" inputMode="decimal" value={form.amount_due} onChange={set('amount_due')} placeholder="₹" /></Field>
        {life && (
          <Field label="Payment frequency">
            <select className="form-select w-full" value={form.payment_frequency} onChange={set('payment_frequency')}>
              <option value="">Choose…</option>
              <option value="Monthly">Monthly</option>
              <option value="Quarterly">Quarterly</option>
              <option value="Half-yearly">Half-yearly</option>
              <option value="Annual">Annual</option>
              <option value="Other">Other</option>
            </select>
          </Field>
        )}
        <Field label={life ? 'Policy end / maturity date' : 'Policy expiry date'}><input type="date" className="form-input w-full" value={form.policy_expiry_date} onChange={set('policy_expiry_date')} /></Field>
        {setup.can_choose_advisor && (
          <Field label="Assigned advisor" required>
            <select className="form-select w-full" value={form.advisor_id} onChange={set('advisor_id')}>
              {setup.advisors.map((a) => <option key={a.id} value={a.id}>{a.owner ? `${a.name} (you)` : a.name}</option>)}
            </select>
          </Field>
        )}
      </div>
      {editing && <Text size="xs" color="dimmed" mt="sm">The insurance company, policy number and type identify the renewal, so they cannot be changed. Add it again if they are wrong.</Text>}

      {error && (
        <div className="mt-3 flex gap-2 rounded-md bg-red-50 p-2 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300">
          <IconAlertTriangle size={16} className="mt-0.5 shrink-0" /><span>{error}</span>
        </div>
      )}
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="default" onClick={onClose} disabled={busy} className="w-full sm:w-auto">Cancel</Button>
        <Button onClick={save} loading={busy} className="w-full sm:w-auto">{editing ? 'Save changes' : 'Add renewal'}</Button>
      </div>
    </Modal>
  );
}
