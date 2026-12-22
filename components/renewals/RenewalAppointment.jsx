'use client';
// Book an appointment with the renewal's customer (uses the same appointments as the customer profile).
import axios from 'axios';
import { useEffect, useState } from 'react';
import { Button, Modal, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { showNotification } from '@mantine/notifications';
import { IconAlertTriangle } from '@tabler/icons-react';
import { authHeaders } from '@/utils/authHeaders';
import { PURPOSES } from '@/components/customers/CustomerAppointments';
import { errorText, showDate } from './renewalApi';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const pad = (n) => String(n).padStart(2, '0');
// Tomorrow 11:00, as the value of a date-time field.
const defaultTime = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T11:00`;
};

export default function RenewalAppointment({ renewal, onClose, onBooked }) {
  const isPhone = useMediaQuery('(max-width: 639px)');
  const [when, setWhen] = useState(defaultTime());
  const [purpose, setPurpose] = useState('Renewal discussion');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!renewal) return;
    setWhen(defaultTime()); setPurpose('Renewal discussion'); setError('');
    setNotes(`Renewal of ${renewal.insurer} policy ${renewal.policy_number}, due ${showDate(renewal.due_date)}.`);
  }, [renewal]);

  const save = async () => {
    setError('');
    const d = new Date(when);
    if (!when || Number.isNaN(d.getTime())) return setError('Please choose the appointment date and time.');
    if (d.getTime() < Date.now() - 60000) return setError('This time has already passed. Please choose a future time.');
    setBusy(true);
    try {
      await axios.post(`${API_URL}/api/appointments`, { customer_id: renewal.customer_id, appointment_date: d.toISOString(), appointment_type: purpose, notes }, { headers: await authHeaders() });
      showNotification({ title: 'Appointment booked', message: `With ${renewal.customer_name}.`, color: 'green' });
      onBooked?.();
      onClose();
    } catch (err) {
      setError(errorText(err, 'Could not book the appointment. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal opened={!!renewal} onClose={() => !busy && onClose()} title={renewal ? `Book appointment · ${renewal.customer_name}` : ''} size="md" centered fullScreen={isPhone}>
      <div className="space-y-3">
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Date and time</span>
          <input type="datetime-local" className="form-input w-full" value={when} onChange={(e) => setWhen(e.target.value)} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Purpose</span>
          <select className="form-select w-full" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
            {PURPOSES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Notes</span>
          <textarea className="form-textarea w-full" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={5000} />
        </label>
        <Text size="xs" color="dimmed">You will be reminded 24 hours and 4 hours before, like any other appointment.</Text>
      </div>
      {error && (
        <div className="mt-3 flex gap-2 rounded-md bg-red-50 p-2 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300">
          <IconAlertTriangle size={16} className="mt-0.5 shrink-0" /><span>{error}</span>
        </div>
      )}
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="default" onClick={onClose} disabled={busy} className="w-full sm:w-auto">Cancel</Button>
        <Button onClick={save} loading={busy} className="w-full sm:w-auto">Book appointment</Button>
      </div>
    </Modal>
  );
}
