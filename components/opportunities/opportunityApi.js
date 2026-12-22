// Calls and wording shared by the opportunity screens.
import axios from 'axios';
import { authHeaders } from '@/utils/authHeaders';
import { money, showDate } from '@/components/renewals/renewalApi';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const base = `${API_URL}/api/opportunities`;
const h = async () => ({ headers: await authHeaders() });

export const opportunityApi = {
  dashboard: async (refresh) => (await axios.get(base, { ...(await h()), params: refresh ? { refresh: 1 } : {} })).data,
  get: async (id) => (await axios.get(`${base}/${id}`, await h())).data,
  status: async (id, body) => (await axios.post(`${base}/${id}/status`, body, await h())).data,
  followUp: async (id, body) => (await axios.post(`${base}/${id}/followup`, body, await h())).data,
  book: async (body) => (await axios.post(`${API_URL}/api/appointments`, body, await h())).data,
  rules: async () => (await axios.get(`${base}/rules`, await h())).data.rules,
  saveRules: async (rules) => (await axios.put(`${base}/rules`, { rules }, await h())).data.rules,
  forCustomer: async (id) => (await axios.get(`${base}/customer/${id}`, await h())).data.opportunities,
};

export const PRIORITY_COLORS = { High: 'red', Medium: 'orange', Normal: 'blue', Verify: 'gray' };
export const PRIORITY_LABELS = { High: 'High', Medium: 'Medium', Normal: 'Normal', Verify: 'Needs verification' };

export const dueLabel = (o, today) => {
  if (!o.due_date) return '—';
  if (o.due_date === today) return 'Today';
  return o.due_date < today ? `Overdue · ${showDate(o.due_date)}` : showDate(o.due_date);
};
export const sources = (o) => [...new Set((o.evidence || []).map((e) => e.source))].join(', ');
export const amount = (n) => (n || n === 0 ? money(Math.round(n)) : '—');

const phoneDigits = (m) => {
  const d = String(m || '').replace(/\D/g, '');
  return d.length === 10 ? `91${d}` : d;
};

// Drafts only: nothing is sent until the advisor presses send in WhatsApp. Figures are never put in a message.
const TOPIC = {
  life: ['your family protection plan', 'family income protection'], health: ['your health cover', 'health cover for your family'],
  critical: ['critical illness cover', 'protection against serious illness'], accident: ['accident and disability cover', 'accident protection'],
  emergency: ['your emergency fund', 'money kept aside for emergencies'], retirement: ['your retirement plan', 'retirement planning'],
  child: ["your child's future plan", "your child's education and future goals"], loans: ['your loans', 'your current loans and EMIs'],
  wealth: ['your investments', 'your savings and investments'], tax: ['your tax planning', 'tax planning'],
  estate: ['your family provision', 'nomination and estate planning'], fhc_review: ['your financial health checkup', 'a fresh financial health checkup'],
  no_fhc: ['your financial health checkup', 'a short financial health checkup'], kundli_followup: ['your Financial Kundli', 'the points from your Financial Kundli'],
  annual_review: ['your annual review', 'your yearly financial review'], no_contact: ['catching up', 'how things are going'],
};

export const drafts = (o) => {
  const first = String(o.customer_name || '').trim().split(/\s+/)[0] || 'there';
  if (o.type === 'birthday') return { message: `Happy birthday ${first}! Wishing you good health and a wonderful year ahead.`, script: ['Wish them well. Do not sell on this call.', 'Ask how the family is.', 'If they raise a need, offer a meeting on another day.'], agenda: [] };
  if (o.type === 'anniversary') return { message: `Happy anniversary ${first}! Wishing you and your family many happy years together.`, script: ['Congratulate them warmly.', 'Ask about any family changes this year.'], agenda: [] };
  if (o.type === 'renewal') {
    return {
      message: `Hello ${first}, your policy renewal is due on ${showDate(o.due_date)}. Please let me know a convenient time so we can complete it without a break in cover.`,
      script: ['Confirm the policy and the due date.', 'Ask if the premium has already been paid; if yes, ask for the receipt.', 'Explain what stops if the policy lapses.', 'Agree a date for payment.'],
      agenda: ['Check the policy details and nominee', 'Review whether the cover is still enough', 'Complete the renewal and collect proof'],
    };
  }
  const [short, long] = TOPIC[o.type] || ['your financial plan', 'your financial plan'];
  return {
    message: `Hello ${first}, I was reviewing ${short} and would like to discuss it with you. Could we meet for 20 minutes this week?`,
    script: [`"${first}, I am calling about ${long}."`, 'Ask what has changed since we last spoke (income, family, loans).', 'Confirm the figures on record before suggesting anything.', 'Ask for a meeting and fix the date on this call.'],
    agenda: [`Confirm current details for ${long}`, 'Show what is needed against what is in place', 'Discuss options and affordability', 'Agree the next step and date'],
  };
};

export const whatsapp = (o, text) => (o.mobile ? `https://wa.me/${phoneDigits(o.mobile)}?text=${encodeURIComponent(text)}` : null);
