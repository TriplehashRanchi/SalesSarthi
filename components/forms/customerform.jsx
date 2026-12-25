'use client';

import PlanNameInput from '@/components/plans/PlanNameInput';
import ExtraPolicies, { AddPolicyButton, incompletePolicy, policiesToSend } from '@/components/customers/ExtraPolicies';
import { useState, useEffect } from 'react';
import Swal from 'sweetalert2';
import ProductLineSelect from '@/components/customers/ProductLineSelect';
import { customerStatusOptions, normalizeCustomerStatus } from '@/utils/customerStatus';
import ProductFieldsInputs, { detailsForRef, missingRequired, useProductFields } from '@/components/customers/ProductFields';

// DB values can be null, a short code ("F"), or a zero date; the inputs need clean strings.
const normalizeGender = (v) => {
  const g = String(v ?? '').trim().toLowerCase();
  if (g === 'm' || g === 'male') return 'Male';
  if (g === 'f' || g === 'female') return 'Female';
  return '';
};

const normalizeStatus = normalizeCustomerStatus;

const toDateInput = (v) => {
  if (!v) return '';
  const d = new Date(v);
  if (isNaN(d.getTime()) || d.getFullYear() < 1900) return '';
  return d.toLocaleDateString('en-CA');
};

const CustomerForm = ({ customerData, onSubmit, hideTitle = false }) => {
  const [formData, setFormData] = useState({
    id: customerData ? customerData.id : Math.floor(Math.random() * 100000000),
    full_name: customerData?.full_name ?? '',
    email: customerData?.email ?? '',
    phone_number: customerData?.phone_number ?? '',
    gender: normalizeGender(customerData?.gender),
    date_of_birth: toDateInput(customerData?.date_of_birth),
    anniversary: toDateInput(customerData?.anniversary),
    address: customerData?.address ?? '',
    company_name: customerData?.company_name ?? '',
    product_name: customerData?.product_name ?? '',
    policy_number: customerData?.policy_number ?? '',
    premium: customerData?.premium ?? '',
    coverage_amount: customerData?.coverage_amount ?? '',
    renewal_date: toDateInput(customerData?.renewal_date),
    status: normalizeStatus(customerData?.status),
    source: customerData?.source ?? '',
    referrer: customerData?.referrer ?? '',
    notes: customerData?.notes ?? '',
    folder_ids: customerData?.folder_ids ?? [],
    // The person's own folders (#11/#12) to put a new customer in, e.g. "Loan".
    personal_folder_ids: [],
    // Product-specific details (#05) of the customer's own product, per product line.
    product_fields: detailsForRef(customerData?.product_details, 0),
  });
  // More policies of a new customer ("Add More Policy"). A saved customer's are managed under Products & Policies.
  const [extraPolicies, setExtraPolicies] = useState([]);
  const [policyError, setPolicyError] = useState(-1);
  const [folderError, setFolderError] = useState('');
  const [detailsError, setDetailsError] = useState('');
  const { byId: productLines } = useProductFields();

  const changePolicies = (next) => {
    setExtraPolicies(next);
    setPolicyError(-1);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // A new customer must go into at least one product line. Existing ones may be saved without.
    if (!customerData && !formData.folder_ids.length && !formData.personal_folder_ids.length) {
      setFolderError('Select at least one product line');
      return;
    }
    const missing = missingRequired(productLines, formData.folder_ids, formData.product_fields);
    if (missing.length) {
      setDetailsError(`Please fill in: ${missing.join(', ')}.`);
      return;
    }
    setDetailsError('');
    const incomplete = incompletePolicy(extraPolicies);
    setPolicyError(incomplete);
    if (incomplete >= 0) return;
    try {
      // onSubmit returns false when it is not done yet (e.g. a duplicate to review) or already showed an error:
      // the form then keeps what was typed and shows nothing.
      const done = await onSubmit(customerData ? formData : { ...formData, extra_policies: policiesToSend(extraPolicies) });
      if (done === false) return;
      Swal.fire('Success', 'Customer data processed successfully!', 'success');
      setFormData({
        id: Math.floor(Math.random() * 100000000),
        full_name: '',
        email: '',
        phone_number: '',
        gender: '',
        date_of_birth: '',
        anniversary: '',
        address: '',
        company_name: '',
        product_name: '',
        policy_number: '',
        premium: '',
        coverage_amount: '',
        renewal_date: '',
        status: 'Active',
        source: '',
        referrer: '',
        notes: '',
        folder_ids: [],
        personal_folder_ids: [],
        product_fields: {},
      });
      setExtraPolicies([]);
    } catch (error) {
      console.error('Error submitting form:', error);
      Swal.fire('Error', 'There was an error submitting the form. Please try again later.', 'error');
    }
  };

  return (
    <div className="form-container">
      {!customerData && !hideTitle && <h2 className="mb-6 text-xl font-semibold text-gray-800 dark:text-white-light">Add New Customer</h2>}

      <form onSubmit={handleSubmit} className="grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-6 lg:grid-cols-3 max-sm:[&_.form-input]:!bg-transparent max-sm:[&_.form-select]:!bg-transparent max-sm:[&_.form-textarea]:!bg-transparent">
        <div className="min-w-0 max-sm:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
          <input
            type="text"
            name="full_name"
            placeholder="Enter Full Name"
            value={formData.full_name}
            onChange={handleInputChange}
            className="form-input w-full"
            required
          />
        </div>

        <div className="min-w-0 max-sm:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
          <input
            type="email"
            name="email"
            placeholder="Enter Email"
            value={formData.email}
            onChange={handleInputChange}
            className="form-input w-full"
          />
        </div>

        <div className="min-w-0 max-sm:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Phone Number</label>
          <input
            type="tel"
            name="phone_number"
            placeholder="Enter Phone Number"
            value={formData.phone_number}
            onChange={handleInputChange}
            className="form-input w-full"
            required
          />
        </div>

        <div className="min-w-0 max-sm:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Product Line{!customerData && <span className="text-red-500"> *</span>}
          </label>
          <ProductLineSelect
            label={null}
            value={formData.folder_ids}
            onChange={(ids) => {
              setFormData((prev) => ({ ...prev, folder_ids: ids }));
              if (ids.length) setFolderError('');
            }}
            {...(!customerData && {
              personalValue: formData.personal_folder_ids,
              onPersonalChange: (ids) => {
                setFormData((prev) => ({ ...prev, personal_folder_ids: ids }));
                if (ids.length) setFolderError('');
              },
            })}
            error={folderError}
            placeholder="Select product line"
          />
        </div>

        {/* Fields of the chosen product line(s), e.g. Sum Assured for Life Insurance */}
        <div className="col-span-2 min-w-0 empty:hidden lg:col-span-3">
          <ProductFieldsInputs
            folderIds={formData.folder_ids}
            value={formData.product_fields}
            onChange={(next) => { setFormData((prev) => ({ ...prev, product_fields: next })); setDetailsError(''); }}
            idPrefix="cust"
          />
          {detailsError && <p className="mt-1 text-sm text-red-600">{detailsError}</p>}
        </div>

        <div className="min-w-0">
          <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
          <select
            name="gender"
            value={formData.gender}
            onChange={handleInputChange}
            className="form-select w-full"
          >
            <option value="">Select Gender</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </select>
        </div>

        <div className="min-w-0">
          <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
          <input
            type="date"
            name="date_of_birth"
            value={formData.date_of_birth}
            onChange={handleInputChange}
            className="form-input w-full"
          />
        </div>

        <div className="min-w-0">
          <label className="block text-sm font-medium text-gray-700 mb-1">Anniversary</label>
          <input
            type="date"
            name="anniversary"
            value={formData.anniversary}
            onChange={handleInputChange}
            className="form-input w-full"
          />
        </div>

        <div className="min-w-0 max-sm:order-1 max-sm:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Address</label>
          <textarea
            name="address"
            placeholder="Enter Address"
            value={formData.address}
            onChange={handleInputChange}
            className="form-textarea w-full"
          ></textarea>
        </div>

        <div className="min-w-0 max-sm:order-1 max-sm:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Company Name</label>
          <input
            type="text"
            name="company_name"
            value={formData.company_name}
            onChange={handleInputChange}
            className="form-input w-full"
          />
        </div>

        <div className="min-w-0 max-sm:order-1">
          <PlanNameInput label="Product Name" value={formData.product_name} onChange={(v) => setFormData((f) => ({ ...f, product_name: v }))} />
        </div>

        <div className="min-w-0 max-sm:order-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">Policy Number</label>
          <input
            type="text"
            name="policy_number"
            value={formData.policy_number}
            onChange={handleInputChange}
            className="form-input w-full"
          />
        </div>

        <div className="min-w-0 max-sm:order-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">Premium</label>
          <input
            type="number"
            name="premium"
            value={formData.premium}
            onChange={handleInputChange}
            className="form-input w-full"
          />
        </div>

        <div className="min-w-0 max-sm:order-1">
          <label className="block text-sm font-medium text-gray-700 mb-1">Coverage Amount</label>
          <input
            type="number"
            name="coverage_amount"
            value={formData.coverage_amount}
            onChange={handleInputChange}
            className="form-input w-full"
          />
        </div>

        <div className="min-w-0">
          <label className="block text-sm font-medium text-gray-700 mb-1">Renewal Date</label>
          <input
            type="date"
            name="renewal_date"
            value={formData.renewal_date}
            onChange={handleInputChange}
            className="form-input w-full"
          />
        </div>

        <div className="min-w-0 max-sm:order-1 max-sm:col-span-2">
          <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
          <select
            name="status"
            value={formData.status}
            onChange={handleInputChange}
            className="form-select w-full"
          >
            {customerStatusOptions(formData.status).map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>

        {!customerData && extraPolicies.length > 0 && (
          <div className="order-1 col-span-2 min-w-0 lg:col-span-3">
            <ExtraPolicies policies={extraPolicies} onChange={changePolicies} errorIndex={policyError} />
          </div>
        )}

        <div className="col-span-2 lg:col-span-3 flex items-stretch gap-3 order-2 pt-2">
          {!customerData && <AddPolicyButton policies={extraPolicies} onChange={changePolicies} className="max-sm:flex-1" />}
          <button type="submit" className="btn btn-primary ml-auto whitespace-nowrap max-sm:flex-1 max-sm:px-2">
            {customerData ? 'Update Customer' : 'Add Customer'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CustomerForm;
