'use client';
// "Add More Policy" on the Add Customer form: each extra policy gets its own box with the same policy fields.
// The form saves them together with the customer; afterwards they show under Products & Policies on the profile.
import { IconPlus, IconTrash } from '@tabler/icons-react';
import PlanNameInput from '@/components/plans/PlanNameInput';
import { CUSTOMER_STATUSES } from '@/utils/customerStatus';

export const MAX_EXTRA_POLICIES = 20; // same limit as the API
const VALUE_FIELDS = ['company_name', 'product_name', 'policy_number', 'premium', 'coverage_amount', 'renewal_date'];

let nextKey = 1;
const emptyPolicy = () => ({ key: nextKey++, company_name: '', product_name: '', policy_number: '', premium: '', coverage_amount: '', renewal_date: '', status: 'Active' });

const filled = (v) => String(v ?? '').trim() !== '';

// Index of the first box that has details but nothing to recognise the policy by, or -1.
export const incompletePolicy = (policies) =>
  policies.findIndex((p) => VALUE_FIELDS.some((f) => filled(p[f])) && !filled(p.company_name) && !filled(p.product_name) && !filled(p.policy_number));

// What is sent to the API. Empty boxes are skipped there, so "Policy 3" in its messages is Policy 3 on screen.
export const policiesToSend = (policies) => policies.map(({ key, ...p }) => p);

// Opens one more box. Kept apart from the boxes so the form can show it in the same line as its save button.
export function AddPolicyButton({ policies, onChange, className = '' }) {
  if (policies.length >= MAX_EXTRA_POLICIES) return null;
  return (
    <button type="button" onClick={() => onChange((list) => [...list, emptyPolicy()])}
      className={`flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md border border-dashed border-blue-400 px-2 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 sm:px-5 ${className}`}>
      <IconPlus size={16} className="shrink-0" /> Add More Policy
    </button>
  );
}

// errorIndex: the box to show the "please fill in" message on (-1 = none).
export default function ExtraPolicies({ policies, onChange, errorIndex = -1 }) {
  const set = (key, field, value) => onChange((list) => list.map((p) => (p.key === key ? { ...p, [field]: value } : p)));

  return (
    <div className="space-y-4">
      {policies.map((p, i) => {
        const number = i + 2; // policy 1 is the one in the main form
        const input = (field, label, props = {}, className = '') => {
          const id = `policy-${p.key}-${field}`;
          return (
            <div className={`min-w-0 ${className}`}>
              <label htmlFor={id} className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
              <input id={id} type="text" value={p[field]} onChange={(e) => set(p.key, field, e.target.value)} className="form-input w-full" {...props} />
            </div>
          );
        };
        return (
          <section key={p.key} aria-label={`Policy ${number}`} className={`min-w-0 rounded-lg border p-3 sm:p-4 ${errorIndex === i ? 'border-red-400' : 'border-gray-200 dark:border-gray-700'}`}>
            <div className="mb-3 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-gray-800 dark:text-white-light">Policy {number}</h3>
              <button type="button" onClick={() => onChange((list) => list.filter((x) => x.key !== p.key))} aria-label={`Remove policy ${number}`}
                className="flex items-center gap-1 rounded px-2 py-1.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20">
                <IconTrash size={16} /> Remove
              </button>
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-6 lg:grid-cols-3">
              {input('company_name', 'Company Name', { maxLength: 100 }, 'max-sm:col-span-2')}
              <PlanNameInput label="Product Name" value={p.product_name} onChange={(v) => set(p.key, 'product_name', v)} className="max-sm:col-span-2" />
              {input('policy_number', 'Policy Number', { maxLength: 50 }, 'max-sm:col-span-2')}
              {input('premium', 'Premium', { type: 'number', min: 0, step: '0.01', inputMode: 'decimal' })}
              {input('coverage_amount', 'Coverage Amount', { type: 'number', min: 0, step: '0.01', inputMode: 'decimal' })}
              {input('renewal_date', 'Renewal Date', { type: 'date' })}
              <div className="min-w-0">
                <label htmlFor={`policy-${p.key}-status`} className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Status</label>
                <select id={`policy-${p.key}-status`} value={p.status} onChange={(e) => set(p.key, 'status', e.target.value)} className="form-select w-full">
                  {CUSTOMER_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
            </div>
            {errorIndex === i && <p role="alert" className="mt-3 text-sm text-red-600">Please enter the company name, product name or policy number, or remove this policy.</p>}
          </section>
        );
      })}
    </div>
  );
}
