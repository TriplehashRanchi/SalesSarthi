'use client';
// Every Excel / CSV upload: who, when, which file and what happened to each row.
import { useEffect, useState } from 'react';
import { Badge, Button, Loader, Modal, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { showNotification } from '@mantine/notifications';
import { IconDownload } from '@tabler/icons-react';
import { csvBlob, downloadBlob } from '@/utils/spreadsheet';
import { renewalApi, errorText, showDateTime } from './renewalApi';

export default function RenewalHistory({ opened, onClose }) {
  const isPhone = useMediaQuery('(max-width: 639px)');
  const [rows, setRows] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!opened) return;
    setRows(null); setError('');
    renewalApi.imports().then(setRows).catch((err) => setError(errorText(err, 'Could not load the upload history. Please try again.')));
  }, [opened]);

  const download = async (imp) => {
    try {
      const { rejected_rows: list } = await renewalApi.importReport(imp.id);
      const cols = [{ key: '_row', label: 'Row in file' }, { key: '_reason', label: 'Why it was not imported' }];
      downloadBlob(csvBlob(cols, list.map((r) => ({ _row: r.row, _reason: (r.reasons || []).join(' ') }))), `${(imp.file_name || 'renewals').replace(/\.(csv|xlsx)$/i, '')}_not_imported.csv`);
    } catch (err) {
      showNotification({ title: 'Could not download', message: errorText(err, 'Could not download the report. Please try again.'), color: 'red' });
    }
  };

  return (
    <Modal opened={opened} onClose={onClose} title="Upload history" size="xl" centered fullScreen={isPhone}>
      {error && <Text color="red" size="sm">{error}</Text>}
      {!rows && !error && <div className="py-8 text-center"><Loader size="sm" /></div>}
      {rows && !rows.length && <Text color="dimmed" size="sm" align="center" py="lg">No uploads yet.</Text>}
      {rows && rows.length > 0 && (
        <ul className="divide-y divide-gray-200 dark:divide-[#1b2e4b]">
          {rows.map((r) => (
            <li key={r.id} className="min-w-0 py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="break-words font-semibold">{r.file_name || r.source_ref || 'Upload'}</div>
                  <div className="text-xs text-gray-500">{showDateTime(r.created_at)}{r.actor_name ? ` · ${r.actor_name}` : ''}</div>
                </div>
                <Badge color={r.status === 'Completed' ? 'green' : 'red'} variant="light" size="sm" className="shrink-0 normal-case">{r.status === 'Completed' ? 'Saved' : 'Not saved'}</Badge>
              </div>
              {r.status === 'Completed' ? (
                <div className="mt-1 text-xs text-gray-600 dark:text-gray-300">
                  {r.total_rows} rows · {r.created_count} new · {r.updated_count} updated · {r.unchanged_count} already saved
                  {r.conflict_count > 0 && ` · ${r.conflict_count} to check`}{r.rejected_count > 0 && ` · ${r.rejected_count} with errors`}
                </div>
              ) : (
                <div className="mt-1 text-xs text-red-600">{r.error_message || 'Nothing was saved.'}</div>
              )}
              {!!r.has_report && (
                <Button size="xs" compact variant="subtle" mt={4} leftIcon={<IconDownload size={12} />} onClick={() => download(r)}>Rows not imported</Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
