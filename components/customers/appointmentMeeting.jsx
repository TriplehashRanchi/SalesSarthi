'use client';
// Meeting details shared by every appointment screen: topic (FHC / Closing), how it happens, where (in-person only), for how long,
// plus the "this overlaps another appointment" warning (a warning only: saving is always allowed).
import { useEffect, useState } from 'react';
import axios from 'axios';
import { Alert, Select, TextInput } from '@mantine/core';
import { IconAlertTriangle } from '@tabler/icons-react';
import { authHeaders } from '@/utils/authHeaders';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

export const MODES = ['In-person', 'Phone call', 'Video call'];
export const TOPICS = ['FHC', 'Closing'];
export const DURATIONS = [
  { value: '15', label: '15 minutes' },
  { value: '30', label: '30 minutes' },
  { value: '45', label: '45 minutes' },
  { value: '60', label: '1 hour' },
  { value: '90', label: '1.5 hours' },
  { value: '120', label: '2 hours' },
];
export const lengthLabel = (min) => {
  const n = Number(min);
  if (!n) return '';
  if (n < 60) return `${n} min`;
  return n % 60 ? `${Math.floor(n / 60)} h ${n % 60} min` : `${n / 60} h`;
};

export const emptyMeeting = () => ({ topic: '', meeting_mode: '', location: '', duration_min: '30' });
export const meetingOf = (a) => ({ topic: a?.topic || '', meeting_mode: a?.meeting_mode || '', location: a?.location || '', duration_min: String(a?.duration_min || 30) });
// Request fields for the server.
export const meetingBody = (m) => ({
  topic: m.topic || null,
  meeting_mode: m.meeting_mode || null,
  location: m.meeting_mode === 'In-person' ? (m.location || '').trim() : null,
  duration_min: Number(m.duration_min) || 30,
});
// "FHC · In-person · 30 min · MG Road office" for lists.
export const meetingLine = (a) => [a?.topic, a?.meeting_mode, lengthLabel(a?.duration_min), a?.meeting_mode === 'In-person' ? a?.location : null].filter(Boolean).join(' · ');

// value: { topic, meeting_mode, location, duration_min }; onChange gets the whole new value. Lays out as grid cells.
export function MeetingFields({ value, onChange, className = '' }) {
  const set = (k) => (v) => onChange({ ...value, [k]: v && typeof v === 'object' && 'currentTarget' in v ? v.currentTarget.value : v || '' });
  return (
    <>
      <Select
        className="sm:col-span-2"
        label="Topic"
        placeholder="Choose (optional)"
        data={TOPICS}
        value={value.topic || null}
        onChange={set('topic')}
        clearable
        withinPortal
      />
      <Select label="Meeting type" placeholder="Choose (optional)" data={MODES} value={value.meeting_mode || null} onChange={set('meeting_mode')} clearable withinPortal />
      <Select label="How long" data={DURATIONS} value={String(value.duration_min || '30')} onChange={(v) => set('duration_min')(v || '30')} withinPortal />
      {value.meeting_mode === 'In-person' && (
        <TextInput
          className={`sm:col-span-2 ${className}`}
          label="Location (optional)"
          placeholder="Meeting address or place"
          value={value.location || ''}
          onChange={set('location')}
          maxLength={255}
        />
      )}
    </>
  );
}

const when = (v) => {
  const d = new Date(v);
  return isNaN(d.getTime()) ? '' : d.toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
};

// date: <input type="datetime-local"> value. userId: undefined = the customer's staff member, null = the admin, or a staff id.
export function OverlapNotice({ customerId, date, duration, userId, excludeId, className = '' }) {
  const [conflicts, setConflicts] = useState([]);
  useEffect(() => {
    const d = date ? new Date(date) : null;
    if (!customerId || !d || isNaN(d.getTime())) {
      setConflicts([]);
      return undefined;
    }
    let live = true;
    const t = setTimeout(async () => {
      try {
        const res = await axios.post(
          `${API_URL}/api/appointments/check-overlap`,
          { customer_id: customerId, appointment_date: d.toISOString(), duration_min: Number(duration) || 30, user_id: userId, exclude_id: excludeId },
          { headers: await authHeaders() }
        );
        if (live) setConflicts(res.data?.conflicts || []);
      } catch (_) {
        if (live) setConflicts([]); // a failed check never blocks booking
      }
    }, 500);
    return () => { live = false; clearTimeout(t); };
  }, [customerId, date, duration, userId, excludeId]);

  if (!conflicts.length) return null;
  return (
    <Alert className={`sm:col-span-2 ${className}`} color="yellow" icon={<IconAlertTriangle size={18} />} title="This time overlaps another appointment">
      <div className="text-sm">
        {conflicts.map((c) => (
          <div key={c.id} className="break-words">
            {c.appointment_type || 'Appointment'} with {c.customer_name || 'a customer'} · {when(c.appointment_date)} ({lengthLabel(c.duration_min)})
          </div>
        ))}
        <div className="mt-1 text-xs text-gray-600 dark:text-gray-400">You can still save it.</div>
      </div>
    </Alert>
  );
}
