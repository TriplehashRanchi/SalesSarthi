// The sample file people can download, with one example for each kind of policy.
import { xlsxBlob, downloadBlob } from '@/utils/spreadsheet';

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

export const downloadSample = () => {
  const cols = SAMPLE_COLUMNS.map(([label, key]) => ({ key, label }));
  downloadBlob(xlsxBlob(cols, SAMPLE_ROWS, 'Renewals'), 'renewals_sample.xlsx');
};
