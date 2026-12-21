'use client';
// Upload renewals (Excel / CSV): file → match columns → check → import.
// Nothing is saved before the last step. "Check" runs the real import rules on the server and then undoes everything,
// so the preview is exactly what the import will do. Every import is kept in the upload history.
import { useEffect, useMemo, useState } from 'react';
import { Badge, Button, FileInput, Loader, Modal, Select, Text } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { showNotification } from '@mantine/notifications';
import { IconAlertTriangle, IconDownload, IconFileSpreadsheet, IconHistory } from '@tabler/icons-react';
import { readSpreadsheet, csvBlob, xlsxBlob, downloadBlob } from '@/utils/spreadsheet';
import { renewalApi, errorText, showDate } from './renewalApi';

const SKIP = '__skip__';
const STEP_TITLES = { file: 'Choose file', map: 'Match columns', review: 'Check & import', done: 'Done' };
const STEPS = ['file', 'map', 'review', 'done'];
const OUTCOME = { created: ['New', 'green'], updated: ['Update', 'blue'], unchanged: ['Already saved', 'gray'], conflict: ['Please check', 'yellow'], rejected: ['Error', 'red'] };
const HINTS = {
  due_date: 'For Health and General you can use the Policy expiry date column instead.',
  category: 'Life / Health / General. If your file has no such column, match the Plan name and we will work it out.',
  payment_frequency: 'Monthly, Quarterly, Half-yearly or Annual. Needed for Life instalments.',
  advisor: 'The advisor name or email. If left out, the advisor chosen on the first step is used.',
};
// The only columns without which a row can never be saved.
const MUST = ['customer_name', 'insurer', 'policy_number'];

const SAMPLE_COLUMNS = [
  ['Customer name', 'customer_name'], ['Mobile number', 'mobile_number'], ['Insurance company', 'insurer'], ['Policy number', 'policy_number'],
  ['Insurance type', 'category'], ['Plan / product', 'product_name'], ['Renewal due date', 'due_date'], ['Amount due', 'amount_due'],
  ['Payment frequency', 'payment_frequency'], ['Policy expiry date', 'policy_expiry_date'],
];
const SAMPLE_ROWS = [
  { customer_name: 'Arjun Mehta', mobile_number: '9569569568', insurer: 'HDFC Life', policy_number: 'HL10020030', category: 'Life', product_name: 'Click 2 Protect Term Plan', due_date: '15-01-2027', amount_due: '12000', payment_frequency: 'Quarterly', policy_expiry_date: '' },
  { customer_name: 'Rajesh Sahastrabudhe', mobile_number: '9310521575', insurer: 'Niva Bupa', policy_number: 'NB-55012', category: 'Health', product_name: 'Family Floater - 10 Lakh', due_date: '', amount_due: '36200', payment_frequency: '', policy_expiry_date: '24-12-2026' },
  { customer_name: 'Nandal Solanki', mobile_number: '9427254673', insurer: 'Tata AIG', policy_number: 'TG-778801', category: 'General', product_name: 'Car Insurance', due_date: '05-02-2027', amount_due: '9500', payment_frequency: '', policy_expiry_date: '05-02-2027' },
];

