// Calls for the Ask Saarthi AI screens.
import axios from 'axios';
import { authHeaders } from '@/utils/authHeaders';

const base = `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/saarthi-ai`;
const h = async () => ({ headers: await authHeaders() });

export const saarthiApi = {
  home: async () => (await axios.get(`${base}/home`, await h())).data,
  startTrial: async () => (await axios.post(`${base}/trial`, {}, await h())).data.membership,
  customers: async (q) => (await axios.get(`${base}/customers`, { ...(await h()), params: { q } })).data.customers,
  history: async () => (await axios.get(`${base}/history`, await h())).data.history,
  ask: async (body) => (await axios.post(`${base}/ask`, body, await h())).data,
};
