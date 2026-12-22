// Calls and small helpers shared by the renewal screens.
import axios from 'axios';
import { authHeaders } from '@/utils/authHeaders';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000';
const base = `${API_URL}/api/renewals`;
const h = async () => ({ headers: await authHeaders() });

export const renewalApi = {
  fields: async () => (await axios.get(`${base}/fields`, await h())).data,
  suggestMapping: async (headers) => (await axios.post(`${base}/import/mapping`, { headers }, await h())).data.mapping,
  check: async (body) => (await axios.post(`${base}/import/check`, body, await h())).data,
  commit: async (body) => (await axios.post(`${base}/import/commit`, body, await h())).data,
  imports: async () => (await axios.get(`${base}/imports`, await h())).data.imports,
  importReport: async (id) => (await axios.get(`${base}/imports/${id}/report`, await h())).data,
  summary: async (params) => (await axios.get(`${base}/summary`, { ...(await h()), params })).data,
  list: async (params) => (await axios.get(base, { ...(await h()), params })).data,
  get: async (id) => (await axios.get(`${base}/${id}`, await h())).data,
  create: async (body) => (await axios.post(base, body, await h())).data,
  update: async (id, body) => (await axios.put(`${base}/${id}`, body, await h())).data,
  confirm: async (id, body) => (await axios.post(`${base}/${id}/payment-confirmation`, body, await h())).data,
  signal: async (id, type, note) => (await axios.post(`${base}/${id}/signals`, { type, note }, await h())).data,
  reminderSettings: async () => (await axios.get(`${base}/reminders/settings`, await h())).data,
  saveReminderSettings: async (body) => (await axios.put(`${base}/reminders/settings`, body, await h())).data.settings,
  runReminders: async () => (await axios.post(`${base}/reminders/run`, {}, await h())).data,
  resolve: async (conflictId, decision) => (await axios.post(`${base}/conflicts/${conflictId}/resolve`, { decision }, await h())).data,
};

// What the person should read when something fails: the server's plain message, else ours.
export const errorText = (err, fallback) => err?.response?.data?.message || (err?.response ? fallback : 'Could not reach the server. Please check your internet and try again.');

export const FIELD_LABELS = {
  customer_name: 'Customer name', mobile_number: 'Mobile number', insurer: 'Insurance company', policy_number: 'Policy number', category: 'Insurance type',
  product_name: 'Plan / product', due_date: 'Renewal due date', amount_due: 'Amount due', payment_frequency: 'Payment frequency',
  policy_expiry_date: 'Policy expiry date', status: 'Status', advisor_id: 'Advisor',
};

export const money = (n) => (n === null || n === undefined ? '—' : `₹${Number(n).toLocaleString('en-IN')}`);
export const showDate = (t) => {
  if (!t) return '—';
  const [y, m, d] = String(t).slice(0, 10).split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};
export const showDateTime = (t) => (t ? new Date(t).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
export const daysLeft = (t) => {
  if (!t) return null;
  const [y, m, d] = String(t).slice(0, 10).split('-').map(Number);
  const now = new Date();
  return Math.round((new Date(y, m - 1, d) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 86400000);
};
export const leftLabel = (r) => {
  if (r.status !== 'Pending') return '';
  const n = daysLeft(r.due_date);
  if (n === null) return '';
  if (n < 0) return `${Math.abs(n)} day${Math.abs(n) === 1 ? '' : 's'} late`;
  return n === 0 ? 'Due today' : `${n} day${n === 1 ? '' : 's'} left`;
};
export const STATUS_COLORS = { Pending: 'blue', Paid: 'green', Renewed: 'teal', Overdue: 'red', Other: 'gray' };
export const CATEGORY_COLORS = { Life: 'violet', Health: 'cyan', General: 'orange' };

// ₹52.4 L, ₹1.2 Cr, ₹8,500: short money for cards.
export const shortMoney = (n) => {
  const v = Number(n || 0);
  if (v >= 10000000) return `₹${(v / 10000000).toFixed(v >= 100000000 ? 0 : 2).replace(/\.?0+$/, '')} Cr`;
  if (v >= 100000) return `₹${(v / 100000).toFixed(v >= 10000000 ? 0 : 1).replace(/\.0$/, '')} L`;
  return `₹${v.toLocaleString('en-IN')}`;
};

// Call and WhatsApp are started by the advisor themselves: nothing is sent to the customer automatically.
export const callLink = (r) => (r.mobile_number ? `tel:${r.mobile_number}` : null);
export const whatsappLink = (r) => {
  if (!r.mobile_number) return null;
  const first = String(r.customer_name || '').trim().split(/\s+/)[0];
  const text = `Hello ${first}, this is a reminder that your ${r.insurer} ${r.product_name || 'policy'} (policy no. ${r.policy_number}) is due for renewal on ${showDate(r.due_date)}${r.amount_due ? `. The premium is ${money(r.amount_due)}` : ''}. Please let me know a convenient time to complete it.`;
  return `https://wa.me/91${r.mobile_number.slice(-10)}?text=${encodeURIComponent(text)}`;
};
