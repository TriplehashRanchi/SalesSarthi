'use client';
// One quiet strip of counts at the top of the Appointments pages (wide screens only; phones keep the simple list).
// Tap a count to filter the list by that status; "Total" clears it.
import { useMemo } from 'react';

const ITEMS = [
  { key: '', label: 'Total', color: '#64748b' },
  { key: 'upcoming', label: 'Upcoming', color: '#3b82f6' },
  { key: 'completed', label: 'Completed', color: '#22c55e' },
  { key: 'overdue', label: 'Overdue', color: '#f59e0b' },
  { key: 'missed', label: 'Missed', color: '#ef4444' },
  { key: 'cancelled', label: 'Cancelled', color: '#9ca3af' },
];

const AppointmentStats = ({ appointments, status, onPick }) => {
  const counts = useMemo(() => {
    const c = { '': 0, upcoming: 0, completed: 0, overdue: 0, missed: 0, cancelled: 0 };
    (appointments || []).forEach((a) => {
      c[''] += 1;
      if (c[a.state] !== undefined) c[a.state] += 1;
    });
    return c;
  }, [appointments]);

  return (
    <div className="mb-4 hidden grid-cols-6 divide-x divide-gray-200 overflow-hidden rounded-xl border border-gray-200 bg-white dark:divide-gray-700 dark:border-gray-700 dark:bg-gray-800 lg:grid">
      {ITEMS.map(({ key, label, color }) => {
        const on = (status || '') === key;
        return (
          <button
            key={label}
            type="button"
            onClick={() => onPick(key)}
            aria-pressed={on}
            className={`min-w-0 px-5 py-3 text-left transition hover:bg-gray-50 dark:hover:bg-gray-700/50 ${on ? 'bg-gray-50 dark:bg-gray-700/50' : ''}`}
            style={{ boxShadow: on ? `inset 0 -2px 0 ${color}` : 'none' }}
          >
            <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{label}</span>
            <span className="mt-0.5 block text-2xl font-semibold leading-tight text-gray-900 dark:text-white">{counts[key]}</span>
          </button>
        );
      })}
    </div>
  );
};

export default AppointmentStats;
