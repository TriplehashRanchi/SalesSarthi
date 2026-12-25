'use client';
import { useEffect, useRef, useState } from 'react';
import { Button, Loader, Modal, SegmentedControl, Skeleton, Textarea, TextInput } from '@mantine/core';
import { useMediaQuery } from '@mantine/hooks';
import { IconBrandWhatsapp, IconCopy, IconCheck, IconSearch, IconSparkles, IconArrowLeft } from '@tabler/icons-react';
import { errorText } from '@/components/renewals/renewalApi';
import { Orb, Typed } from './Orb';
import styles from './saarthi.module.css';

const NEEDS_CUSTOMER = ['opportunity', 'meeting', 'message'];
const PURPOSES = ['Ask for a meeting', 'Follow up after our last talk', 'Policy renewal reminder', 'Financial review is due', 'Birthday wishes', 'Anniversary wishes', 'Thank you'];
const LANGUAGES = [{ value: 'english', label: 'English' }, { value: 'hindi', label: 'हिन्दी' }, { value: 'hinglish', label: 'Hinglish' }];
const LANGUAGE_KEY = 'saarthi-language';

const whatsappLink = (mobile, text) => {
  const digits = String(mobile || '').replace(/\D/g, '');
  return digits.length >= 10 ? `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}?text=${encodeURIComponent(text)}` : null;
};
const asText = (a) => [a.headline, ...a.sections.map((s) => `${s.title}\n${s.items.map((i) => `• ${i}`).join('\n')}`)].join('\n\n');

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
      <div className="flex items-center justify-between gap-2 rounded-xl bg-gray-100 px-3 py-2.5 text-sm dark:bg-gray-800">
        <span className="min-w-0 truncate">For <b>{value.name}</b></span>
        <button type="button" className="shrink-0 font-semibold text-primary" onClick={() => onChange(null)}>Change</button>
      </div>
    );
  }
  return (
    <div>
      <TextInput label="Which customer?" placeholder="Search by name or mobile" radius="md" icon={<IconSearch size={16} />} value={q} onChange={(e) => setQ(e.currentTarget.value)} />
      <div className="mt-1 max-h-40 overflow-y-auto sm:max-h-52">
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

// Saarthi at work, with a note if it is slow.
function Waiting({ customer }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 10000);
    return () => clearTimeout(timer);
  }, []);
  return (
    <div role="status" className="flex flex-col items-center gap-5 py-10 text-center">
      <Orb size={110} busy />
      <p className="text-base font-bold dark:text-white-light"><Typed text={customer ? `Reading ${customer.name}'s records and thinking…` : 'Reading your records and thinking…'} /></p>
      {slow && <p className="text-sm text-gray-500">This one is taking a little longer. You can close this; the answer will be kept under "Saarthi wrote earlier".</p>}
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
      <div>
        <div className="flex items-start gap-3"><Orb size={34} /><p className="min-w-0 text-lg font-bold leading-snug dark:text-white-light"><Typed text={answer.headline} /></p></div>
        <p className="mt-1 text-xs text-gray-500">Written by AI from your records. Please check it before you use it.</p>
      </div>
      {answer.sections.map((s, n) => (
        <div key={s.title} style={{ animationDelay: `${n * 150}ms` }} className={`${styles.rise} rounded-xl border border-gray-100 p-3 dark:border-gray-800`}>
          <h3 className="mb-1.5 text-sm font-bold text-gray-600 dark:text-gray-300">{s.title}</h3>
          <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed">{s.items.map((item, i) => <li key={i}>{item}</li>)}</ul>
        </div>
      ))}
      {answer.message && (
        <div className="rounded-lg bg-[#efeae2] p-3 dark:bg-gray-900">
          <Textarea aria-label="Message" autosize minRows={4} value={message} onChange={(e) => setMessage(e.currentTarget.value)}
            styles={{ input: { borderRadius: 14, borderTopRightRadius: 4, border: 'none', background: '#d9fdd3', color: '#111b21', fontSize: 15, lineHeight: 1.5 } }} />
          <p className="mt-1.5 text-center text-xs text-gray-600 dark:text-gray-400">Tap the message to change anything.</p>
        </div>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        {link && <Button component="a" href={link} target="_blank" rel="noreferrer" color="teal" leftIcon={<IconBrandWhatsapp size={18} />}>Open in WhatsApp</Button>}
        <Button variant="default" leftIcon={copied ? <IconCheck size={16} /> : <IconCopy size={16} />} onClick={copy}>{copied ? 'Copied' : 'Copy'}</Button>
      </div>
    </div>
  );
}

export default function TaskModal({ open, api, onClose, onAnswer }) {
  const small = useMediaQuery('(max-width: 640px)');
  const [customer, setCustomer] = useState(null);
  const [purpose, setPurpose] = useState(PURPOSES[0]);
  const [language, setLanguage] = useState('english');
  const [note, setNote] = useState('');
  const [noteOpen, setNoteOpen] = useState(false);
  const [answer, setAnswer] = useState(null);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const current = useRef(0); // an answer that arrives after the window was closed must not appear in the next one

  useEffect(() => {
    current.current += 1;
    setCustomer(open?.customer || null);
    setPurpose(open?.purpose || PURPOSES[0]);
    setAnswer(open?.answer || null);
    setEditing(false); setBusy(false); setNote(''); setNoteOpen(false); setError('');
    try {
      const saved = window.localStorage.getItem(LANGUAGE_KEY);
      if (LANGUAGES.some((l) => l.value === saved)) setLanguage(saved);
    } catch { /* storage is turned off: English stays */ }
  }, [open]);

  const task = open?.task;
  const needsCustomer = NEEDS_CUSTOMER.includes(task);
  const chooseLanguage = (value) => {
    setLanguage(value);
    try { window.localStorage.setItem(LANGUAGE_KEY, value); } catch { /* not remembered */ }
  };
  const generate = async () => {
    const mine = current.current;
    setBusy(true); setError('');
    try {
      const result = await api.ask({ task, customer_id: customer?.id, purpose, language, note });
      onAnswer(result);
      if (mine !== current.current) return;
      setAnswer(result.answer); setEditing(false);
    } catch (err) {
      if (mine !== current.current) return;
      setError(errorText(err, 'Saarthi AI could not answer just now. Please try again.'));
    }
    setBusy(false);
  };
  const showAnswer = answer && !editing && !busy;

  return (
    <Modal opened={!!open} onClose={onClose} size="lg" fullScreen={small}
      title={<span className="font-bold">{open?.title}{showAnswer && answer.customer ? ` · ${answer.customer.name}` : ''}</span>}>
      {busy ? <Waiting customer={customer} /> : showAnswer ? (
        <>
          <Answer key={answer.id} answer={answer} />
          {task && <Button mt="md" variant="subtle" onClick={() => setEditing(true)}>Change and ask again</Button>}
        </>
      ) : (
        <div className="space-y-4">
          {editing && <button type="button" onClick={() => { setEditing(false); setError(''); }} className="flex items-center gap-1 text-sm font-semibold text-primary"><IconArrowLeft size={16} /> Back to the answer</button>}
          {needsCustomer && <CustomerPicker api={api} value={customer} onChange={setCustomer} />}
          {task === 'message' && (
            <>
              <div>
                <p className="mb-1.5 text-sm font-medium">What is it about?</p>
                <div className="flex flex-wrap gap-2">
                  {PURPOSES.map((p) => (
                    <button key={p} type="button" aria-pressed={purpose === p} onClick={() => setPurpose(p)}
                      className={`rounded-md border px-3 py-1.5 text-sm ${purpose === p ? 'border-primary bg-primary text-white' : 'border-gray-200 dark:border-gray-700'}`}>{p}</button>
                  ))}
                </div>
              </div>
              <div><p className="mb-1.5 text-sm font-medium">Language</p><SegmentedControl fullWidth data={LANGUAGES} value={language} onChange={chooseLanguage} /></div>
            </>
          )}
          {(task === 'message' || task === 'meeting') && (noteOpen
            ? <Textarea label="Anything I should keep in mind?" autoFocus maxLength={300} autosize minRows={2} value={note} onChange={(e) => setNote(e.currentTarget.value)} />
            : <button type="button" onClick={() => setNoteOpen(true)} className="text-sm font-semibold text-primary">+ Add a note (optional)</button>)}
          {error && <div role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <div className="sticky bottom-0 z-10 border-t border-gray-100 bg-white pb-1 pt-3 sm:static sm:border-0 sm:pt-1 dark:border-gray-800 dark:bg-[#1a1b1e]">
            <button type="button" disabled={needsCustomer && !customer} onClick={generate} className={`${styles.glow} flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold disabled:opacity-40`}>
              <IconSparkles size={16} /> {needsCustomer && !customer ? 'Choose a customer first' : task === 'message' ? 'Write it for me' : 'Ask Saarthi'}
            </button>
            <p className="mt-2 text-center text-xs text-gray-500">Uses 1 question. Customer names, phone numbers and ID numbers are not sent to the AI.</p>
          </div>
        </div>
      )}
    </Modal>
  );
}
