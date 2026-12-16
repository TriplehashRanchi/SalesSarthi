// The input sheets per product line, exactly as the sheets are given to customers: same column names, same order.
// [column header in the file, field it fills]. A field is either a common customer field (full_name, phone_number,
// ...) or one of the product line's own fields (scheme_name, vehicle_number, ...). 'S No.' fills nothing.
// The sample file of a product line is built from this list, and the same headers are matched on upload.
export const SHEET_TEMPLATES = {
  'mutual fund': [
    ['S No.', null], ['Name', 'full_name'], ['Phone', 'phone_number'], ['DOB', 'date_of_birth'], ['Address', 'address'],
    ['Nominee', 'nominee_name'], ['Portfolio Number', 'folio_number'], ['MF Company', 'company_name'], ['Scheme Name', 'scheme_name'],
    ['Scheme Type', 'scheme_type'], ['Start Date', 'start_date'], ['Investment Amount', 'sip_amount'],
    ['Frequency (Monthly, qtrly, semi-annual, annual, one time)', 'frequency'], ['Renewal date if any', 'renewal_date'],
  ],
  'general insurance': [
    ['S No.', null], ['Name', 'full_name'], ['Phone', 'phone_number'], ['DOB', 'date_of_birth'], ['Address', 'address'],
    ['Vehicle', 'vehicle_model'], ['Vehicle Number', 'vehicle_number'], ['Vehicle Type', 'vehicle_type'],
    ['Insurance Type (Third Party, comprehensive, OWN Damage)', 'cover_type'], ['Policy Number', 'policy_number'],
    ['Start Date', 'policy_start_date'], ['Renewal Date', 'renewal_date'], ['Claim if any', 'claim_details'],
  ],
  loan: [
    ['S No.', null], ['Name', 'full_name'], ['Phone', 'phone_number'], ['email', 'email'], ['Address', 'address'], ['Occupation', 'occupation'],
    ['CIBIL Score (if known)', 'cibil_score'], ['Loan Type (Personal, business, LAP, Home Loan, Auto Loan)', 'loan_type'],
    ['Loan Account Number', 'loan_account_number'], ['Loan Amount', 'loan_amount'], ['Start Date', 'start_date'], ['End Date', 'end_date'],
    ['EMI amount', 'emi_amount'], ['Bank or NBFC Name', 'bank_name'], ['EMI Duration (tenure)', 'emi_tenure'],
  ],
  'sme insurance': [
    ['Business Legal Name', 'full_name'], ['Contact Person', 'contact_person'], ['Mobile Number', 'phone_number'], ['Email', 'email'],
    ['Saarthi Business ID', 'business_id'], ['GSTIN', 'gstin'], ['Business Activity', 'business_activity'], ['Insurer Name', 'company_name'],
    ['Policy Number', 'policy_number'], ['Coverage Category', 'coverage_category'], ['Policy Product Name', 'product_name'],
    ['Policy Start Date', 'policy_start_date'], ['Policy Expiry Date', 'renewal_date'], ['Policy Status', 'policy_status'],
    ['Risk Location Scope', 'risk_location_scope'], ['Insured Premises Address', 'premises_address'], ['Risk PIN Code', 'risk_pin_code'],
    ['Total Sum Insured INR', 'coverage_amount'], ['Limit of Liability INR', 'limit_of_liability'],
    ['Total Premium Including GST INR', 'premium'], ['Claim in This Policy Period', 'claim_in_period'],
    ['Policy Schedule Reference', 'policy_schedule_ref'], ['Assigned Advisor ID', 'assigned_advisor_id'],
  ],
};

// Extra header names for a field while matching an uploaded file's columns.
export const templateAliases = (field, target, line) => {
  const out = [];
  Object.entries(SHEET_TEMPLATES).forEach(([name, cols]) => {
    cols.forEach(([header, t]) => {
      if (t !== target) return;
      // Product-line fields only take the header from their own line's sheet; common fields from any.
      if (field.folder_name && name !== line) return;
      out.push(header);
    });
  });
  return out;
};
