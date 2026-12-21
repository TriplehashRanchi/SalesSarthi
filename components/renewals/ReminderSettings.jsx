'use client';
// When the advisor is reminded about a renewal. The admin changes it for the whole account; everyone can read it.
import { useEffect, useState } from 'react';
import { Button, Loader, Modal, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { showNotification } from '@mantine/notifications';
import { IconAlertTriangle, IconX } from '@tabler/icons-react';
import { renewalApi, errorText } from './renewalApi';

const REPEAT = [[0, 'Only once'], [3, 'Every 3 days'], [7, 'Every 7 days'], [14, 'Every 14 days'], [30, 'Every 30 days']];
const ACTIONS = { 60: 'Identify the upcoming renewal', 30: 'Start the renewal conversation', 15: 'Follow up with the customer', 7: 'Priority reminder', 1: 'Final reminder' };

export default function ReminderSettings({ opened, onClose }) {
  const isPhone = useMediaQuery('(max-width: 639px)');
  const [data, setData] = useState(null);
  const [form, setForm] = useState(null);
  const [newDay, setNewDay] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!opened) return;
    setData(null); setForm(null); setError(''); setNewDay('');
    renewalApi.reminderSettings().then((d) => { setData(d); setForm(d.settings); }).catch((err) => setError(errorText(err, 'Could not load the reminder settings. Please try again.')));
  }, [opened]);

  const edit = data?.can_edit;
  const addDay = () => {
    const n = Number(newDay);
    if (!Number.isInteger(n) || n < 1 || n > data.limits.max_days) return setError(`Enter a number of days between 1 and ${data.limits.max_days}.`);
    if (form.days.includes(n)) return setError('That day is already in the list.');
    if (form.days.length >= data.limits.max_stages) return setError(`You can have at most ${data.limits.max_stages} reminder days.`);
    setError(''); setNewDay('');
    setForm({ ...form, days: [...form.days, n].sort((a, b) => b - a) });
  };
  const save = async () => {
    setBusy(true); setError('');
    try {
      setForm(await renewalApi.saveReminderSettings(form));
      showNotification({ title: 'Saved', message: 'Reminder settings saved.', color: 'green' });
      onClose();
    } catch (err) {
      setError(errorText(err, 'Could not save the settings. Please try again.'));
    } finally {
      setBusy(false);
    }
  };
  const runNow = async () => {
    setBusy(true); setError('');
    try {
      const r = await renewalApi.runReminders();
      showNotification({ title: 'Checked', message: r.sent ? `${r.sent} renewal(s) reminded.` : 'No new reminders are due right now.', color: 'green' });
    } catch (err) {
      setError(errorText(err, 'Could not check the reminders. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal opened={opened} onClose={() => !busy && onClose()} title="Renewal reminders" size="md" centered fullScreen={isPhone}>
      {!form && !error && <div className="py-8 text-center"><Loader size="sm" /></div>}
      {form && (
        <div className="space-y-4">
          <Text size="sm" color="dimmed">
            The advisor a renewal belongs to gets a notification in the app (and on their phone if push is on) at these points. Each reminder is sent once.
            Nothing is sent to customers automatically. Paid and renewed policies are not reminded.
          </Text>
          <label className="flex items-center gap-2 text-sm font-medium">
            <input type="checkbox" className="form-checkbox" disabled={!edit} checked={form.enabled} onChange={(e) => setForm({ ...form, enabled: e.target.checked })} />
            Send renewal reminders
          </label>

          <div className={form.enabled ? '' : 'pointer-events-none opacity-50'}>
            <Text size="sm" weight={600} mb={4}>Remind before the due date</Text>
            <div className="mb-2 flex flex-wrap gap-2">
              {form.days.length === 0 && <Text size="xs" color="dimmed">No days chosen.</Text>}
              {form.days.map((d) => (
                <span key={d} className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-sm text-primary" title={ACTIONS[d] || ''}>
                  {d} day{d === 1 ? '' : 's'}
                  {edit && <button type="button" aria-label={`Remove ${d} days`} onClick={() => setForm({ ...form, days: form.days.filter((x) => x !== d) })}><IconX size={14} /></button>}
                </span>
              ))}
            </div>
            {edit && (
              <div className="flex gap-2">
                <input className="form-input w-full" inputMode="numeric" placeholder="Add days, e.g. 45" value={newDay} onChange={(e) => setNewDay(e.target.value.replace(/\D/g, ''))} onKeyDown={(e) => e.key === 'Enter' && addDay()} />
                <Button variant="default" onClick={addDay}>Add</Button>
              </div>
            )}

            <label className="mt-4 flex items-center gap-2 text-sm">
              <input type="checkbox" className="form-checkbox" disabled={!edit} checked={form.due_today} onChange={(e) => setForm({ ...form, due_today: e.target.checked })} />
              Remind on the due date
            </label>

            <div className="mt-4">
              <Text size="sm" weight={600} mb={4}>When a renewal is past due</Text>
              <select className="form-select w-full" disabled={!edit} value={form.overdue_repeat_days} onChange={(e) => setForm({ ...form, overdue_repeat_days: Number(e.target.value) })}>
                {REPEAT.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
              <Text size="xs" color="dimmed" mt={4}>Past-due renewals are followed up for {data.limits.overdue_limit} days, then treated as lapsed.</Text>
            </div>
          </div>
          {!edit && <Text size="xs" color="dimmed">Only an admin can change these settings.</Text>}
        </div>
      )}

      {error && (
        <div className="mt-3 flex gap-2 rounded-md bg-red-50 p-2 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300">
          <IconAlertTriangle size={16} className="mt-0.5 shrink-0" /><span>{error}</span>
        </div>
      )}
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        {edit ? <Button variant="subtle" onClick={runNow} disabled={busy}>Check reminders now</Button> : <span />}
        <div className="flex flex-col-reverse gap-2 sm:flex-row">
          <Button variant="default" onClick={onClose} disabled={busy}>{edit ? 'Cancel' : 'Close'}</Button>
          {edit && <Button onClick={save} loading={busy} disabled={!form}>Save</Button>}
        </div>
      </div>
    </Modal>
  );
}
