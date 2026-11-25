'use client';
import { useMemo, useState } from 'react';
import { Badge, Button, Collapse, Popover, Select, TextInput } from '@mantine/core';
import { IconCalendar, IconFilter, IconSearch, IconX } from '@tabler/icons-react';
import dayjs from 'dayjs';

export const EMPTY_FILTERS = { q: '', type: '', status: '', purpose: '', from: '', to: '', staff: '' };

const STATUS_OPTIONS = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'completed', label: 'Completed' },
  { value: 'missed', label: 'Missed' },
  { value: 'cancelled', label: 'Cancelled' },
];
const TYPE_OPTIONS = [
  { value: 'customer', label: 'Customer' },
  { value: 'lead', label: 'Lead' },
];
const staffKey = (a) => (Number(a.user_id) > 0 ? String(a.user_id) : 'me');

// Which tab a status belongs to, so picking a status takes the user straight to it.
export const tabForStatus = (status) => (status === 'upcoming' ? 'upcoming' : status === 'completed' ? 'completed' : status ? 'past_missed' : null);

export const filterAppointments = (list, f) => {
  if (!Array.isArray(list)) return [];
  const q = f.q.trim().toLowerCase();
  const from = f.from ? dayjs(f.from).startOf('day') : null;
  const to = f.to ? dayjs(f.to).endOf('day') : null;
  return list.filter((a) => {
    if (q && !String(a.full_name || a.customer_name || '').toLowerCase().includes(q)) return false;
    if (f.type && (f.type === 'lead') !== !!Number(a.from_lead)) return false;
    if (f.status && a.state !== f.status) return false;
    if (f.purpose && (a.appointment_type || '') !== f.purpose) return false;
    if (f.staff && staffKey(a) !== f.staff) return false;
    if (from || to) {
      const d = a.appointment_date ? dayjs(a.appointment_date) : null;
      if (!d || !d.isValid()) return false;
      if (from && d.isBefore(from)) return false;
      if (to && d.isAfter(to)) return false;
    }
    return true;
  });
};

