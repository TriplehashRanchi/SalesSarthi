'use client';
// Opportunities of one customer, shown on the customer profile.
import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@mantine/core';
import { showDate } from '@/components/renewals/renewalApi';
import { opportunityApi, PRIORITY_COLORS, PRIORITY_LABELS } from './opportunityApi';
import OpportunityDetail from './OpportunityDetail';

export default function CustomerOpportunities({ customerId }) {
  const [list, setList] = useState(null);
  const [openId, setOpenId] = useState(null);
  const load = useCallback(() => opportunityApi.forCustomer(customerId).then(setList).catch(() => setList(null)), [customerId]);
  useEffect(() => { if (customerId) load(); }, [customerId, load]);
  if (!list) return null;

  return (
    <div className="panel mb-4 min-w-0 p-3 sm:p-4">
      <h2 className="mb-3 text-base font-bold dark:text-white-light">Opportunities ({list.length})</h2>
      {list.length === 0 && <p className="text-sm text-gray-500">No open opportunities for this customer.</p>}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {[['need', 'Financial needs'], ['event', 'Engagement']].map(([kind, title]) => {
          const rows = list.filter((o) => o.kind === kind);
          if (!rows.length) return null;
          return (
            <div key={kind} className="min-w-0 space-y-2">
              <div className="text-xs font-bold uppercase tracking-wide text-gray-500">{title}</div>
              {rows.map((o) => (
                <button key={o.id} type="button" onClick={() => setOpenId(o.id)} className="flex w-full min-w-0 items-start justify-between gap-2 rounded-lg border border-gray-200 p-3 text-left dark:border-gray-700">
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold">{o.title}</span>
                    <span className="block text-xs text-gray-500">{o.summary}{o.due_date ? ` · ${showDate(o.due_date)}` : ''}</span>
                  </span>
                  <Badge color={PRIORITY_COLORS[o.priority]}>{PRIORITY_LABELS[o.priority]}</Badge>
                </button>
              ))}
            </div>
          );
        })}
      </div>
      <OpportunityDetail id={openId} onClose={() => setOpenId(null)} onChanged={load} />
    </div>
  );
}
