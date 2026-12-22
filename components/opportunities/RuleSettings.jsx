'use client';
// Admin only: which rules run, their priority and their number.
import { useEffect, useState } from 'react';
import { Button, Loader, Modal, Switch, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { showNotification } from '@mantine/notifications';
import { errorText } from '@/components/renewals/renewalApi';
import { opportunityApi, PRIORITY_LABELS } from './opportunityApi';

export default function RuleSettings({ opened, onClose, onSaved }) {
  const isPhone = useMediaQuery('(max-width: 639px)');
  const [rules, setRules] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!opened) return;
    setRules(null); setError('');
    opportunityApi.rules().then(setRules).catch((err) => setError(errorText(err, 'Could not load the rules. Please try again.')));
  }, [opened]);

  const set = (key, patch) => setRules((list) => list.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const save = async () => {
    setBusy(true); setError('');
    try {
      await opportunityApi.saveRules(rules.map(({ key, enabled, priority, value }) => ({ key, enabled, priority, value: value === null ? null : Number(value) })));
      showNotification({ message: 'Rules saved. Your opportunities are updated.', color: 'green' });
      onSaved?.();
      onClose();
    } catch (err) { setError(errorText(err, 'Could not save the rules. Please try again.')); }
    setBusy(false);
  };

  return (
    <Modal opened={opened} onClose={() => !busy && onClose()} title="Opportunity rules" size="xl" centered fullScreen={isPhone}>
      {error && <Text size="sm" color="red" mb="sm">{error}</Text>}
      {!rules ? (!error && <div className="flex justify-center py-8"><Loader /></div>) : (
        <>
          <div className="space-y-2">
            {rules.map((r) => (
              <div key={r.key} className="grid grid-cols-2 items-end gap-2 rounded-md border border-gray-200 p-2 dark:border-gray-700 sm:grid-cols-[1fr_140px_170px] sm:items-center">
                <div className="col-span-2 sm:col-span-1">
                  <Switch checked={r.enabled} onChange={(e) => set(r.key, { enabled: e.currentTarget.checked })} label={`${r.title} (${r.id})`} />
                </div>
                <label className="text-xs text-gray-500">Priority
                  <select className="form-select w-full text-sm" value={r.priority} disabled={!r.enabled} onChange={(e) => set(r.key, { priority: e.target.value })}>
                    {Object.entries(PRIORITY_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                </label>
                {r.param ? (
                  <label className="text-xs text-gray-500">{r.param.label}
                    <input type="number" className="form-input w-full text-sm" min={r.param.min} max={r.param.max} value={r.value ?? ''} disabled={!r.enabled} onChange={(e) => set(r.key, { value: e.target.value })} />
                  </label>
                ) : <span />}
              </div>
            ))}
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="default" onClick={onClose} disabled={busy}>Cancel</Button>
            <Button onClick={save} loading={busy}>Save rules</Button>
          </div>
        </>
      )}
    </Modal>
  );
}