// Search + filters for the Appointments lists. Staff filter only for the admin (showStaff).
const AppointmentFilterBar = ({ all, filters, onChange, showStaff = false, total, shown }) => {
  const [open, setOpen] = useState(false);
  const set = (k) => (v) => onChange({ ...filters, [k]: v && typeof v === 'object' && 'currentTarget' in v ? v.currentTarget.value : v || '' });

  const purposes = useMemo(() => [...new Set((all || []).map((a) => a.appointment_type).filter(Boolean))].sort().map((p) => ({ value: p, label: p })), [all]);
  const staff = useMemo(() => {
    const m = new Map();
    (all || []).forEach((a) => m.set(staffKey(a), a.staff_name || 'Me (Admin)'));
    return [...m].map(([value, label]) => ({ value, label })).sort((x, y) => x.label.localeCompare(y.label));
  }, [all]);

  const active = Object.entries(filters).filter(([k, v]) => k !== 'q' && v).length;
  const any = active > 0 || filters.q;

  const rangeText = filters.from || filters.to
    ? `${filters.from ? dayjs(filters.from).format('DD MMM') : '…'} – ${filters.to ? dayjs(filters.to).format('DD MMM') : '…'}`
    : 'Date range';

  return (
    <div className="mb-3">
      {/* Wide screens: everything in one row */}
      <div className="hidden items-center gap-2 lg:flex">
        <Select size="sm" aria-label="Record type" placeholder="All types" data={TYPE_OPTIONS} value={filters.type || null} onChange={set('type')} clearable withinPortal className="w-36 shrink-0" />
        <Select size="sm" aria-label="Status" placeholder="All status" data={STATUS_OPTIONS} value={filters.status || null} onChange={set('status')} clearable withinPortal className="w-36 shrink-0" />
        <Select size="sm" aria-label="Purpose" placeholder="All purposes" data={purposes} value={filters.purpose || null} onChange={set('purpose')} clearable searchable nothingFound="No purposes" withinPortal className="w-40 shrink-0" />
        {showStaff && <Select size="sm" aria-label="Assigned staff" placeholder="All staff" data={staff} value={filters.staff || null} onChange={set('staff')} clearable searchable nothingFound="No staff" withinPortal className="w-36 shrink-0" />}
        <Popover width={280} position="bottom-start" shadow="md" withinPortal>
          <Popover.Target>
            <Button variant={filters.from || filters.to ? 'light' : 'default'} size="sm" leftIcon={<IconCalendar size={16} />} className="shrink-0 font-normal">{rangeText}</Button>
          </Popover.Target>
          <Popover.Dropdown>
            <div className="flex flex-col gap-2">
              <TextInput size="xs" label="From date" type="date" value={filters.from} onChange={set('from')} max={filters.to || undefined} />
              <TextInput size="xs" label="To date" type="date" value={filters.to} onChange={set('to')} min={filters.from || undefined} />
              {(filters.from || filters.to) && <Button size="xs" variant="subtle" color="gray" onClick={() => onChange({ ...filters, from: '', to: '' })}>Clear dates</Button>}
            </div>
          </Popover.Dropdown>
        </Popover>
        <TextInput
          className="min-w-[180px] flex-1"
          size="sm"
          icon={<IconSearch size={16} />}
          placeholder="Search by name"
          value={filters.q}
          onChange={set('q')}
          rightSection={filters.q ? <IconX size={14} className="cursor-pointer" onClick={() => onChange({ ...filters, q: '' })} /> : null}
          aria-label="Search appointments by name"
        />
        {any && <Button variant="subtle" color="gray" size="sm" onClick={() => onChange(EMPTY_FILTERS)} className="shrink-0">Clear</Button>}
      </div>

      {/* Phones and tablets: search + a filter button that opens a small panel */}
      <div className="lg:hidden">
      <div className="flex items-center gap-2">
        <TextInput
          className="flex-1"
          icon={<IconSearch size={16} />}
          placeholder="Search by name"
          value={filters.q}
          onChange={set('q')}
          rightSection={filters.q ? <IconX size={14} className="cursor-pointer" onClick={() => onChange({ ...filters, q: '' })} /> : null}
          aria-label="Search appointments by name"
        />
        <Button
          variant={active ? 'light' : 'default'}
          onClick={() => setOpen((o) => !o)}
          className="shrink-0 px-3 sm:px-4"
          aria-label="Filters"
          leftIcon={<IconFilter size={16} />}
          sx={{ '& .mantine-Button-leftIcon': { marginRight: 0, '@media (min-width: 640px)': { marginRight: 8 } } }}
        >
          <span className="hidden sm:inline">Filters</span>
          {active > 0 && <Badge size="xs" variant="filled" ml={6}>{active}</Badge>}
        </Button>
        {any && <Button variant="subtle" color="gray" onClick={() => onChange(EMPTY_FILTERS)} className="hidden shrink-0 sm:inline-flex lg:hidden">Clear</Button>}
      </div>
      <Collapse in={open}>
        <div className="mt-3 rounded-xl border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
          <div className="grid grid-cols-2 gap-x-3 gap-y-2 lg:grid-cols-6">
            <Select size="xs" label="Record type" placeholder="All" data={TYPE_OPTIONS} value={filters.type || null} onChange={set('type')} clearable withinPortal />
            <Select size="xs" label="Status" placeholder="All" data={STATUS_OPTIONS} value={filters.status || null} onChange={set('status')} clearable withinPortal />
            <Select size="xs" label="Purpose" placeholder="All" data={purposes} value={filters.purpose || null} onChange={set('purpose')} clearable searchable nothingFound="No purposes" withinPortal className="col-span-2 lg:col-span-1" />
            <TextInput size="xs" label="From date" type="date" value={filters.from} onChange={set('from')} max={filters.to || undefined} />
            <TextInput size="xs" label="To date" type="date" value={filters.to} onChange={set('to')} min={filters.from || undefined} />
            {showStaff && <Select size="xs" label="Assigned staff" placeholder="All" data={staff} value={filters.staff || null} onChange={set('staff')} clearable searchable nothingFound="No staff" withinPortal className="col-span-2 lg:col-span-1" />}
          </div>
          <div className="mt-3 flex justify-end gap-2">
            {any && <Button size="xs" variant="subtle" color="gray" onClick={() => onChange(EMPTY_FILTERS)}>Clear all</Button>}
            <Button size="xs" onClick={() => setOpen(false)}>Done</Button>
          </div>
        </div>
      </Collapse>
      </div>
      {any && (
        <div className="mt-2 flex items-center gap-2 text-xs text-gray-500">
          <span>Showing {shown} of {total} appointments</span>
          <button type="button" onClick={() => onChange(EMPTY_FILTERS)} className="font-semibold text-blue-600 underline-offset-2 hover:underline lg:hidden">Clear</button>
        </div>
      )}
    </div>
  );
};

export default AppointmentFilterBar;
