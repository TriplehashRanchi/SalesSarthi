'use client';
import { useEffect, useState } from 'react';
import { Button, Loader, Modal, SegmentedControl, Select, Textarea, TextInput } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { IconBrandWhatsapp, IconCopy, IconCheck, IconSparkles, IconSearch } from '@tabler/icons-react';
import { errorText } from '@/components/renewals/renewalApi';

const NEEDS_CUSTOMER = ['opportunity', 'meeting', 'message'];
const PURPOSES = ['Ask for a meeting', 'Follow up after our last talk', 'Policy renewal reminder', 'Financial review is due', 'Birthday wishes', 'Anniversary wishes', 'Thank you'];
const LANGUAGES = [{ value: 'english', label: 'English' }, { value: 'hindi', label: 'हिन्दी' }, { value: 'hinglish', label: 'Hinglish' }];

const whatsappLink = (mobile, text) => {
  const digits = String(mobile || '').replace(/\D/g, '');
  return digits.length >= 10 ? `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}?text=${encodeURIComponent(text)}` : null;
};
const asText = (a) => a.message || [a.headline, ...a.sections.map((s) => `${s.title}\n${s.items.map((i) => `• ${i}`).join('\n')}`)].join('\n\n');

function CustomerPicker({ api, value, onChange }) {
  const [q, setQ] = useState('');
  const [list, setList] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (value) return undefined;
    let live = true;
    const timer = setTimeout(async () => {
      try {
        const rows = await api.customers(q);
        if (live) { setList(rows); setError(''); }
      } catch (err) {
        if (live) setError(errorText(err, 'Could not load your customers. Please try again.'));
      }
    }, 300);
    return () => { live = false; clearTimeout(timer); };
  }, [q, value, api]);

  if (value) {
    return (
      <div className="flex items-center justify-between gap-2 rounded-lg bg-primary/10 px-3 py-2 text-sm">
        <span className="min-w-0 truncate font-semibold">{value.name}</span>
        <button type="button" className="shrink-0 text-primary" onClick={() => onChange(null)}>Change</button>
      </div>
    );
  }
  return (
    <div>
      <TextInput label="Customer" placeholder="Search by name or mobile" icon={<IconSearch size={16} />} value={q} onChange={(e) => setQ(e.currentTarget.value)} />
      <div className="mt-1 max-h-52 overflow-y-auto">
        {error && <p className="py-2 text-sm text-red-600">{error}</p>}
        {!error && !list && <div className="flex justify-center py-3"><Loader size="sm" /></div>}
        {list?.length === 0 && <p className="py-2 text-sm text-gray-500">No customer found.</p>}
        {list?.map((c) => (
          <button key={c.id} type="button" onClick={() => onChange(c)} className="flex w-full items-center justify-between gap-2 border-b border-gray-100 px-1 py-2.5 text-left text-sm last:border-0 dark:border-gray-800">
            <span className="min-w-0 truncate">{c.name}</span><span className="shrink-0 text-xs text-gray-500">{c.mobile}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Answer({ answer }) {
  const [message, setMessage] = useState(answer.message || '');
  const [copied, setCopied] = useState(false);
  const link = answer.message ? whatsappLink(answer.customer?.mobile, message) : null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(answer.message ? message : asText(answer));
      setCopied(true); setTimeout(() => setCopied(false), 1500);
    } catch { /* copying is blocked by the browser: the text can still be selected */ }
  };
  return (
    <div className="space-y-4">
      <p className="rounded-lg border-l-4 border-violet-500 bg-violet-50 px-3 py-2 font-semibold dark:bg-violet-950">{answer.headline}</p>
      {answer.sections.map((s) => (
        <div key={s.title}>
          <h3 className="mb-1 text-sm font-bold text-primary">{s.title}</h3>
          <ul className="list-disc space-y-1 pl-5 text-sm">{s.items.map((item, i) => <li key={i}>{item}</li>)}</ul>
        </div>
      ))}
      {answer.message && <Textarea label="Message (you can edit it)" autosize minRows={4} value={message} onChange={(e) => setMessage(e.currentTarget.value)} />}
      <div className="flex flex-wrap gap-2">
        <Button variant="default" leftIcon={copied ? <IconCheck size={16} /> : <IconCopy size={16} />} onClick={copy}>{copied ? 'Copied' : 'Copy'}</Button>
        {link && <Button component="a" href={link} target="_blank" rel="noreferrer" color="teal" leftIcon={<IconBrandWhatsapp size={16} />}>Open in WhatsApp</Button>}
      </div>
      <p className="text-xs text-gray-500">Written by AI from your records. Please check it before you use or send it.</p>
    </div>
  );
}

export default function TaskModal({ open, api, onClose, onAnswer }) {
  const small = useMediaQuery('(max-width: 640px)');
  const [customer, setCustomer] = useState(null);
  const [purpose, setPurpose] = useState(PURPOSES[0]);
  const [language, setLanguage] = useState('english');
  const [note, setNote] = useState('');
  const [answer, setAnswer] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setCustomer(open?.customer || null);
    setAnswer(open?.answer || null);
    setNote(''); setError('');
  }, [open]);

  const task = open?.task;
  const needsCustomer = NEEDS_CUSTOMER.includes(task);
  const generate = async () => {
    setBusy(true); setError('');
    try {
      const result = await api.ask({ task, customer_id: customer?.id, purpose, language, note });
      setAnswer(result.answer);
      onAnswer(result);
    } catch (err) {
      setError(errorText(err, 'Saarthi AI could not answer just now. Please try again.'));
    }
    setBusy(false);
  };

  return (
    <Modal opened={!!open} onClose={busy ? () => {} : onClose} size="lg" fullScreen={small}
      title={<span className="flex items-center gap-2 font-bold"><IconSparkles size={20} className="text-violet-600" /> {open?.title}{answer?.customer ? ` · ${answer.customer.name}` : ''}</span>}>
      {answer ? (
        <>
          <Answer key={answer.id} answer={answer} />
          {task && <Button mt="md" variant="subtle" onClick={() => setAnswer(null)}>Ask again</Button>}
        </>
      ) : busy ? (
        <div className="flex flex-col items-center gap-3 py-12 text-sm text-gray-500"><Loader color="violet" />Saarthi AI is reading your records…</div>
      ) : (
        <div className="space-y-3">
          {needsCustomer && <CustomerPicker api={api} value={customer} onChange={setCustomer} />}
          {task === 'message' && (
            <>
              <Select label="Purpose" data={PURPOSES} value={purpose} onChange={setPurpose} />
              <div><p className="mb-1 text-sm font-medium">Language</p><SegmentedControl fullWidth data={LANGUAGES} value={language} onChange={setLanguage} /></div>
            </>
          )}
          {(task === 'message' || task === 'meeting') && <Textarea label="Anything to keep in mind? (optional)" maxLength={300} autosize minRows={2} value={note} onChange={(e) => setNote(e.currentTarget.value)} />}
          {error && <div className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <Button fullWidth leftIcon={<IconSparkles size={16} />} disabled={needsCustomer && !customer} onClick={generate}>Ask Saarthi AI</Button>
          <p className="text-center text-xs text-gray-500">Uses 1 request. Customer names, phone numbers and ID numbers are not sent to the AI.</p>
        </div>
      )}
    </Modal>
  );
}
