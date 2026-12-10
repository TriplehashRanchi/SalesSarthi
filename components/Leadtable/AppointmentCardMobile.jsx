'use client';
// Phone view of one appointment (a plain row: the list shares one background, rows are split by a single line): time range, who, what, how long, where, and one-tap Call / Map.
import { ActionIcon, Avatar, Badge, Button, Text } from '@mantine/core';
import { IconBriefcase, IconCalendarEvent, IconMapPin, IconPencil, IconPhone, IconTarget, IconUser, IconVideo, IconUsers } from '@tabler/icons-react';
import { lengthLabel } from '../customers/appointmentMeeting';

// Tells whose appointment this is: an existing customer, or someone who started as a lead.
export const SourceBadge = ({ fromLead }) => (
    <Badge
        size="sm"
        variant="light"
        color={fromLead ? 'violet' : 'teal'}
        leftSection={fromLead ? <IconTarget size={12} className="mr-1" /> : <IconBriefcase size={12} className="mr-1" />}
        className="shrink-0"
    >
        {fromLead ? 'Lead' : 'Customer'}
    </Badge>
);

const AVATAR = { upcoming: 'blue', overdue: 'red', missed: 'orange', completed: 'green', cancelled: 'gray' };
const MODE_ICON = { 'In-person': IconUsers, 'Phone call': IconPhone, 'Video call': IconVideo };

const clock = (d) => d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true }).toUpperCase();
// "Wed, 26 Nov · 10:30 AM – 11:00 AM" (no end when the length is unknown).
const whenText = (a) => {
    const start = a.appointment_date ? new Date(a.appointment_date) : null;
    if (!start || isNaN(start.getTime())) return 'Date not set';
    const day = start.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short' });
    const end = a.duration_min ? new Date(start.getTime() + Number(a.duration_min) * 60000) : null;
    return `${day} · ${clock(start)}${end ? ` – ${clock(end)}` : ''}`;
};
const dialNumber = (v) => String(v || '').replace(/[^\d+]/g, '');

const AppointmentCardMobile = ({ appointment: a, statusBadge, showStaff = false, canReschedule = false, onReschedule, onManage }) => {
    const name = a.full_name || a.appointment_type || 'Appointment';
    const phone = dialNumber(a.customer_phone);
    const live = ['upcoming', 'overdue', 'missed'].includes(a.state);
    const ModeIcon = MODE_ICON[a.meeting_mode];
    const place = a.meeting_mode === 'In-person' ? a.location : '';

    // Short date/time + purpose (+ length) on one muted line.
    const sub = [whenText(a), a.topic, a.appointment_type, a.duration_min ? lengthLabel(a.duration_min) : ''].filter(Boolean).join(' · ');
    const where = [a.meeting_mode, place].filter(Boolean).join(' · ');

    return (
        <div className="flex items-start gap-3 border-b border-gray-200 py-3 last:border-b-0 dark:border-gray-700">
            <Avatar color={AVATAR[a.state] || 'blue'} variant="light" radius="xl" size={40} className="shrink-0 font-bold">
                {name.trim().charAt(0).toUpperCase()}
            </Avatar>

            <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                    <Text weight={700} lineClamp={1} className="break-words leading-snug dark:text-white">{name}</Text>
                    <div className="shrink-0">{statusBadge}</div>
                </div>

                <Text size="xs" color="dimmed" className="mt-0.5 break-words">{sub}</Text>

                <div className="mt-1.5 flex items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                        <SourceBadge fromLead={a.from_lead} />
                        {showStaff && <span className="flex min-w-0 items-center gap-1 text-xs text-gray-500"><IconUser size={13} className="shrink-0" /><span className="truncate">{a.staff_name || 'Me (Admin)'}</span></span>}
                    </div>
                    <div className="-mr-1.5 flex shrink-0 items-center">
                        {canReschedule && (
                            <ActionIcon variant="subtle" color="orange" aria-label="Reschedule appointment" title="Reschedule" onClick={onReschedule}>
                                <IconCalendarEvent size={18} />
                            </ActionIcon>
                        )}
                        <ActionIcon variant="subtle" color="gray" aria-label="Manage appointment" title="Edit" onClick={onManage}>
                            <IconPencil size={18} />
                        </ActionIcon>
                    </div>
                </div>

                {where && <div className="mt-1 flex items-start gap-1 break-words text-xs text-gray-500">{ModeIcon && <ModeIcon size={13} className="mt-px shrink-0" />}<span>{where}</span></div>}
                {a.notes && <Text size="xs" lineClamp={1} mt={2} className="text-gray-500">{a.notes}</Text>}

                {live && (phone || place) && (
                    <div className="mt-2 flex gap-2">
                        {phone && (
                            <Button component="a" href={`tel:${phone}`} color="green" radius="xl" size="xs" leftIcon={<IconPhone size={14} />} className="flex-1" aria-label={`Call ${name}`}>
                                Call
                            </Button>
                        )}
                        {place && (
                            <Button component="a" href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`} target="_blank" rel="noopener noreferrer" variant="light" radius="xl" size="xs" leftIcon={<IconMapPin size={14} />}>
                                Map
                            </Button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default AppointmentCardMobile;