export default function RenewalUpload({ opened, onClose, onSuccess, onOpenHistory }) {
  const isPhone = useMediaQuery('(max-width: 639px)');
  const [step, setStep] = useState('file');
  const [setup, setSetup] = useState({ fields: [], advisors: [], can_choose_advisor: false, max_rows: 5000 });
  const [file, setFile] = useState(null);
  const [sheet, setSheet] = useState(null); // { fields: [headers], rows: [{ header: value }] }
  const [advisorId, setAdvisorId] = useState(null);
  const [mapping, setMapping] = useState({}); // standard field key → file header
  const [check, setCheck] = useState(null);
  const [onlyIssues, setOnlyIssues] = useState(true);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!opened) return undefined;
    setStep('file'); setFile(null); setSheet(null); setMapping({}); setCheck(null); setResult(null); setError(''); setOnlyIssues(true);
    let live = true;
    renewalApi.fields().then((d) => {
      if (!live) return;
      setSetup(d);
      const owner = d.advisors.find((a) => a.owner) || d.advisors[0];
      setAdvisorId(owner ? String(owner.id) : null);
    }).catch((err) => live && setError(errorText(err, 'Could not load the upload settings. Please close this and try again.')));
    return () => { live = false; };
  }, [opened]);

  const fields = useMemo(() => setup.fields.filter((f) => f.key !== 'advisor' || setup.can_choose_advisor), [setup]);

  /* step 1 */
  const pickFile = async (f) => {
    setFile(f); setSheet(null); setError('');
    if (!f) return;
    setBusy(true);
    try {
      const parsed = await readSpreadsheet(f);
      if (!parsed.rows.length) throw new Error('The file has no renewal rows under the heading row.');
      if (parsed.rows.length > setup.max_rows) throw new Error(`This file has ${parsed.rows.length} rows. Please upload at most ${setup.max_rows} at a time.`);
      setSheet(parsed);
      let suggested = [];
      try { suggested = await renewalApi.suggestMapping(parsed.fields); } catch (_) { /* the person matches by hand */ }
      setMapping(Object.fromEntries(suggested.filter((s) => s.field).map((s) => [s.field, parsed.fields[s.index]])));
    } catch (err) {
      setError(err.message || 'This file could not be read.');
    } finally {
      setBusy(false);
    }
  };
  const toMap = () => {
    if (!sheet) return setError('Please choose an Excel or CSV file.');
    if (setup.can_choose_advisor && advisorId === null) return setError('Please choose the advisor these renewals belong to.');
    setError(''); setStep('map');
  };

  /* step 2 */
  const chosen = (key) => mapping[key] && mapping[key] !== SKIP;
  const problems = () => {
    const out = [];
    MUST.forEach((k) => { if (!chosen(k)) out.push(setup.fields.find((f) => f.key === k)?.label || k); });
    if (!chosen('due_date') && !chosen('policy_expiry_date')) out.push('Renewal due date (or Policy expiry date)');
    if (!chosen('category') && !chosen('product_name')) out.push('Insurance type (or Plan / product)');
    return out;
  };
  const payload = () => ({
    rows: sheet.rows.map((r) => sheet.fields.map((h) => r[h] ?? '')),
    mapping: Object.fromEntries(Object.entries(mapping).filter(([, v]) => v && v !== SKIP).map(([k, v]) => [k, sheet.fields.indexOf(v)])),
    advisor_id: advisorId === null ? undefined : Number(advisorId),
    file_name: file?.name || 'renewals.xlsx',
  });
  const toReview = async () => {
    const missing = problems();
    if (missing.length) return setError(`Please choose the column for: ${missing.join(', ')}.`);
    setError(''); setBusy(true);
    try {
      setCheck(await renewalApi.check(payload()));
      setStep('review');
    } catch (err) {
      setError(errorText(err, 'Could not check the file. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  /* step 3 */
  const rejectedCsv = (rows, name) => {
    const cols = [{ key: '_row', label: 'Row in file' }, { key: '_reason', label: 'Why it was not imported' }, ...setup.fields.map((f) => ({ key: f.key, label: f.label }))];
    downloadBlob(csvBlob(cols, rows.map((r) => ({ ...(r.data || {}), _row: r.row, _reason: (r.reasons || []).join(' ') }))), `${(name || 'renewals').replace(/\.(csv|xlsx)$/i, '')}_not_imported.csv`);
  };
  const doImport = async () => {
    setError(''); setBusy(true);
    try {
      const res = await renewalApi.commit(payload());
      setResult(res); setStep('done');
      showNotification({ title: 'Upload finished', message: `${res.created} new renewal(s) added.`, color: 'green' });
      onSuccess?.();
    } catch (err) {
      setError(errorText(err, 'Could not save the renewals. Nothing was saved. Please try again.'));
    } finally {
      setBusy(false);
    }
  };

  const sample = () => {
    const cols = SAMPLE_COLUMNS.map(([label, key]) => ({ key, label }));
    downloadBlob(xlsxBlob(cols, SAMPLE_ROWS, 'Renewals'), 'renewals_sample.xlsx');
  };

  const shownRows = check ? (onlyIssues ? check.rows.filter((r) => r.outcome !== 'unchanged' && r.outcome !== 'created' || r.warnings.length) : check.rows) : [];
  const willSave = check ? check.total - check.rejected : 0;

  return (
    <Modal opened={opened} onClose={() => !busy && onClose()} title="Upload renewals" size="xl" centered fullScreen={isPhone}>
      <div className="mb-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
        {STEPS.map((s, i) => (
          <span key={s} className={`flex items-center gap-1 ${s === step ? 'font-semibold text-blue-600' : STEPS.indexOf(step) > i ? 'text-green-600' : 'text-gray-400'}`}>
            <span className={`flex h-5 w-5 items-center justify-center rounded-full border ${s === step ? 'border-blue-600' : 'border-current'}`}>{i + 1}</span>
            {STEP_TITLES[s]}
            {i < STEPS.length - 1 && <span className="mx-1 text-gray-300">›</span>}
          </span>
        ))}
      </div>

      {step === 'file' && (
        <div className="space-y-4">
          <FileInput label="Excel or CSV file" placeholder="Choose .xlsx or .csv" accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" icon={<IconFileSpreadsheet size={16} />} value={file} onChange={pickFile} disabled={busy} clearable />
          {busy && <Loader size="sm" />}
          {sheet && <Text size="sm">Found <b>{sheet.rows.length}</b> row(s) and {sheet.fields.length} column(s){sheet.sheetName ? ` in sheet "${sheet.sheetName}"` : ''}.</Text>}
          {setup.can_choose_advisor && (
            <Select
              label="Advisor these renewals belong to"
              description="Used for every row, unless your file has its own advisor column."
              data={setup.advisors.map((a) => ({ value: String(a.id), label: a.owner ? `${a.name} (you)` : a.name }))}
              value={advisorId}
              onChange={setAdvisorId}
              withinPortal
            />
          )}
          <Text size="xs" color="dimmed">
            Any column layout works: you match the columns in the next step. Customer name, insurance company, policy number and the due date are needed for every row.
            Up to {setup.max_rows} rows per file. Dates like 15-01-2027 or 2027-01-15 work.
          </Text>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <Button variant="subtle" size="xs" compact leftIcon={<IconDownload size={14} />} onClick={sample}>Download sample file</Button>
            <Button variant="subtle" size="xs" compact leftIcon={<IconHistory size={14} />} onClick={() => onOpenHistory?.()}>Upload history</Button>
          </div>
        </div>
      )}

      {step === 'map' && sheet && (
        <div className="space-y-3">
          <Text size="sm">Choose which column of your file goes into each renewal field. The ones we recognised are already filled in.</Text>
          <div className="max-h-[55vh] overflow-y-auto rounded-md border border-gray-200 dark:border-gray-700">
            {fields.map((f) => {
              const col = chosen(f.key) ? mapping[f.key] : null;
              const sampleValue = col ? sheet.rows.find((r) => r[col])?.[col] : '';
              return (
                <div key={f.key} className="grid grid-cols-1 items-center gap-1 border-b border-gray-100 px-3 py-2 last:border-b-0 dark:border-gray-800 sm:grid-cols-[190px_1fr_1fr] sm:gap-3">
                  <div>
                    <Text size="sm" weight={500}>{f.label}{MUST.includes(f.key) && <span className="text-red-500"> *</span>}</Text>
                    {HINTS[f.key] && <Text size="xs" color="dimmed">{HINTS[f.key]}</Text>}
                  </div>
                  <Select
                    aria-label={`Column for ${f.label}`}
                    data={[{ value: SKIP, label: "— Don't import —" }, ...sheet.fields.map((h) => ({ value: h, label: h }))]}
                    value={mapping[f.key] || SKIP}
                    onChange={(v) => setMapping((m) => ({ ...m, [f.key]: v }))}
                    size="xs"
                    withinPortal
                    error={MUST.includes(f.key) && !col}
                  />
                  <Text size="xs" color="dimmed" className="truncate" title={sampleValue || ''}>{col ? `e.g. ${sampleValue || '(empty)'}` : ''}</Text>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {step === 'review' && check && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {[['Rows in file', check.total, ''], ['New', check.created, 'text-green-600'], ['Will update', check.updated, 'text-blue-600'], ['Already saved', check.unchanged, 'text-gray-500'], ['Please check', check.conflicts, 'text-yellow-600'], ['Errors', check.rejected, 'text-red-600']].map(([label, n, tone]) => (
              <div key={label} className="rounded-lg border border-gray-200 p-2 text-center dark:border-gray-700">
                <div className={`text-xl font-semibold ${tone}`}>{n}</div>
                <div className="text-xs text-gray-500">{label}</div>
              </div>
            ))}
          </div>
          <Text size="xs" color="dimmed">
            &quot;Already saved&quot; rows are not added again. &quot;Please check&quot; means your file has a different date or amount from what is already saved: the saved value is kept, and you can decide later.
            A row marked paid in the file is saved as pending until the payment is confirmed with proof.
          </Text>

          <div>
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
              <Text size="sm" weight={600}>Preview</Text>
              <label className="flex items-center gap-2 text-xs">
                <input type="checkbox" className="form-checkbox" checked={onlyIssues} onChange={(e) => setOnlyIssues(e.target.checked)} />
                Show only rows that need attention
              </label>
            </div>
            <div className="max-h-72 overflow-auto rounded-md border border-gray-200 dark:border-gray-700">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-gray-50 dark:bg-gray-800">
                  <tr><th className="px-2 py-1 text-left">Row</th><th className="px-2 py-1 text-left">Customer</th><th className="px-2 py-1 text-left">Policy</th><th className="px-2 py-1 text-left">Due</th><th className="px-2 py-1 text-left">Result</th><th className="px-2 py-1 text-left">Notes</th></tr>
                </thead>
                <tbody>
                  {shownRows.length === 0 && <tr><td colSpan={6} className="px-2 py-4 text-center text-gray-500">Nothing needs your attention.</td></tr>}
                  {shownRows.map((r) => {
                    const [label, color] = OUTCOME[r.outcome];
                    const notes = [
                      ...(r.reasons || []),
                      ...r.conflicts.map((c) => `${c.field}: saved ${c.current ?? '—'}, file says ${c.proposed}`),
                      ...r.warnings,
                    ];
                    return (
                      <tr key={r.row} className="border-t border-gray-100 align-top dark:border-gray-800">
                        <td className="px-2 py-1 text-gray-500">{r.row}</td>
                        <td className="max-w-[140px] break-words px-2 py-1">{r.customer_name}</td>
                        <td className="max-w-[120px] break-all px-2 py-1">{r.policy_number}</td>
                        <td className="whitespace-nowrap px-2 py-1">{showDate(r.due_date)}</td>
                        <td className="px-2 py-1"><Badge size="xs" color={color} variant="light">{label}</Badge></td>
                        <td className="min-w-[180px] break-words px-2 py-1 text-gray-600 dark:text-gray-300">{notes.join(' ')}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {check.rows_truncated && <Text size="xs" color="dimmed">Showing the first {check.rows.length} rows. All rows are checked.</Text>}
          </div>

          {check.rejected > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Text size="sm" color="red" weight={600}>{check.rejected} row(s) have errors and will not be imported.</Text>
              <Button size="xs" compact variant="light" color="red" leftIcon={<IconDownload size={12} />} onClick={() => rejectedCsv(check.rejected_rows, file?.name)}>Download with reasons</Button>
            </div>
          )}
        </div>
      )}

      {step === 'done' && result && (
        <div className="space-y-3">
          <Text weight={600}>{result.rejected ? 'Upload finished. Some rows were not imported.' : 'All rows were imported.'}</Text>
          <ul className="list-disc space-y-0.5 pl-5 text-sm">
            <li>{result.created} new renewal(s) added</li>
            {result.updated > 0 && <li>{result.updated} existing renewal(s) updated</li>}
            {result.unchanged > 0 && <li>{result.unchanged} already saved, left as they were</li>}
            {result.conflicts > 0 && <li>{result.conflicts} have a different date or amount in your file. The saved value was kept: open the renewal to decide.</li>}
            {result.rejected > 0 && <li>{result.rejected} not imported because of errors</li>}
          </ul>
          <div className="flex flex-wrap gap-2">
            {result.rejected > 0 && <Button size="xs" variant="light" leftIcon={<IconDownload size={14} />} onClick={() => rejectedCsv(result.rejected_rows, file?.name)}>Download rows not imported</Button>}
            <Button size="xs" variant="subtle" leftIcon={<IconHistory size={14} />} onClick={() => onOpenHistory?.()}>Upload history</Button>
          </div>
        </div>
      )}

      {error && (
        <div className="mt-3 flex gap-2 rounded-md bg-red-50 p-2 text-sm text-red-700 dark:bg-red-900/20 dark:text-red-300">
          <IconAlertTriangle size={16} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
        <Button variant="default" onClick={() => (step === 'map' ? setStep('file') : step === 'review' ? setStep('map') : onClose())} disabled={busy} className="w-full sm:w-auto">
          {step === 'file' || step === 'done' ? 'Close' : 'Back'}
        </Button>
        {step === 'file' && <Button onClick={toMap} disabled={!sheet || busy} className="w-full sm:w-auto">Next: match columns</Button>}
        {step === 'map' && <Button onClick={toReview} loading={busy} className="w-full sm:w-auto">Next: check rows</Button>}
        {step === 'review' && <Button color="green" onClick={doImport} loading={busy} disabled={!willSave} className="w-full sm:w-auto">Import {willSave} renewal(s)</Button>}
      </div>
    </Modal>
  );
}
