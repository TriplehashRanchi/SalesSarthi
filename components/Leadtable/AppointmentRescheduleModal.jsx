'use client';
import { useEffect, useState } from 'react';
import axios from 'axios';
import { Modal, Button, TextInput, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { showNotification } from '@mantine/notifications';
import dayjs from 'dayjs';
import { authHeaders } from '@/utils/authHeaders';
import { errorMessage } from '@/components/customers/useCreateCustomer';
import { OverlapNotice } from '@/components/customers/appointmentMeeting';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';

// One-step "Reschedule" for the Appointments lists: pick the new time, add an optional reason, done.
// A cancelled appointment is reopened (it becomes Scheduled again). The server keeps the history.
const AppointmentRescheduleModal = ({ appointment, opened, onClose, onUpdate }) => {
  const isPhone = useMediaQuery('(max-width: 639px)');
  const [when, setWhen] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (opened) {
      setWhen('');
      setReason('');
      setError('');
    }
  }, [opened, appointment?.id]);

  const reopen = String(appointment?.status || '').toLowerCase().startsWith('cancel');
  const min = dayjs().format('YYYY-MM-DDTHH:mm');

  const save = async () => {
    setError('');
    const d = when ? new Date(when) : null;
    if (!d || isNaN(d.getTime())) return setError('Please choose the new date and time.');
    if (d.getTime() < Date.now()) return setError('Please choose a future date and time.');
    setBusy(true);
    try {
      await axios.post(
        `${API_URL}/api/appointments/${appointment.id}/reschedule`,
        { appointment_date: d.toISOString(), reason, ...(reopen ? { status: 'Scheduled' } : {}) },
        { headers: await authHeaders() }
      );
      showNotification({ title: reopen ? 'Appointment reopened' : 'Appointment rescheduled', message: 'The new time is saved.', color: 'green' });
      onUpdate?.();
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Could not reschedule. Nothing was changed. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal opened={opened} onClose={() => !busy && onClose()} title={reopen ? 'Reopen appointment' : 'Reschedule appointment'} fullScreen={isPhone} centered>
      {appointment && (
        <div className="flex flex-col gap-3">
          <Text size="sm" color="dimmed">
            {appointment.full_name ? `${appointment.full_name} · ` : ''}currently {dayjs(appointment.appointment_date).format('MMM DD, YYYY hh:mm A')}
          </Text>
          <TextInput label="New date & time" type="datetime-local" min={min} value={when} onChange={(e) => setWhen(e.currentTarget.value)} data-autofocus />
          <OverlapNotice customerId={appointment.customer_id} date={when} duration={appointment.duration_min} userId={appointment.user_id ? Number(appointment.user_id) : undefined} excludeId={appointment.id} />
          <TextInput label="Reason (optional)" placeholder="e.g. Customer asked for another day" value={reason} onChange={(e) => setReason(e.currentTarget.value)} maxLength={500} />
          {error && <Text size="sm" color="red">{error}</Text>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="default" onClick={onClose} disabled={busy} className="w-full sm:w-auto">Cancel</Button>
            <Button onClick={save} loading={busy} className="w-full sm:w-auto">{reopen ? 'Reopen' : 'Reschedule'}</Button>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default AppointmentRescheduleModal;
