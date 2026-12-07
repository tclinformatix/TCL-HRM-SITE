import { todayDhaka } from '@/utils/dhakaDate';

/**
 * Global Dropdown Registry
 * Single source of truth for all dropdown mappings, query parameters,
 * and label/value formatting across the ERP system.
 */

export const DROPDOWN_REGISTRY = {
  // ─── Static Lookups ──────────────────────────────────────────────────────────
  status: {
    isStatic: true,
    responseKey: 'status',
    label: 'Status',
    placeholder: 'All Statuses',
    filterPlaceholder: 'All Statuses',
    queryParamKey: 'status',
  },
  industry_type: {
    isStatic: true,
    responseKey: 'industry_type',
    label: 'Industry Type',
    placeholder: 'Select Industry Type...',
    filterPlaceholder: 'All Industry Types',
    queryParamKey: 'industry_type',
  },
  company: {
    isStatic: true,
    responseKey: 'companies',
    valueKey: 'id',
    labelKey: (c) => c?.company_name || c?.name || c?.label || '',
    label: 'Company',
    placeholder: 'Select Company...',
    queryParamKey: 'company_id',
  },
  resignation_reason: {
    isStatic: true,
    responseKey: 'resignation_reason',
    label: 'Resignation Reason',
    placeholder: 'Select Reason...',
    queryParamKey: 'resignation_reason',
  },
  termination_type: {
    isStatic: true,
    responseKey: 'termination_type',
    label: 'Termination Type',
    placeholder: 'Select Termination Type...',
    queryParamKey: 'termination_type',
  },
  termination_reason: {
    isStatic: true,
    responseKey: 'termination_reason',
    label: 'Termination Reason',
    placeholder: 'Select Reason...',
    queryParamKey: 'termination_reason',
  },
  initiated_by: {
    isStatic: true,
    responseKey: 'initiated_by',
    label: 'Initiated By',
    placeholder: 'Select Initiated By...',
    queryParamKey: 'initiated_by',
  },
  notice_period: {
    isStatic: true,
    responseKey: 'notice_period',
    label: 'Notice Period',
    placeholder: 'Select Notice Period...',
    queryParamKey: 'notice_period',
  },
  action_type: {
    isStatic: true,
    responseKey: 'action_types',
    label: 'Action Type',
    placeholder: 'Select Action Type...',
    queryParamKey: 'action_type',
  },
  appraisal_type: {
    isStatic: true,
    responseKey: 'appraisal_types',
    label: 'Salary Change',
    placeholder: 'Select Salary Change...',
    queryParamKey: 'appraisal_type',
  },
  requested_status: {
    isStatic: true,
    responseKey: 'attendance_choices',
    valueKey: 'value',
    labelKey: 'label',
    label: 'Requested Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Requested Statuses',
    queryParamKey: 'requested_status',
  },
  overtime_status: {
    isStatic: true,
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'All Statuses',
    filterPlaceholder: 'All Statuses',
    options: [
      { value: 'PENDING', label: 'Pending Approval' },
      { value: 'APPROVED', label: 'Approved' },
      { value: 'REJECTED', label: 'Rejected' },
      { value: 'PAID', label: 'Paid' },
    ],
  },
  approval_status: {
    isStatic: true,
    responseKey: 'approval_status',
    label: 'Approval Status',
    placeholder: 'Select Approval Status...',
    queryParamKey: 'approval_status',
  },
  fiscal_year: {
    isStatic: true,
    label: 'Fiscal Year',
    placeholder: 'All Fiscal Years',
    queryParamKey: 'fiscal_year',
    options: Array.from({ length: 7 }, (_, i) => {
      const year = String(new Date().getFullYear() - 3 + i);
      return { value: year, label: year };
    }),
  },
  year: {
    isStatic: true,
    label: 'Year',
    placeholder: 'All Years',
    queryParamKey: 'year',
    options: Array.from({ length: 7 }, (_, i) => {
      const year = String(new Date().getFullYear() + 1 - i);
      return { value: year, label: year };
    }),
  },
  investment_type: {
    isStatic: true,
    responseKey: 'investment_type',
    label: 'Investment Type',
    placeholder: 'All Investment Types',
    queryParamKey: 'investment_type',
  },
  declaration_status: {
    isStatic: true,
    responseKey: 'declaration_status',
    label: 'Declaration Status',
    placeholder: 'All Statuses',
    queryParamKey: 'status',
  },
  is_applied: {
    isStatic: true,
    label: 'Status',
    placeholder: 'All Statuses',
    queryParamKey: 'is_applied',
    options: [
      { value: 'true', label: 'Applied' },
      { value: 'false', label: 'Scheduled' },
    ],
  },
  min_salary: {
    label: 'Min Salary',
    queryParamKey: 'min_salary',
  },
  max_salary: {
    label: 'Max Salary',
    queryParamKey: 'max_salary',
  },
  calculation_type: {
    isStatic: true,
    label: 'Calculation Type',
    placeholder: 'All Calculation Types',
    queryParamKey: 'calculation_type',
    options: [
      { value: 'FIXED', label: 'Fixed Amount' },
      { value: 'PERCENTAGE', label: 'Percentage' },
      { value: 'PERFORMANCE', label: 'Performance Based' },
    ],
  },
  is_taxable: {
    isStatic: true,
    label: 'Taxable Status',
    placeholder: 'All Taxable Statuses',
    queryParamKey: 'is_taxable',
    options: [
      { value: 'true', label: 'Taxable' },
      { value: 'false', label: 'Non-Taxable' },
    ],
  },
  is_recurring: {
    isStatic: true,
    label: 'Recurrence',
    placeholder: 'All Recurrence Types',
    queryParamKey: 'is_recurring',
    options: [
      { value: 'true', label: 'Recurring' },
      { value: 'false', label: 'One-Time' },
    ],
  },
  is_mandatory: {
    isStatic: true,
    label: 'Mandatory Status',
    placeholder: 'All Mandatory Statuses',
    queryParamKey: 'is_mandatory',
    options: [
      { value: 'true', label: 'Mandatory' },
      { value: 'false', label: 'Optional' },
    ],
  },
  category: {
    isStatic: true,
    label: 'Category',
    placeholder: 'All Categories',
    queryParamKey: 'category',
    options: [
      { value: 'STATUTORY', label: 'Statutory Deduction' },
      { value: 'TAX', label: 'Tax' },
      { value: 'INSURANCE', label: 'Insurance' },
      { value: 'LOAN', label: 'Loan Repayment' },
      { value: 'ADVANCE', label: 'Salary Advance' },
      { value: 'VOLUNTARY', label: 'Voluntary Deduction' },
      { value: 'OTHER', label: 'Other' },
    ],
  },
  gender: {
    isStatic: true,
    label: 'Gender',
    placeholder: 'Select Gender',
    filterPlaceholder: 'All Genders',
    queryParamKey: 'gender',
    options: [
      { value: 'male', label: 'Male' },
      { value: 'female', label: 'Female' },
    ],
  },
  advice_status: {
    isStatic: true,
    label: 'Status',
    placeholder: 'All Statuses',
    filterPlaceholder: 'All Statuses',
    queryParamKey: 'status',
    options: [
      { value: 'DRAFT', label: 'Draft' },
      { value: 'ISSUED', label: 'Issued' },
      { value: 'DISBURSED', label: 'Disbursed' },
      { value: 'CANCELLED', label: 'Cancelled' },
    ],
  },

  // ─── Dynamic Lookups ─────────────────────────────────────────────────────────
  employee: {
    apiKey: 'employee',
    responseKey: 'employees',
    queryParamKey: 'employee_id',
    searchParam: 'employee_search',
    pageParam: 'employees_page',
    requiresCompany: true,
    optionalDependencies: {
      locationId: 'location_id',
      departmentId: 'department_id',
      designationId: 'designation_id',
    },
    valueKey: (emp) => String(emp.employee_code || emp.employee_id || emp.employee || emp.id || ''),
    labelKey: (emp) => {
      const name = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
        .filter(Boolean)
        .join(' ') || emp.employee_full_name || emp.full_name || emp.name || '';
      const id = emp.employee_code || emp.employee_id ? ` (${emp.employee_code || emp.employee_id})` : '';
      const desig = emp.employee_designation__title || emp.designation_name || emp.designation?.title
        ? ` - ${emp.employee_designation__title || emp.designation_name || emp.designation?.title}`
        : '';
      return `${name}${id}${desig}`.trim();
    },
    label: 'Employee',
    placeholder: 'Select Employee...',
  },

  resignation_policy: {
    apiKey: 'resignation_policy',
    responseKey: 'resignation_policy',
    queryParamKey: 'notice_period_type',
    searchParam: 'resignation_policy_search',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (p) => {
      const name = p.notice_period_name || 'Policy';
      const days = p.notice_period_days !== undefined && p.notice_period_days !== null
        ? ` (${p.notice_period_days} Days)`
        : '';
      return `${name}${days}`.trim();
    },
    label: 'Notice Period Policy',
    placeholder: 'Select Policy...',
  },

  termination_policy: {
    apiKey: 'termination_policy',
    responseKey: 'termination_policy',
    queryParamKey: 'termination_policy',
    searchParam: 'termination_policy_search',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (p) => {
      const name = p.notice_period_name || 'Policy';
      const days = p.notice_period_days !== undefined && p.notice_period_days !== null
        ? ` (${p.notice_period_days} Days)`
        : '';
      return `${name}${days}`.trim();
    },
    label: 'Notice Period Policy',
    placeholder: 'Select Policy...',
  },

  location: {
    apiKey: 'location',
    responseKey: 'locations',
    queryParamKey: 'location_id',
    searchParam: 'location_search',
    pageParam: 'locations_page',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (l) => `${l.name || l.title}${l.location_code ? ` (${l.location_code})` : ''}`,
    label: 'Working Location',
    placeholder: 'Select Working Location...',
  },

  current_location: {
    apiKey: 'location',
    responseKey: 'locations',
    queryParamKey: 'current_location',
    searchParam: 'location_search',
    pageParam: 'locations_page',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (l) => `${l.name || l.title}${l.location_code ? ` (${l.location_code})` : ''}`,
    label: 'Current Location',
    placeholder: 'Select Current Location...',
    filterPlaceholder: 'All Current Locations',
  },

  transferred_location: {
    apiKey: 'location',
    responseKey: 'locations',
    queryParamKey: 'transferred_location',
    searchParam: 'location_search',
    pageParam: 'locations_page',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (l) => `${l.name || l.title}${l.location_code ? ` (${l.location_code})` : ''}`,
    label: 'Transferred Location',
    placeholder: 'Select Transferred Location...',
    filterPlaceholder: 'All Transferred Locations',
  },

  mess_fooding: {
    apiKey: 'mess_fooding',
    responseKey: 'mess_fooding',
    queryParamKey: 'mess_fooding_id',
    searchParam: 'mess_fooding_search',
    pageParam: 'mess_fooding_page',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (item) => item.location__name || item.location_name || item.name || `Setup #${item.id || item.pk}`,
    label: 'Mess Fooding Location',
    placeholder: 'Select Mess Fooding Location...',
  },

  department: {
    apiKey: 'department',
    responseKey: 'departments',
    queryParamKey: 'department_id',
    searchParam: 'department_search',
    pageParam: 'departments_page',
    requiresCompany: true,
    optionalDependencies: {
      locationId: 'location_id',
    },
    valueKey: 'id',
    labelKey: (d) => `${d.name || d.title}${d.location__name ? ` • ${d.location__name}` : ''}`,
    label: 'Department',
    placeholder: 'Select Department...',
  },

  designation: {
    apiKey: 'designation',
    responseKey: 'designations',
    queryParamKey: 'final_designation',
    searchParam: 'designation_search',
    pageParam: 'designations_page',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (d) => `${d.title || d.name}${d.designation_code ? ` (${d.designation_code})` : ''}`,
    label: 'Designation',
    placeholder: 'Select Designation...',
  },

  designation_id: {
    apiKey: 'designation',
    responseKey: 'designations',
    queryParamKey: 'designation_id',
    searchParam: 'designation_search',
    pageParam: 'designations_page',
    requiresCompany: true,
    optionalDependencies: {
      locationId: 'location_id',
      departmentId: 'department_id',
    },
    valueKey: 'id',
    labelKey: (d) => `${d.title || d.name}${d.designation_code ? ` (${d.designation_code})` : ''}`,
    label: 'Designation',
    placeholder: 'Select Designation...',
    filterPlaceholder: 'All Designations',
  },

  // ─── Business & Company Lookups ─────────────────────────────────────────────
  company_type: {
    isStatic: true,
    responseKey: 'company_type',
    label: 'Company Type',
    placeholder: 'Select Company Type...',
    filterPlaceholder: 'All Company Types',
    queryParamKey: 'company_type',
  },
  company_group: {
    apiKey: 'company_group',
    responseKey: 'company_group',
    queryParamKey: 'company_group_id',
    searchParam: 'company_group_search',
    requiresCompany: false,
    valueKey: 'id',
    labelKey: 'name',
    label: 'Company Group',
    placeholder: 'Select Company Group...',
    filterPlaceholder: 'All Company Groups',
  },
  industry: {
    apiKey: 'industry',
    responseKey: 'industry',
    queryParamKey: 'industry_id',
    searchParam: 'industry_search',
    requiresCompany: false,
    valueKey: 'id',
    labelKey: 'name',
    label: 'Industry',
    placeholder: 'Select Industry...',
    filterPlaceholder: 'All Industries',
  },
  location_type: {
    isStatic: true,
    responseKey: 'location_type',
    label: 'Location Type',
    placeholder: 'Select Location Type...',
    filterPlaceholder: 'All Location Types',
    queryParamKey: 'location_type',
  },
  department_type: {
    apiKey: 'department_type',
    responseKey: 'department_types',
    queryParamKey: 'department_type_id',
    searchParam: 'department_type_search',
    pageParam: 'department_types_page',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (item) => item?.department_type || item?.name || 'Department Type',
    label: 'Department Type',
    placeholder: 'Select Department Type...',
    filterPlaceholder: 'All Department Types',
  },
  parent_department: {
    apiKey: 'department',
    responseKey: 'parent_departments',
    queryParamKey: 'parent_department_id',
    searchParam: 'department_search',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (d) => `${d.name || d.title}${d.department_code ? ` (${d.department_code})` : ''}`,
    label: 'Parent Department',
    placeholder: 'Select Parent Department (Optional)...',
  },
  is_management: {
    isStatic: true,
    queryParamKey: 'is_management',
    label: 'Management Role',
    placeholder: 'All Roles',
    filterPlaceholder: 'All Management Roles',
    options: [
      { value: 'true', label: 'Management Only' },
      { value: 'false', label: 'Non-Management Only' },
    ],
  },
  is_executive: {
    isStatic: true,
    queryParamKey: 'is_executive',
    label: 'Executive Tier',
    placeholder: 'All Tiers',
    filterPlaceholder: 'All Executive Tiers',
    options: [
      { value: 'true', label: 'Executive Only' },
      { value: 'false', label: 'Non-Executive Only' },
    ],
  },
  id_format: {
    isStatic: true,
    responseKey: 'id_format',
    queryParamKey: 'id_format',
    label: 'ID Format Template',
    placeholder: 'Select Format Template...',
    filterPlaceholder: 'All Format Templates',
    valueKey: (item) => (Array.isArray(item) ? String(item[0] ?? '') : String(item?.value ?? item?.id ?? '')),
    labelKey: (item) => (Array.isArray(item) ? String(item[1] ?? item[0] ?? '') : String(item?.label ?? item?.name ?? '')),
  },
  relationship_type: {
    isStatic: true,
    responseKey: 'relationship_types',
    queryParamKey: 'relationship_type',
    label: 'Relationship Type',
    placeholder: 'Select Relationship Type...',
    filterPlaceholder: 'All Relationship Types',
    valueKey: (item) => (Array.isArray(item) ? String(item[0] ?? '') : String(item?.value ?? item?.id ?? '')),
    labelKey: (item) => (Array.isArray(item) ? String(item[1] ?? item[0] ?? '') : String(item?.label ?? item?.name ?? '')),
  },

  salary_structure: {
    apiKey: 'salary_structure',
    responseKey: 'salary_structure',
    queryParamKey: 'final_salary_structure',
    searchParam: 'salary_structure_search',
    pageParam: 'salary_structures_page',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (s) => {
      const name = s.structure_name || s.name || 'Salary Structure';
      const base = s.base_salary ? ` (Base: ৳${Number(s.base_salary).toLocaleString()})` : '';
      const hourly = s.hourly_rate ? ` (Hourly: ৳${Number(s.hourly_rate).toLocaleString()})` : '';
      return `${name}${base}${hourly}`.trim();
    },
    label: 'Salary Structure',
    placeholder: 'Select Salary Structure...',
  },

  salary_structure_id: {
    apiKey: 'salary_structure',
    responseKey: 'salary_structure',
    queryParamKey: 'salary_structure_id',
    searchParam: 'salary_structure_search',
    pageParam: 'salary_structures_page',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (s) => {
      const name = s.structure_name || s.name || 'Salary Structure';
      const base = s.base_salary ? ` (Base: ৳${Number(s.base_salary).toLocaleString()})` : '';
      const hourly = s.hourly_rate ? ` (Hourly: ৳${Number(s.hourly_rate).toLocaleString()})` : '';
      return `${name}${base}${hourly}`.trim();
    },
    label: 'Salary Structure',
    placeholder: 'Select Salary Structure...',
    filterPlaceholder: 'All Salary Structures',
  },

  allowance_type: {
    apiKey: 'allowance_type',
    responseKey: 'allowance_type',
    queryParamKey: 'allowance_type_id',
    searchParam: 'allowance_type_search',
    pageParam: 'allowance_types_page',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (item) =>
      item?.allowance_code
        ? `${item.allowance_name} (${item.allowance_code})`
        : item?.allowance_name || item?.name || 'Benefit Type',
    label: 'Benefit Type',
    placeholder: 'Select Benefit Type...',
    filterPlaceholder: 'All Benefit Types',
  },

  deduction_type: {
    apiKey: 'deduction_type',
    responseKey: 'deduction_type',
    queryParamKey: 'deduction_type_id',
    searchParam: 'deduction_type_search',
    pageParam: 'deduction_types_page',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (item) =>
      item?.deduction_code
        ? `${item.deduction_name} (${item.deduction_code})`
        : item?.deduction_name || item?.name || 'Deduction Type',
    label: 'Deduction Type',
    placeholder: 'Select Deduction Type...',
    filterPlaceholder: 'All Deduction Types',
  },

  bonus_type: {
    apiKey: 'bonus_type',
    responseKey: 'bonus_type',
    queryParamKey: 'bonus_type_id',
    searchParam: 'bonus_type_search',
    pageParam: 'bonus_types_page',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (item) => `${item.bonus_name} (${item.bonus_code})`,
    label: 'Bonus Type',
    placeholder: 'Select Bonus Type...',
  },

  loan_type: {
    apiKey: 'loan_type',
    responseKey: 'loan_types',
    queryParamKey: 'loan_type_id',
    searchParam: 'loan_type_search',
    pageParam: 'loan_types_page',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (type) => {
      const name = type?.loan_name || type?.name || '';
      return type?.loan_code ? `${name} (${type.loan_code})` : name;
    },
    label: 'Loan Type',
    placeholder: 'Select Loan Type...',
  },

  loan: {
    apiKey: 'loan',
    responseKey: 'loans',
    queryParamKey: 'loan_id',
    searchParam: 'loan_search',
    pageParam: 'loans_page',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (loan) => {
      const name = [
        loan?.employee__employee_first_name,
        loan?.employee__employee_middle_name,
        loan?.employee__employee_last_name,
      ]
        .filter(Boolean)
        .join(' ') || loan?.employee_name || '';
      const empId = loan?.employee__employee_id || loan?.employee_id || '';
      const typeName = loan?.loan_type__loan_name || loan?.loan_type_name || '';
      const remaining =
        loan?.remaining_balance !== undefined && loan?.remaining_balance !== null
          ? ` (৳${Number(loan.remaining_balance).toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })} remaining)`
          : '';
      const head = empId ? `${name} (${empId})` : name;
      return typeName ? `${head} — ${typeName}${remaining}` : `${head}${remaining}`;
    },
    label: 'Loan',
    placeholder: 'Search a disbursed or active loan...',
  },

  repayment_type: {
    isStatic: true,
    responseKey: 'repayment_types',
    queryParamKey: 'repayment_type',
    label: 'Repayment Type',
    placeholder: 'Select Repayment Type...',
    filterPlaceholder: 'All Repayment Types',
    options: [
      { value: 'MONTHLY', label: 'Monthly Installments' },
      { value: 'QUARTERLY', label: 'Quarterly Installments' },
      { value: 'LUMP_SUM', label: 'Lump Sum' },
      { value: 'DEDUCTION', label: 'Salary Deduction' },
    ],
  },

  max_loan_calculation_type: {
    isStatic: true,
    responseKey: 'max_loan_calculation_types',
    queryParamKey: 'max_loan_calculation_type',
    label: 'Limit Type',
    placeholder: 'Select Limit Type...',
    filterPlaceholder: 'All Limit Types',
    options: [
      { value: 'FIXED', label: 'Fixed Amount' },
      { value: 'PERCENTAGE', label: 'Percentage of Salary' },
    ],
  },

  interest_method: {
    isStatic: true,
    responseKey: 'interest_methods',
    queryParamKey: 'interest_method',
    label: 'Interest Method',
    placeholder: 'Select Interest Method...',
    filterPlaceholder: 'All Interest Methods',
    options: [
      { value: 'FLAT', label: 'Flat Rate' },
      { value: 'REDUCING_BALANCE', label: 'Reducing Balance' },
    ],
  },

  allow_multiple: {
    isStatic: true,
    queryParamKey: 'allow_multiple',
    label: 'Multiple Loans',
    placeholder: 'All Policies',
    filterPlaceholder: 'All Multiple Loan Policies',
    options: [
      { value: 'true', label: 'Multiple Allowed' },
      { value: 'false', label: 'Single Only' },
    ],
  },

  pay_period: {
    apiKey: 'pay_period',
    responseKey: 'payperiods',
    queryParamKey: 'pay_period_id',
    searchParam: 'pay_period_search',
    pageParam: 'payperiods_page',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (p) => p?.period_name || (p?.month && p?.year ? `${p.month} ${p.year}` : p?.label || p?.name || 'Pay Period'),
    label: 'Pay Period',
    placeholder: 'Select Pay Period...',
  },

  salary_grade: {
    apiKey: 'salary_grade',
    responseKey: 'salary_grade',
    queryParamKey: 'salary_grade_id',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (item) =>
      item.grade_code ? `${item.grade_name} (${item.grade_code})` : item.grade_name,
    label: 'Salary Grade',
    placeholder: 'Select Salary Grade...',
  },

  overtime_type: {
    apiKey: 'overtime_type',
    responseKey: 'overtime_type',
    queryParamKey: 'overtime_type_id',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (ot) => ot?.overtime_name || ot?.name || 'Overtime Type',
    label: 'Overtime Type',
    placeholder: 'Select Overtime Type...',
    filterPlaceholder: 'All Overtime Types',
  },

  leave_policy: {
    apiKey: 'leave',
    responseKey: 'leave',
    queryParamKey: 'leave_policy_id',
    searchParam: 'leave_search',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (item) => item.leave_type || item.name || 'Leave Policy',
    label: 'Leave Policy',
    placeholder: 'Select Leave Policy...',
    filterPlaceholder: 'All Leave Policies',
  },

  salary_type: {
    isStatic: true,
    responseKey: 'salary_type',
    queryParamKey: 'salary_type',
    label: 'Salary Type',
    placeholder: 'All Salary Types',
    options: [
      { value: 'BASE_SALARY', label: 'Base Salary' },
      { value: 'HOURLY', label: 'Hourly Rate' },
    ],
  },

  is_active: {
    isStatic: true,
    queryParamKey: 'is_active',
    label: 'Status',
    placeholder: 'All Statuses',
    filterPlaceholder: 'All Statuses',
    options: [
      { value: 'true', label: 'Active' },
      { value: 'false', label: 'Inactive' },
    ],
  },

  // ─── Early Payout & Emergency Advance Lookups ────────────────────────────────
  payroll_run: {
    apiKey: 'payroll_run',
    responseKey: 'payroll_run',
    queryParamKey: 'payroll_run_id',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (item) =>
      `${item?.run_name || item?.name || 'Payroll Run'}${item?.pay_period__period_name ? ` (${item.pay_period__period_name})` : ''}`,
    label: 'Payroll Run',
    placeholder: 'Select Payroll Run...',
    filterPlaceholder: 'All Payroll Runs',
  },
  payroll_run_employee: {
    apiKey: 'employee',
    responseKey: 'employee',
    queryParamKey: 'employee_id',
    requiresCompany: true,
    requiredDependencies: ['payrollRunId'],
    optionalDependencies: {
      payrollRunId: 'payroll_run_id',
    },
    valueKey: 'employee__employee_id',
    labelKey: (item) => {
      const empId = item?.employee__employee_id || item?.employee_id || '';
      const name = [
        item?.employee__employee_first_name,
        item?.employee__employee_middle_name,
        item?.employee__employee_last_name,
      ]
        .filter(Boolean)
        .map((s) => String(s).trim())
        .join(' ');
      if (empId && name) return `${empId} - ${name}`;
      return name || empId || 'Employee';
    },
    label: 'Employee',
    placeholder: 'Select Employee...',
    filterPlaceholder: 'Select Payroll Run first...',
  },
  next_action: {
    isStatic: true,
    responseKey: 'next_action',
    queryParamKey: 'next_action',
    label: 'Next Step',
    placeholder: 'All Next Steps',
    filterPlaceholder: 'All Next Steps',
  },
  route: {
    isStatic: true,
    responseKey: 'route',
    queryParamKey: 'route',
    label: 'Resolved Through',
    placeholder: 'All Routes',
    filterPlaceholder: 'All Routes',
  },

  // ─── Standard Date Filters ───────────────────────────────────────────────────
  attendance_date: {
    type: 'date',
    label: 'Date',
    placeholder: 'Select Date',
    filterPlaceholder: 'Date',
    queryParamKey: 'date',
    max: () => todayDhaka(),
    requiresCompany: true,
  },
  start_date: {
    type: 'date',
    label: 'Start Date',
    placeholder: 'Select Start Date',
    filterPlaceholder: 'Start Date',
    queryParamKey: 'start_date',
    maxKey: 'end_date',
    requiresCompany: true,
  },
  end_date: {
    type: 'date',
    label: 'End Date',
    placeholder: 'Select End Date',
    filterPlaceholder: 'End Date',
    queryParamKey: 'end_date',
    minKey: 'start_date',
    requiresCompany: true,
  },
  date_from: {
    type: 'date',
    label: 'From Date',
    placeholder: 'Select From Date',
    filterPlaceholder: 'From Date',
    queryParamKey: 'date_from',
    maxKey: 'date_to',
    requiresCompany: true,
  },
  date_to: {
    type: 'date',
    label: 'To Date',
    placeholder: 'Select To Date',
    filterPlaceholder: 'To Date',
    queryParamKey: 'date_to',
    minKey: 'date_from',
    requiresCompany: true,
  },
  from_date: {
    type: 'date',
    label: 'From Date',
    placeholder: 'Select From Date',
    filterPlaceholder: 'From Date',
    queryParamKey: 'from_date',
    maxKey: 'to_date',
    requiresCompany: true,
  },
  to_date: {
    type: 'date',
    label: 'To Date',
    placeholder: 'Select To Date',
    filterPlaceholder: 'To Date',
    queryParamKey: 'to_date',
    minKey: 'from_date',
    requiresCompany: true,
  },
  bonus_date_from: {
    type: 'date',
    label: 'Bonus Date From',
    placeholder: 'Select Bonus Date From',
    filterPlaceholder: 'Bonus Date From',
    queryParamKey: 'bonus_date_from',
    maxKey: 'bonus_date_to',
    requiresCompany: true,
  },
  bonus_date_to: {
    type: 'date',
    label: 'Bonus Date To',
    placeholder: 'Select Bonus Date To',
    filterPlaceholder: 'Bonus Date To',
    queryParamKey: 'bonus_date_to',
    minKey: 'bonus_date_from',
    requiresCompany: true,
  },
  fiscal_start_year: {
    type: 'date',
    label: 'Fiscal Start Date',
    placeholder: 'Select Fiscal Start Date',
    filterPlaceholder: 'Fiscal Start Date',
    queryParamKey: 'fiscal_start_year',
    maxKey: 'fiscal_end_year',
    requiresCompany: true,
  },
  fiscal_end_year: {
    type: 'date',
    label: 'Fiscal End Date',
    placeholder: 'Select Fiscal End Date',
    filterPlaceholder: 'Fiscal End Date',
    queryParamKey: 'fiscal_end_year',
    minKey: 'fiscal_start_year',
    requiresCompany: true,
  },

  // ─── ERP System Manager & Signatory Lookups ──────────────────────────────────
  erp_signatory_content_type: {
    apiKey: 'content_type',
    responseKey: 'content_type',
    queryParamKey: 'task_content_type',
    searchParam: 'content_type_search',
    pageParam: 'content_type_page',
    requiresCompany: false,
    humanize: false,
    valueKey: (item) => {
      if (!item || typeof item !== 'object') return String(item ?? '');
      if (item.task_type_id !== null && item.task_type_id !== undefined && item.task_type_id !== '') {
        return `tt:${item.id}:${item.task_type_id}`;
      }
      return `ct:${item.id}`;
    },
    labelKey: (item) => item?.label || item?.model || String(item?.id ?? ''),
    label: 'Task Type',
    placeholder: 'Select Task Type...',
    filterPlaceholder: 'All Task Types',
  },

  // ─── ERP Requisition Management Lookups ──────────────────────────────────────
  erp_requisition_project: {
    apiKey: 'projects',
    responseKey: 'projects',
    queryParamKey: 'project',
    searchParam: 'projects_search',
    pageParam: 'projects_page',
    requiresCompany: true,
    humanize: false,
    valueKey: 'project_code',
    labelKey: (p) =>
      p?.project_name
        ? p.short_name
          ? `${p.project_name} (${p.short_name})`
          : p.project_name
        : p?.project_code || '',
    label: 'Project',
    placeholder: 'Select Project...',
    filterPlaceholder: 'All Projects',
  },
  erp_requisition_status: {
    isStatic: true,
    responseKey: 'requisition_status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_requisition_priority: {
    isStatic: true,
    responseKey: 'requisition_priority',
    queryParamKey: 'priority',
    label: 'Priority',
    placeholder: 'Select Priority...',
    filterPlaceholder: 'All Priorities',
  },
  erp_requisition_creator: {
    apiKey: 'employees',
    responseKey: 'employees',
    queryParamKey: 'created_by',
    searchParam: 'employees_search',
    pageParam: 'employees_page',
    requiresCompany: true,
    humanize: false,
    valueKey: 'employee_id',
    labelKey: (e) =>
      e?.employee_full_name
        ? `${e.employee_full_name} (${e.employee_id})`
        : e?.employee_id || '',
    label: 'Created By',
    placeholder: 'Select Creator...',
    filterPlaceholder: 'All Creators',
  },
  erp_raised_for_po: {
    options: [
      { value: 'true', label: 'PO Raised' },
      { value: 'false', label: 'Pending PO' },
    ],
    queryParamKey: 'raised_for_po',
    label: 'PO Status',
    placeholder: 'Select PO Status...',
    filterPlaceholder: 'All PO',
  },

  // ─── ERP Vendor Management Lookups (System B /dropdown/) ────────────────────
  erp_vendor_type: {
    protocol: 'lookup',
    queryParamKey: 'type_code',
    valueKey: 'code',
    labelKey: (item) => item?.name || item?.code || '',
    requiresCompany: true,
    label: 'Vendor Type',
    placeholder: 'Select Vendor Type...',
    filterPlaceholder: 'All Vendor Types',
  },
  erp_vendor_origin: {
    isStatic: true,
    queryParamKey: 'is_foreign',
    label: 'Origin',
    placeholder: 'Select Origin...',
    filterPlaceholder: 'All Origins',
    options: [
      { value: 'false', label: 'Local' },
      { value: 'true', label: 'Foreign' },
    ],
  },
  erp_vendor_local_shop: {
    isStatic: true,
    queryParamKey: 'is_local_shop',
    label: 'Vendor Kind',
    placeholder: 'Select Vendor Kind...',
    filterPlaceholder: 'All Vendors',
    options: [
      { value: 'true', label: 'Local shops' },
      { value: 'false', label: 'Full suppliers' },
    ],
  },

  // ─── ERP Asset Management Lookups (MetadataBuilder) ─────────────────────────
  erp_asset_category: {
    apiKey: 'categories',
    responseKey: 'categories',
    queryParamKey: 'category_id',
    searchParam: 'categories_search',
    pageParam: 'categories_page',
    valueKey: 'id',
    labelKey: (c) => (c?.code_prefix ? `${c.name} (${c.code_prefix})` : c?.name || ''),
    requiresCompany: true,
    label: 'Category',
    placeholder: 'Select Category...',
    filterPlaceholder: 'All Categories',
  },
  erp_asset_sig_category: {
    apiKey: 'categories',
    responseKey: 'categories',
    queryParamKey: 'category_id',
    searchParam: 'categories_search',
    pageParam: 'categories_page',
    valueKey: 'pk',
    labelKey: 'name',
    requiresCompany: true,
    label: 'Category',
    placeholder: 'Select Category...',
    filterPlaceholder: 'Select Category...',
  },
  erp_asset_sig_sub_category: {
    apiKey: 'sub_categories',
    responseKey: 'sub_categories',
    queryParamKey: 'sub_category_id',
    searchParam: 'sub_categories_search',
    pageParam: 'sub_categories_page',
    valueKey: 'pk',
    labelKey: 'name',
    requiresCompany: true,
    requiredDependencies: ['category_id'],
    optionalDependencies: { erp_asset_sig_category: 'category_id', category_id: 'category_id' },
    label: 'Sub-Category',
    placeholder: 'Select Sub-Category...',
    filterPlaceholder: 'Select Sub-Category...',
  },
  erp_asset_list_category: {
    apiKey: 'asset_categories',
    responseKey: 'asset_categories',
    queryParamKey: 'category_id',
    searchParam: 'asset_categories_search',
    pageParam: 'asset_categories_page',
    valueKey: 'id',
    labelKey: (c) => (c?.code_prefix ? `${c.name} (${c.code_prefix})` : c?.name || ''),
    requiresCompany: true,
    label: 'Category',
    placeholder: 'Select Category...',
    filterPlaceholder: 'All Categories',
  },
  erp_asset_list_sub_category: {
    apiKey: 'asset_sub_categories',
    responseKey: 'asset_sub_categories',
    queryParamKey: 'sub_category_id',
    searchParam: 'asset_sub_categories_search',
    pageParam: 'asset_sub_categories_page',
    valueKey: 'id',
    labelKey: (s) => (s?.code_prefix ? `${s.name} (${s.code_prefix})` : s?.name || ''),
    requiresCompany: true,
    requiredDependencies: ['category_id'],
    optionalDependencies: { erp_asset_list_category: 'category_id', category_id: 'category_id' },
    label: 'Sub-Category',
    placeholder: 'Select Sub-Category...',
    filterPlaceholder: 'All Sub-Categories',
  },
  erp_asset_status: {
    isStatic: true,
    responseKey: 'asset_status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_asset_location: {
    apiKey: 'locations',
    responseKey: 'locations',
    queryParamKey: 'current_location_id',
    searchParam: 'locations_search',
    pageParam: 'locations_page',
    valueKey: 'id',
    labelKey: (l) => l?.location_name || l?.name || '',
    requiresCompany: true,
    label: 'Location',
    placeholder: 'Select Location...',
    filterPlaceholder: 'All Locations',
  },
  erp_asset_project: {
    apiKey: 'projects',
    responseKey: 'projects',
    queryParamKey: 'project_code',
    searchParam: 'project_search',
    pageParam: 'projects_page',
    valueKey: (p) => p?.code || p?.project_code || p?.id || '',
    labelKey: (p) => {
      const code = p?.code || p?.project_code;
      const name = p?.name || p?.project_name;
      return code && name ? `${name} (${code})` : name || code || '';
    },
    requiresCompany: true,
    label: 'Project',
    placeholder: 'Select Project...',
    filterPlaceholder: 'All Projects',
  },
  erp_asset_custodian: {
    apiKey: 'employees',
    responseKey: 'employees',
    queryParamKey: 'custodian_employee_id',
    searchParam: 'employee_search',
    pageParam: 'employees_page',
    valueKey: (e) => e?.employee_id || e?.id || '',
    labelKey: (e) =>
      e?.employee_full_name
        ? e?.employee_id
          ? `${e.employee_full_name} (${e.employee_id})`
          : e.employee_full_name
        : e?.name || '',
    requiresCompany: true,
    label: 'Custodian',
    placeholder: 'Select Custodian...',
    filterPlaceholder: 'All Custodians',
  },
  erp_asset_land_area_unit: {
    isStatic: true,
    responseKey: 'land_area_units',
    queryParamKey: 'land_area_unit',
    label: 'Land Area Unit',
    placeholder: 'Select Land Area Unit...',
    filterPlaceholder: 'All Land Area Units',
  },
  erp_asset_item: {
    apiKey: 'assets',
    responseKey: 'assets',
    queryParamKey: 'asset_id',
    searchParam: 'assets_search',
    pageParam: 'assets_page',
    valueKey: (a) => a?.id || a?.asset_pk || '',
    labelKey: (a) => {
      const code = a?.asset_code;
      const name = a?.name || a?.asset_name;
      return code && name ? `${code} - ${name}` : name || code || '';
    },
    requiresCompany: true,
    label: 'Asset',
    placeholder: 'Select Asset...',
    filterPlaceholder: 'All Assets',
  },
  erp_asset_assignment_location: {
    apiKey: 'locations',
    responseKey: 'locations',
    queryParamKey: 'location_id',
    searchParam: 'locations_search',
    pageParam: 'locations_page',
    valueKey: 'id',
    labelKey: (l) => l?.location_name || l?.name || '',
    requiresCompany: true,
    label: 'Location',
    placeholder: 'Select Location...',
    filterPlaceholder: 'All Locations',
  },
  erp_asset_assignment_operator: {
    apiKey: 'employees',
    responseKey: 'employees',
    queryParamKey: 'operator_employee_id',
    searchParam: 'employee_search',
    pageParam: 'employees_page',
    valueKey: (e) => e?.employee_id || e?.id || '',
    labelKey: (e) =>
      e?.employee_full_name
        ? e?.employee_id
          ? `${e.employee_full_name} (${e.employee_id})`
          : e.employee_full_name
        : e?.name || '',
    requiresCompany: true,
    label: 'Operator / Employee',
    placeholder: 'Select Operator...',
    filterPlaceholder: 'All Operators',
  },
  erp_asset_assignment_status: {
    isStatic: true,
    responseKey: 'status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_asset_meter_type: {
    isStatic: true,
    responseKey: 'meter_type',
    queryParamKey: 'meter_type',
    label: 'Meter Type',
    placeholder: 'Select Meter Type...',
    filterPlaceholder: 'All Meter Types',
  },
  erp_asset_fuel_type: {
    isStatic: true,
    responseKey: 'fuel_type',
    queryParamKey: 'fuel_type',
    label: 'Fuel Type',
    placeholder: 'Select Fuel Type...',
    filterPlaceholder: 'All Fuel Types',
  },
  erp_asset_fuel_unit: {
    isStatic: true,
    responseKey: 'fuel_unit',
    queryParamKey: 'fuel_unit',
    label: 'Fuel Unit',
    placeholder: 'Select Fuel Unit...',
    filterPlaceholder: 'All Units',
  },
  erp_asset_supplier: {
    apiKey: 'suppliers',
    responseKey: 'suppliers',
    queryParamKey: 'supplier_id',
    searchParam: 'suppliers_search',
    pageParam: 'suppliers_page',
    valueKey: 'id',
    labelKey: (s) => s?.supplier_name || s?.vendor_name || s?.name || '',
    requiresCompany: true,
    label: 'Supplier',
    placeholder: 'Select Supplier...',
    filterPlaceholder: 'All Suppliers',
  },
  erp_asset_work_project: {
    apiKey: 'projects',
    responseKey: 'projects',
    queryParamKey: 'project_id',
    searchParam: 'project_search',
    pageParam: 'projects_page',
    valueKey: (p) => p?.project_code || p?.code || p?.id || '',
    labelKey: (p) => {
      const code = p?.project_code || p?.code;
      const name = p?.project_name || p?.name;
      return code && name ? `${name} (${code})` : name || code || '';
    },
    requiresCompany: true,
    label: 'Project',
    placeholder: 'Select Project...',
    filterPlaceholder: 'All Projects',
  },
  erp_asset_work_operator: {
    apiKey: 'operators',
    responseKey: 'operators',
    queryParamKey: 'operator_id',
    searchParam: 'employee_search',
    pageParam: 'operators_page',
    valueKey: (e) => e?.employee_id || e?.id || '',
    labelKey: (e) =>
      e?.employee_full_name
        ? e?.employee_id
          ? `${e.employee_full_name} (${e.employee_id})`
          : e.employee_full_name
        : e?.operator_name || e?.name || '',
    requiresCompany: true,
    label: 'Operator',
    placeholder: 'Select Operator...',
    filterPlaceholder: 'All Operators',
  },
  erp_asset_cost_center: {
    apiKey: 'cost_centers',
    responseKey: 'cost_centers',
    queryParamKey: 'cost_center',
    searchParam: 'cost_center_search',
    pageParam: 'cost_centers_page',
    valueKey: 'id',
    labelKey: (c) => c?.cost_center_name || c?.name || '',
    requiresCompany: true,
    label: 'Cost Center',
    placeholder: 'Select Cost Center...',
    filterPlaceholder: 'All Cost Centers',
  },
  erp_asset_maintenance_status: {
    isStatic: true,
    responseKey: 'asset_maintainance_plan_status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_asset_maintenance_active: {
    isStatic: true,
    queryParamKey: 'active',
    label: 'Plan State',
    placeholder: 'All States',
    filterPlaceholder: 'All States',
    options: [
      { value: 'true', label: 'Active' },
      { value: 'false', label: 'Inactive' },
    ],
  },
  purchase_start_date: {
    type: 'date',
    queryParamKey: 'purchase_start_date',
    label: 'Purchase From',
    maxKey: 'purchase_end_date',
    requiresCompany: true,
  },
  purchase_end_date: {
    type: 'date',
    queryParamKey: 'purchase_end_date',
    label: 'Purchase To',
    minKey: 'purchase_start_date',
    requiresCompany: true,
  },
  assigned_from: {
    type: 'date',
    queryParamKey: 'assigned_from',
    label: 'Assigned From',
    maxKey: 'assigned_to',
    requiresCompany: true,
  },
  assigned_to: {
    type: 'date',
    queryParamKey: 'assigned_to',
    label: 'Assigned To',
    minKey: 'assigned_from',
    requiresCompany: true,
  },
  erp_asset_request_status: {
    isStatic: true,
    responseKey: 'status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_asset_request_type: {
    isStatic: true,
    queryParamKey: 'request_type',
    label: 'Request Type',
    placeholder: 'Select Request Type...',
    filterPlaceholder: 'All Request Types',
    options: [
      { value: 'PERSONAL', label: 'Personal' },
      { value: 'PROJECT', label: 'Project' },
    ],
  },
  erp_asset_duration_type: {
    isStatic: true,
    queryParamKey: 'duration_type',
    label: 'Duration Type',
    placeholder: 'Select Duration Type...',
    filterPlaceholder: 'All Durations',
    options: [
      { value: 'PERMANENT', label: 'Permanent' },
      { value: 'TEMPORARY', label: 'Temporary' },
    ],
  },
  erp_asset_request_sub_category: {
    apiKey: 'sub_categories',
    responseKey: 'sub_categories',
    queryParamKey: 'sub_category_id',
    searchParam: 'sub_categories_search',
    pageParam: 'sub_categories_page',
    valueKey: 'id',
    labelKey: (s) =>
      s?.sub_category_name || (s?.code_prefix ? `${s.name} (${s.code_prefix})` : s?.name || ''),
    requiresCompany: true,
    requiredDependencies: ['category_id'],
    optionalDependencies: {
      erp_asset_category: 'category_id',
      category_id: 'category_id',
    },
    label: 'Sub Category',
    placeholder: 'Select Sub Category...',
    filterPlaceholder: 'All Sub Categories',
  },
  erp_asset_return_status: {
    isStatic: true,
    responseKey: 'status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_asset_return_sub_category: {
    apiKey: 'sub_categories',
    responseKey: 'sub_categories',
    queryParamKey: 'sub_category_id',
    searchParam: 'sub_categories_search',
    pageParam: 'sub_categories_page',
    valueKey: 'id',
    labelKey: (s) =>
      s?.code_prefix ? `${s.name} (${s.code_prefix})` : s?.name || s?.sub_category_name || '',
    requiresCompany: true,
    requiredDependencies: ['category_id'],
    optionalDependencies: {
      erp_asset_category: 'category_id',
      category_id: 'category_id',
    },
    label: 'Sub Category',
    placeholder: 'Select Sub Category...',
    filterPlaceholder: 'All Sub Categories',
  },
  erp_asset_return_assignment: {
    apiKey: 'assignments',
    responseKey: 'assignments',
    queryParamKey: 'assignment_id',
    searchParam: 'assignments_search',
    pageParam: 'assignments_page',
    valueKey: (a) => a?.pk ?? a?.id ?? '',
    labelKey: (a) =>
      a?.asset_code
        ? `${a.asset_code} — ${a.asset_name || a.name || ''}`
        : a?.asset_name || a?.name || (a?.pk ? `Assignment #${a.pk}` : ''),
    requiresCompany: true,
    requiredDependencies: ['category_id', 'sub_category_id'],
    optionalDependencies: {
      erp_asset_category: 'category_id',
      erp_asset_return_sub_category: 'sub_category_id',
      category_id: 'category_id',
      sub_category_id: 'sub_category_id',
    },
    label: 'Asset Assignment',
    placeholder: 'Select Asset Assignment...',
    filterPlaceholder: 'All Assignments',
  },

  // ─── Project Management (ERP MetadataBuilder) ─────────────────────────────
  erp_pm_project: {
    apiKey: 'project',
    responseKey: 'projects',
    queryParamKey: 'project_code',
    searchParam: 'project_search',
    pageParam: 'projects_page',
    valueKey: 'project_code',
    labelKey: (p) =>
      p?.project_name ? `${p.project_name} (${p.project_code})` : p?.project_code || '',
    requiresCompany: true,
    label: 'Project',
    placeholder: 'Select Project...',
    filterPlaceholder: 'All Projects',
  },
  erp_pm_signatory_project: {
    apiKey: 'project',
    responseKey: 'projects',
    queryParamKey: 'project_pk',
    searchParam: 'project_search',
    pageParam: 'projects_page',
    valueKey: 'project_code',
    labelKey: (p) =>
      p?.project_name ? `${p.project_name} (${p.project_code})` : p?.project_code || '',
    requiresCompany: true,
    label: 'Project',
    placeholder: 'Select Project...',
    filterPlaceholder: 'Select Project',
  },
  erp_pm_project_type: {
    apiKey: 'project_types',
    responseKey: 'project_types',
    queryParamKey: 'project_type',
    searchParam: 'project_types_search',
    pageParam: 'project_types_page',
    valueKey: 'id',
    labelKey: 'type_name',
    requiresCompany: true,
    label: 'Project Type',
    placeholder: 'Select Project Type...',
    filterPlaceholder: 'All Project Types',
  },
  erp_pm_location: {
    apiKey: 'location',
    responseKey: 'location',
    queryParamKey: 'location',
    searchParam: 'location_search',
    pageParam: 'location_page',
    valueKey: 'id',
    labelKey: 'location_name',
    requiresCompany: true,
    label: 'Location',
    placeholder: 'Select Location...',
    filterPlaceholder: 'All Locations',
  },
  erp_pm_manager: {
    apiKey: 'employee',
    responseKey: 'employees',
    queryParamKey: 'manager',
    searchParam: 'employee_search',
    pageParam: 'employees_page',
    valueKey: 'employee_id',
    labelKey: (e) =>
      e?.employee_full_name ? `${e.employee_full_name} (${e.employee_id})` : e?.employee_id || '',
    requiresCompany: true,
    requiredDependencies: ['location_id'],
    optionalDependencies: {
      erp_pm_location: 'location_id',
      location: 'location_id',
      location_id: 'location_id',
    },
    label: 'Manager',
    placeholder: 'Select Manager...',
    filterPlaceholder: 'All Managers',
  },
  erp_pm_signatory_employee: {
    apiKey: 'employee',
    responseKey: 'employees',
    queryParamKey: 'employee_id',
    searchParam: 'employee_search',
    pageParam: 'employees_page',
    valueKey: 'employee_id',
    labelKey: (e) =>
      e?.employee_full_name ? `${e.employee_full_name} (${e.employee_id})` : e?.employee_id || '',
    requiresCompany: true,
    label: 'Signatories',
    placeholder: 'Select Signatories...',
    filterPlaceholder: 'All Signatories',
  },
  erp_pm_work_type: {
    apiKey: 'work_type',
    responseKey: 'work_type',
    queryParamKey: 'work_type_id',
    searchParam: 'work_type_search',
    pageParam: 'work_type_page',
    valueKey: 'id',
    labelKey: 'work_type',
    requiresCompany: true,
    optionalDependencies: {
      erp_pm_project: 'project_code',
      project_code: 'project_code',
    },
    label: 'Work Type',
    placeholder: 'Select Work Type...',
    filterPlaceholder: 'All Work Types',
  },
  erp_pm_work_breakdown: {
    apiKey: 'work_breakdown',
    responseKey: 'work_breakdown',
    queryParamKey: 'parent_id',
    searchParam: 'work_breakdown_search',
    pageParam: 'work_breakdown_page',
    valueKey: 'id',
    labelKey: (w) => (w?.code ? `${w.name} (${w.code})` : w?.name || ''),
    requiresCompany: true,
    requiredDependencies: ['project_code'],
    optionalDependencies: {
      erp_pm_project: 'project_code',
      project_code: 'project_code',
      erp_pm_work_type: 'work_type_id',
      work_type_id: 'work_type_id',
    },
    label: 'Parent Work Breakdown',
    placeholder: 'Select Parent Breakdown...',
    filterPlaceholder: 'All Parent Breakdowns',
  },
  erp_pm_project_work: {
    apiKey: 'project_work',
    responseKey: 'project_works',
    queryParamKey: 'parent_work',
    searchParam: 'project_work_search',
    pageParam: 'project_works_page',
    valueKey: 'project_work_id',
    labelKey: (w) =>
      w?.project_work_name ? `${w.project_work_name} (${w.project_work_id})` : w?.project_work_id || '',
    requiresCompany: true,
    requiredDependencies: ['project_code'],
    optionalDependencies: {
      erp_pm_project: 'project_code',
      project_code: 'project_code',
    },
    label: 'Parent Work',
    placeholder: 'Select Parent Work...',
    filterPlaceholder: 'All Parent Works',
  },
  erp_pm_project_work_status: {
    isStatic: true,
    responseKey: 'project_work_status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },

  // ─── Project Management — BOQ & Budgeting Dropdowns (ERP) ───────────────────
  erp_pm_projects_paged: {
    apiKey: 'projects',
    responseKey: 'projects',
    queryParamKey: 'project_code',
    searchParam: 'projects_search',
    pageParam: 'projects_page',
    valueKey: 'project_code',
    labelKey: (p) =>
      p?.project_name ? `${p.project_name} (${p.project_code})` : p?.project_code || '',
    requiresCompany: true,
    label: 'Project',
    placeholder: 'Select Project...',
    filterPlaceholder: 'All Projects',
  },
  erp_boq_header_status: {
    isStatic: true,
    responseKey: 'boq_header_statuses',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_boq_project_work: {
    apiKey: 'project_works',
    responseKey: 'project_works',
    queryParamKey: 'project_work_id',
    searchParam: 'project_works_search',
    pageParam: 'project_works_page',
    valueKey: 'project_work_id',
    labelKey: (w) =>
      w?.project_work_name ? `${w.project_work_name} (${w.project_work_id})` : w?.project_work_id || '',
    requiresCompany: true,
    requiredDependencies: ['project_code'],
    optionalDependencies: {
      erp_pm_projects_paged: 'project_code',
      project_code: 'project_code',
    },
    label: 'Project Work',
    placeholder: 'Select Project Work...',
    filterPlaceholder: 'All Project Works',
  },
  erp_boq_item_header: {
    apiKey: 'boq_header',
    responseKey: 'boq_header',
    queryParamKey: 'boq_header_code',
    searchParam: 'boq_header_search',
    pageParam: 'boq_header_page',
    valueKey: 'code',
    labelKey: (bh) => (bh?.title ? `${bh.code} — ${bh.title}` : bh?.code || ''),
    requiresCompany: true,
    requiredDependencies: ['project_code'],
    optionalDependencies: {
      erp_pm_project: 'project_code',
      project_code: 'project_code',
    },
    label: 'BOQ Header',
    placeholder: 'Select BOQ Header...',
    filterPlaceholder: 'All BOQ Headers',
  },
  erp_boq_item_header_pk: {
    apiKey: 'boq_header',
    responseKey: 'boq_header',
    queryParamKey: 'boq_header',
    searchParam: 'boq_header_search',
    pageParam: 'boq_header_page',
    valueKey: 'pk',
    labelKey: (bh) => (bh?.title ? `${bh.code} — ${bh.title}` : bh?.code || ''),
    requiresCompany: true,
    requiredDependencies: ['project_code'],
    optionalDependencies: {
      erp_pm_project: 'project_code',
      project_code: 'project_code',
    },
    label: 'BOQ Header',
    placeholder: 'Select BOQ Header...',
    filterPlaceholder: 'All BOQ Headers',
  },
  erp_boq_work_breakdown: {
    apiKey: 'work_breakdown',
    responseKey: 'work_breakdown',
    queryParamKey: 'work_breakdown_id',
    searchParam: 'work_breakdown_search',
    pageParam: 'work_breakdown_page',
    valueKey: 'id',
    labelKey: (w) => (w?.code ? `${w.name} (${w.code})` : w?.name || ''),
    requiresCompany: true,
    requiredDependencies: ['project_code'],
    optionalDependencies: {
      erp_pm_project: 'project_code',
      project_code: 'project_code',
      erp_pm_work_type: 'work_type_id',
      work_type_id: 'work_type_id',
    },
    label: 'Work Breakdown',
    placeholder: 'Select Work Breakdown...',
    filterPlaceholder: 'All Work Breakdowns',
  },
  erp_boq_uom: {
    apiKey: 'uom',
    responseKey: 'uom',
    queryParamKey: 'unit',
    searchParam: 'uom_search',
    pageParam: 'uom_page',
    valueKey: 'id',
    labelKey: (u) => (u?.symbol ? `${u.name} (${u.symbol})` : u?.name || ''),
    requiresCompany: true,
    label: 'Unit of Measure',
    placeholder: 'Select Unit...',
    filterPlaceholder: 'All Units',
  },
  erp_budget_status: {
    isStatic: true,
    responseKey: 'status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_budget_boq_header: {
    apiKey: 'boq_headers',
    responseKey: 'boq_headers',
    queryParamKey: 'boq_header_pk',
    searchParam: 'boq_headers_search',
    pageParam: 'boq_headers_page',
    valueKey: 'id',
    labelKey: (h) => (h?.title ? `${h.code} — ${h.title}` : h?.code || ''),
    requiresCompany: true,
    requiredDependencies: ['project_code'],
    optionalDependencies: {
      erp_pm_projects_paged: 'project_code',
      project_code: 'project_code',
    },
    label: 'BOQ Header',
    placeholder: 'Select BOQ Header...',
    filterPlaceholder: 'All BOQ Headers',
  },
  erp_budget_boq_header_item: {
    apiKey: 'boq_header_items',
    responseKey: 'boq_header_items',
    queryParamKey: 'boq_header_line',
    searchParam: 'boq_header_items_search',
    pageParam: 'boq_header_items_page',
    valueKey: 'id',
    labelKey: (i) => (i?.item_name ? `${i.code} — ${i.item_name}` : i?.code || ''),
    requiresCompany: true,
    requiredDependencies: ['boq_header_pk'],
    optionalDependencies: {
      erp_budget_boq_header: 'boq_header_pk',
      boq_header_pk: 'boq_header_pk',
    },
    label: 'BOQ Item',
    placeholder: 'Select BOQ Item...',
    filterPlaceholder: 'All BOQ Items',
  },
  erp_budget_line_boq_header: {
    apiKey: 'boq_headers',
    responseKey: 'boq_headers',
    queryParamKey: 'boq_header_pk',
    searchParam: 'boq_headers_search',
    pageParam: 'boq_headers_page',
    valueKey: 'boq_header_pk',
    labelKey: (h) =>
      h?.title ? `${h.boq_header_code} — ${h.title}` : h?.boq_header_code || '',
    requiresCompany: true,
    requiredDependencies: ['project_code'],
    optionalDependencies: {
      erp_pm_projects_paged: 'project_code',
      project_code: 'project_code',
    },
    label: 'BOQ Header',
    placeholder: 'Select BOQ Header...',
    filterPlaceholder: 'All BOQ Headers',
  },
  erp_budget_line_boq_item: {
    apiKey: 'boq_header_line_items',
    responseKey: 'boq_header_line_items',
    queryParamKey: 'boq_header_line_item_pk',
    searchParam: 'boq_header_line_items_search',
    pageParam: 'boq_header_line_items_page',
    valueKey: 'boq_header_line_item_pk',
    labelKey: 'boq_header_line_item_code',
    requiresCompany: true,
    requiredDependencies: ['boq_header_pk'],
    optionalDependencies: {
      erp_pm_projects_paged: 'project_code',
      project_code: 'project_code',
      erp_budget_line_boq_header: 'boq_header_pk',
      boq_header_pk: 'boq_header_pk',
    },
    label: 'BOQ Item',
    placeholder: 'Select BOQ Item...',
    filterPlaceholder: 'All BOQ Items',
  },
  erp_budget_line_header: {
    apiKey: 'boq_budgeting_headers',
    responseKey: 'boq_budgeting_headers',
    queryParamKey: 'boq_budgeting_header_id',
    searchParam: 'boq_budgeting_headers_search',
    pageParam: 'boq_budgeting_headers_page',
    valueKey: 'boq_budgeting_header_pk',
    labelKey: 'title',
    requiresCompany: true,
    requiredDependencies: ['boq_header_line_item_pk'],
    optionalDependencies: {
      erp_pm_projects_paged: 'project_code',
      project_code: 'project_code',
      erp_budget_line_boq_header: 'boq_header_pk',
      boq_header_pk: 'boq_header_pk',
      erp_budget_line_boq_item: 'boq_header_line_item_pk',
      boq_header_line_item_pk: 'boq_header_line_item_pk',
    },
    label: 'Budget Header',
    placeholder: 'Select Budget Header...',
    filterPlaceholder: 'All Budget Headers',
  },
  erp_budget_line_version: {
    apiKey: 'boq_budgeting_versions',
    responseKey: 'boq_budgeting_versions',
    queryParamKey: 'version_id',
    searchParam: 'boq_budgeting_versions_search',
    pageParam: 'boq_budgeting_versions_page',
    valueKey: 'boq_budget_version_pk',
    labelKey: (v) => (v?.version_no != null ? `Version ${v.version_no}` : ''),
    requiresCompany: true,
    requiredDependencies: ['boq_budgeting_header_id'],
    optionalDependencies: {
      erp_pm_projects_paged: 'project_code',
      project_code: 'project_code',
      erp_budget_line_boq_header: 'boq_header_pk',
      boq_header_pk: 'boq_header_pk',
      erp_budget_line_boq_item: 'boq_header_line_item_pk',
      boq_header_line_item_pk: 'boq_header_line_item_pk',
      boq_budgeting_header_id: 'boq_budgeting_header_pk',
      erp_budget_line_header: 'boq_budgeting_header_pk',
    },
    label: 'Version',
    placeholder: 'Select Version...',
    filterPlaceholder: 'All Versions',
  },
  erp_budget_item_type: {
    isStatic: true,
    responseKey: 'boq_item_types',
    queryParamKey: 'boq_item_type',
    label: 'Item Type',
    placeholder: 'Select Item Type...',
    filterPlaceholder: 'All Item Types',
  },
  erp_budget_item_category: {
    apiKey: 'item_category',
    responseKey: 'item_category',
    queryParamKey: 'item_category_pk',
    searchParam: 'item_category_search',
    pageParam: 'item_category_page',
    valueKey: 'id',
    labelKey: (c) => (c?.code ? `${c.name} (${c.code})` : c?.name || ''),
    requiresCompany: true,
    label: 'Category',
    placeholder: 'Select Category...',
    filterPlaceholder: 'All Categories',
  },
  erp_budget_item_sub_category: {
    apiKey: 'item_sub_category',
    responseKey: 'item_sub_category',
    queryParamKey: 'item_subcategory_pk',
    searchParam: 'item_sub_category_search',
    pageParam: 'item_sub_category_page',
    valueKey: 'id',
    labelKey: 'name',
    requiresCompany: true,
    requiredDependencies: ['item_category_pk'],
    optionalDependencies: {
      erp_budget_item_category: 'item_category_pk',
      item_category_pk: 'item_category_pk',
    },
    label: 'Sub-Category',
    placeholder: 'Select Sub-Category...',
    filterPlaceholder: 'All Sub-Categories',
  },
  erp_budget_inventory_item: {
    apiKey: 'items',
    responseKey: 'items',
    queryParamKey: 'boq_item',
    searchParam: 'items_search',
    pageParam: 'items_page',
    valueKey: 'id',
    labelKey: (i) => (i?.sku ? `${i.name} (${i.sku})` : i?.name || ''),
    requiresCompany: true,
    requiredDependencies: ['item_subcategory_pk'],
    optionalDependencies: {
      erp_budget_item_sub_category: 'item_subcategory_pk',
      item_subcategory_pk: 'item_subcategory_pk',
    },
    label: 'Item',
    placeholder: 'Select Item...',
    filterPlaceholder: 'All Items',
  },
  erp_budget_unit: {
    apiKey: 'units',
    responseKey: 'units',
    queryParamKey: 'unit',
    searchParam: 'units_search',
    pageParam: 'units_page',
    valueKey: 'id',
    labelKey: (u) => (u?.symbol ? `${u.name} (${u.symbol})` : u?.name || ''),
    requiresCompany: true,
    label: 'Unit',
    placeholder: 'Select Unit...',
    filterPlaceholder: 'All Units',
  },

  // ─── Inventory Management — Masters & Warehouses (ERP MetadataBuilder) ──────
  erp_inv_uom: {
    apiKey: 'uom',
    responseKey: 'uom',
    queryParamKey: 'uom_id',
    searchParam: 'uom_search',
    pageParam: 'uom_page',
    valueKey: 'id',
    labelKey: (u) => (u?.symbol ? `${u.name} (${u.symbol})` : u?.name || ''),
    requiresCompany: true,
    label: 'Unit of Measure',
    placeholder: 'Select UOM...',
    filterPlaceholder: 'All UOMs',
  },
  erp_inv_from_uom: {
    apiKey: 'uom',
    responseKey: 'uom',
    queryParamKey: 'from_uom',
    searchParam: 'uom_search',
    pageParam: 'uom_page',
    valueKey: 'id',
    labelKey: (u) => (u?.symbol ? `${u.name} (${u.symbol})` : u?.name || ''),
    requiresCompany: true,
    label: 'From UOM',
    placeholder: 'Select From UOM...',
    filterPlaceholder: 'All From UOMs',
  },
  erp_inv_to_uom: {
    apiKey: 'uom',
    responseKey: 'uom',
    queryParamKey: 'to_uom',
    searchParam: 'uom_search',
    pageParam: 'uom_page',
    valueKey: 'id',
    labelKey: (u) => (u?.symbol ? `${u.name} (${u.symbol})` : u?.name || ''),
    requiresCompany: true,
    label: 'To UOM',
    placeholder: 'Select To UOM...',
    filterPlaceholder: 'All To UOMs',
  },
  erp_inv_conversion_type: {
    isStatic: true,
    responseKey: 'conversion_type',
    queryParamKey: 'conversion_type',
    label: 'Conversion Type',
    placeholder: 'Select Conversion Type...',
    filterPlaceholder: 'All Conversion Types',
  },
  erp_inv_valuation_method: {
    isStatic: true,
    responseKey: 'valuation_method',
    queryParamKey: 'valuation_method',
    label: 'Valuation Method',
    placeholder: 'Select Valuation Method...',
    filterPlaceholder: 'All Valuation Methods',
  },
  erp_inv_account: {
    apiKey: 'accounts',
    responseKey: 'accounts',
    queryParamKey: 'account_id',
    searchParam: 'account_search',
    pageParam: 'accounts_page',
    valueKey: 'id',
    labelKey: (a) => (a?.code ? `${a.name} (${a.code})` : a?.name || ''),
    requiresCompany: true,
    label: 'Account',
    placeholder: 'Select Account...',
    filterPlaceholder: 'All Accounts',
  },
  erp_inv_reason_account: {
    apiKey: 'accounts',
    responseKey: 'accounts',
    queryParamKey: 'account',
    searchParam: 'accounts_search',
    pageParam: 'accounts_page',
    valueKey: 'id',
    labelKey: (a) => (a?.code ? `${a.code} — ${a.name}` : a?.name || ''),
    requiresCompany: true,
    label: 'GL Account',
    placeholder: 'Select GL Account...',
    filterPlaceholder: 'All GL Accounts',
  },
  erp_inv_parent_category: {
    apiKey: 'item_categories',
    responseKey: 'item_categories',
    queryParamKey: 'parent_id',
    searchParam: 'item_categories_search',
    pageParam: 'item_categories_page',
    valueKey: 'id',
    labelKey: (c) => (c?.code ? `${c.name} (${c.code})` : c?.name || ''),
    requiresCompany: true,
    label: 'Parent Category',
    placeholder: 'Select Parent Category...',
    filterPlaceholder: 'All Parents',
  },
  erp_inv_subcat_category: {
    apiKey: 'item_categories',
    responseKey: 'item_categories',
    queryParamKey: 'category_id',
    searchParam: 'item_categories_search',
    pageParam: 'item_categories_page',
    valueKey: 'id',
    labelKey: (c) => (c?.code ? `${c.name} (${c.code})` : c?.name || ''),
    requiresCompany: true,
    label: 'Category',
    placeholder: 'Select Category...',
    filterPlaceholder: 'All Categories',
  },
  erp_inv_item_category: {
    apiKey: 'categories',
    responseKey: 'categories',
    queryParamKey: 'category_id',
    searchParam: 'categories_search',
    pageParam: 'categories_page',
    valueKey: 'id',
    labelKey: (c) => (c?.code ? `${c.name} (${c.code})` : c?.name || ''),
    requiresCompany: true,
    label: 'Category',
    placeholder: 'Select Category...',
    filterPlaceholder: 'All Categories',
  },
  erp_inv_item_sub_category: {
    apiKey: 'sub_categories',
    responseKey: 'sub_categories',
    queryParamKey: 'sub_category_id',
    searchParam: 'sub_categories_search',
    pageParam: 'sub_categories_page',
    valueKey: 'id',
    labelKey: (s) => (s?.code ? `${s.name} (${s.code})` : s?.name || ''),
    requiresCompany: true,
    requiredDependencies: ['category_id'],
    optionalDependencies: {
      erp_inv_item_category: 'category_id',
      category_id: 'category_id',
    },
    label: 'Sub-Category',
    placeholder: 'Select Sub-Category...',
    filterPlaceholder: 'All Sub-Categories',
  },
  erp_inv_tax_code: {
    apiKey: 'tax_codes',
    responseKey: 'tax_codes',
    queryParamKey: 'default_tax_code',
    searchParam: 'tax_codes_search',
    pageParam: 'tax_codes_page',
    valueKey: 'id',
    labelKey: (t) => (t?.code ? `${t.name} (${t.code})` : t?.name || ''),
    requiresCompany: true,
    label: 'Default Tax Code',
    placeholder: 'Select Tax Code...',
    filterPlaceholder: 'All Tax Codes',
  },
  erp_inv_warehouse: {
    apiKey: 'warehouse',
    responseKey: 'warehouse',
    queryParamKey: 'warehouse_id',
    searchParam: 'warehouse_search',
    pageParam: 'warehouse_page',
    valueKey: 'id',
    labelKey: (w) => (w?.code ? `${w.name} (${w.code})` : w?.name || ''),
    requiresCompany: true,
    label: 'Warehouse',
    placeholder: 'Select Warehouse...',
    filterPlaceholder: 'All Warehouses',
  },
  erp_inv_supplier: {
    apiKey: 'supplier',
    responseKey: 'supplier',
    queryParamKey: 'supplier',
    searchParam: 'supplier_search',
    pageParam: 'supplier_page',
    valueKey: 'id',
    labelKey: (s) => s?.supplier_name || s?.name || '',
    requiresCompany: true,
    label: 'Supplier',
    placeholder: 'Select Supplier...',
    filterPlaceholder: 'All Suppliers',
  },
  erp_inv_item: {
    apiKey: 'items',
    responseKey: 'items',
    queryParamKey: 'item_id',
    searchParam: 'item_search',
    pageParam: 'items_page',
    valueKey: 'id',
    labelKey: (i) => (i?.sku ? `${i.name} (${i.sku})` : i?.name || ''),
    requiresCompany: true,
    label: 'Item',
    placeholder: 'Select Item...',
    filterPlaceholder: 'All Items',
  },
  erp_inv_serial_status: {
    isStatic: true,
    responseKey: 'status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_inv_warehouse_type: {
    isStatic: true,
    responseKey: 'warehouse_types',
    queryParamKey: 'warehouse_type',
    label: 'Warehouse Type',
    placeholder: 'Select Warehouse Type...',
    filterPlaceholder: 'All Warehouse Types',
  },
  erp_inv_warehouse_project: {
    apiKey: 'projects',
    responseKey: 'projects',
    queryParamKey: 'project_id',
    searchParam: 'project_search',
    pageParam: 'projects_page',
    valueKey: 'project_code',
    labelKey: (p) =>
      p?.project_name ? `${p.project_code} — ${p.project_name}` : p?.project_code || '',
    requiresCompany: true,
    label: 'Project',
    placeholder: 'Select Project...',
    filterPlaceholder: 'All Projects',
  },
  erp_inv_warehouse_cost_center: {
    apiKey: 'cost_centers',
    responseKey: 'cost_centers',
    queryParamKey: 'cost_center_id',
    searchParam: 'cost_center_search',
    pageParam: 'cost_centers_page',
    valueKey: 'id',
    labelKey: (c) => c?.cost_center_name || c?.name || '',
    requiresCompany: true,
    label: 'Cost Center',
    placeholder: 'Select Cost Center...',
    filterPlaceholder: 'All Cost Centers',
  },
  erp_inv_is_stock_item: {
    isStatic: true,
    queryParamKey: 'is_stock_item',
    label: 'Stock Item',
    placeholder: 'All',
    filterPlaceholder: 'All',
    options: [
      { value: 'true', label: 'Yes' },
      { value: 'false', label: 'No' },
    ],
  },
  erp_inv_is_service: {
    isStatic: true,
    queryParamKey: 'is_service',
    label: 'Is Service',
    placeholder: 'All',
    filterPlaceholder: 'All',
    options: [
      { value: 'true', label: 'Yes' },
      { value: 'false', label: 'No' },
    ],
  },
  erp_inv_is_producible: {
    isStatic: true,
    queryParamKey: 'is_producible',
    label: 'Is Producible',
    placeholder: 'All',
    filterPlaceholder: 'All',
    options: [
      { value: 'true', label: 'Yes' },
      { value: 'false', label: 'No' },
    ],
  },
  erp_inv_is_tool: {
    isStatic: true,
    queryParamKey: 'is_tool',
    label: 'Is Tool',
    placeholder: 'All',
    filterPlaceholder: 'All',
    options: [
      { value: 'true', label: 'Yes' },
      { value: 'false', label: 'No' },
    ],
  },

  // ─── ERP Inventory Receiving, QC & Issue Chain (PR 3B) ──────────────────────
  erp_inv_reversed: {
    isStatic: true,
    queryParamKey: 'is_reversed',
    label: 'Reversal Status',
    placeholder: 'All',
    filterPlaceholder: 'All',
    options: [
      { value: 'true', label: 'Reversed Only' },
      { value: 'false', label: 'Active (Not Reversed)' },
    ],
  },
  erp_inv_date_from: {
    type: 'date',
    queryParamKey: 'date_from',
    requiresCompany: true,
    label: 'Date From',
  },
  erp_inv_date_to: {
    type: 'date',
    queryParamKey: 'date_to',
    requiresCompany: true,
    label: 'Date To',
  },
  erp_inv_currency: {
    apiKey: 'currency',
    responseKey: 'currency',
    queryParamKey: 'currency_id',
    searchParam: 'currency_search',
    pageParam: 'currency_page',
    valueKey: 'id',
    labelKey: (c) =>
      c?.code ? `${c.code}${c.symbol ? ` (${c.symbol})` : c.name ? ` — ${c.name}` : ''}` : c?.name || '',
    requiresCompany: true,
    label: 'Currency',
    placeholder: 'Select Currency...',
    filterPlaceholder: 'All Currencies',
  },
  erp_inv_batch: {
    apiKey: 'batch',
    responseKey: 'batch',
    queryParamKey: 'batch_id',
    searchParam: 'batch_search',
    pageParam: 'batch_page',
    valueKey: 'id',
    labelKey: (b) =>
      b?.batch_number
        ? b.item_name
          ? `${b.batch_number} (${b.item_name})`
          : b.batch_number
        : b?.name || '',
    requiresCompany: true,
    optionalDependencies: { item_id: 'item_id' },
    label: 'Batch',
    placeholder: 'Select Batch...',
    filterPlaceholder: 'All Batches',
  },

  // Opening Stock
  erp_inv_opening_status: {
    isStatic: true,
    responseKey: 'opening_stock_status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_inv_opening_project: {
    apiKey: 'projects',
    responseKey: 'projects',
    queryParamKey: 'project',
    searchParam: 'project_search',
    pageParam: 'projects_page',
    valueKey: 'project_code',
    labelKey: (p) => (p?.project_code ? `${p.project_name || p.project_code} (${p.project_code})` : p?.project_name || ''),
    requiresCompany: true,
    label: 'Project',
    placeholder: 'Select Project...',
    filterPlaceholder: 'All Projects',
  },
  erp_inv_opening_warehouse: {
    apiKey: 'warehouses',
    responseKey: 'warehouses',
    queryParamKey: 'warehouse',
    searchParam: 'warehouses_search',
    pageParam: 'warehouses_page',
    valueKey: 'id',
    labelKey: (w) => (w?.code ? `${w.code} — ${w.name}` : w?.name || ''),
    requiresCompany: true,
    requiredDependencies: ['project'],
    optionalDependencies: { project: 'project_code' },
    label: 'Warehouse',
    placeholder: 'Select Warehouse...',
    filterPlaceholder: 'Select Project First',
  },
  erp_inv_opening_account: {
    apiKey: 'accounts',
    responseKey: 'accounts',
    queryParamKey: 'equity_account_id',
    searchParam: 'account_search',
    pageParam: 'accounts_page',
    valueKey: 'id',
    labelKey: (a) => (a?.code && a.code !== 'N/A' ? `${a.code} — ${a.name}` : a?.name || ''),
    requiresCompany: true,
    label: 'Equity Account',
    placeholder: 'Select Equity Account...',
  },
  erp_inv_opening_item: {
    apiKey: 'item',
    responseKey: 'item',
    queryParamKey: 'item_id',
    searchParam: 'item_search',
    pageParam: 'item_page',
    valueKey: 'id',
    labelKey: (i) => (i?.sku ? `${i.name} (${i.sku})` : i?.name || ''),
    requiresCompany: true,
    label: 'Item',
    placeholder: 'Select Item...',
  },
  erp_inv_opening_bin: {
    apiKey: 'bins',
    responseKey: 'bins',
    queryParamKey: 'bin_id',
    searchParam: 'bins_search',
    pageParam: 'bins_page',
    valueKey: 'id',
    labelKey: (b) => (b?.code ? `${b.code} — ${b.name}` : b?.name || ''),
    requiresCompany: true,
    requiredDependencies: ['warehouse_id'],
    optionalDependencies: { warehouse_id: 'warehouse_id' },
    label: 'Bin Location',
    placeholder: 'Select Bin...',
  },

  // Manage Materials Received (GRN)
  erp_inv_grn_status: {
    isStatic: true,
    responseKey: 'goods_receipt_note_status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_inv_grn_warehouse: {
    apiKey: 'warehouse',
    responseKey: 'warehouse',
    queryParamKey: 'warehouse',
    searchParam: 'warehouse_search',
    pageParam: 'warehouse_page',
    valueKey: 'id',
    labelKey: (w) => (w?.code ? `${w.code} — ${w.name}` : w?.name || ''),
    requiresCompany: true,
    label: 'Warehouse',
    placeholder: 'Select Warehouse...',
    filterPlaceholder: 'All Warehouses',
  },
  erp_inv_grn_po_lookup: {
    protocol: 'lookup',
    queryParamKey: 'purchase_order',
    valueKey: 'id',
    labelKey: (p) => p?.label || p?.po_no || String(p?.id || ''),
    requiresCompany: true,
    label: 'Purchase Order',
    placeholder: 'Select Purchase Order...',
    filterPlaceholder: 'All Purchase Orders',
  },
  erp_inv_grn_req_lookup: {
    protocol: 'lookup',
    queryParamKey: 'requisition',
    valueKey: 'id',
    labelKey: (r) => r?.label || r?.requisition_no || String(r?.id || ''),
    requiresCompany: true,
    label: 'Requisition',
    placeholder: 'Select Requisition...',
    filterPlaceholder: 'All Requisitions',
  },
  erp_inv_grn_supplier_lookup: {
    protocol: 'lookup',
    queryParamKey: 'supplier',
    valueKey: 'id',
    labelKey: (s) => s?.label || s?.supplier_name || String(s?.id || ''),
    requiresCompany: true,
    label: 'Supplier / Shop',
    placeholder: 'Select Supplier / Shop...',
    filterPlaceholder: 'All Suppliers & Shops',
  },
  erp_inv_grn_req_general: {
    apiKey: 'requisitions_general',
    responseKey: 'requisitions_general',
    queryParamKey: 'requisition_id',
    searchParam: 'requisitions_general_search',
    pageParam: 'requisitions_general_page',
    valueKey: 'id',
    labelKey: (r) => r?.requisition_no || String(r?.id || ''),
    requiresCompany: true,
    label: 'General Requisition',
    placeholder: 'Select Requisition...',
  },

  // QC Inspection & Debit Note
  erp_inv_qc_status: {
    isStatic: true,
    responseKey: 'qc_inspection_status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_inv_qc_grn: {
    apiKey: 'grn',
    responseKey: 'grn',
    queryParamKey: 'grn',
    searchParam: 'grn_search',
    pageParam: 'grn_page',
    valueKey: 'id',
    labelKey: (g) => (g?.challan_no ? `${g.grn_no} (Challan: ${g.challan_no})` : g?.grn_no || ''),
    requiresCompany: true,
    label: 'GRN',
    placeholder: 'Select GRN...',
    filterPlaceholder: 'All GRNs',
  },
  erp_inv_dn_status: {
    isStatic: true,
    responseKey: 'debit_note_status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_inv_dn_reason: {
    isStatic: true,
    responseKey: 'debit_note_reason_type',
    queryParamKey: 'reason_type',
    label: 'Reason',
    placeholder: 'Select Reason...',
    filterPlaceholder: 'All Reasons',
  },
  erp_inv_dn_supplier: {
    apiKey: 'suppliers',
    responseKey: 'suppliers',
    queryParamKey: 'supplier',
    searchParam: 'suppliers_search',
    pageParam: 'suppliers_page',
    valueKey: 'id',
    labelKey: (s) => s?.supplier_name || s?.name || '',
    requiresCompany: true,
    label: 'Supplier',
    placeholder: 'Select Supplier...',
    filterPlaceholder: 'All Suppliers',
  },

  // Material Issue (System B lookups + MetadataBuilder)
  erp_inv_mi_status: {
    isStatic: true,
    responseKey: 'material_issue_status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_inv_mi_project: {
    protocol: 'lookup',
    queryParamKey: 'project',
    valueKey: 'id',
    labelKey: (p) => p?.label || p?.project_name || String(p?.id || ''),
    requiresCompany: true,
    label: 'Project',
    placeholder: 'Select Project...',
    filterPlaceholder: 'All Projects',
  },
  erp_inv_mi_warehouse: {
    protocol: 'lookup',
    queryParamKey: 'warehouse',
    valueKey: 'id',
    labelKey: (w) => w?.label || w?.name || String(w?.id || ''),
    requiresCompany: true,
    optionalDependencies: { project: 'project' },
    label: 'Warehouse',
    placeholder: 'Select Warehouse...',
    filterPlaceholder: 'All Warehouses',
  },
  erp_inv_mi_cost_center: {
    protocol: 'lookup',
    queryParamKey: 'cost_center_id',
    valueKey: 'id',
    labelKey: (c) => c?.label || c?.cost_center_name || String(c?.id || ''),
    requiresCompany: true,
    optionalDependencies: { project: 'project' },
    label: 'Cost Center',
    placeholder: 'Select Cost Center...',
    filterPlaceholder: 'All Cost Centers',
  },
  erp_inv_mi_requisition: {
    protocol: 'lookup',
    queryParamKey: 'requisition',
    valueKey: 'id',
    labelKey: (r) => r?.label || r?.requisition_no || String(r?.id || ''),
    requiresCompany: true,
    optionalDependencies: { project: 'project' },
    label: 'Requisition',
    placeholder: 'Select Requisition...',
    filterPlaceholder: 'All Requisitions',
  },
  erp_inv_mi_po: {
    protocol: 'lookup',
    queryParamKey: 'purchase_order',
    valueKey: 'id',
    labelKey: (p) => p?.label || p?.po_no || String(p?.id || ''),
    requiresCompany: true,
    label: 'Purchase Order',
    placeholder: 'Select Purchase Order...',
    filterPlaceholder: 'All Purchase Orders',
  },
  erp_inv_mi_grn: {
    protocol: 'lookup',
    queryParamKey: 'grn',
    valueKey: 'id',
    labelKey: (g) => g?.label || g?.grn_no || String(g?.id || ''),
    requiresCompany: true,
    label: 'GRN',
    placeholder: 'Select GRN...',
    filterPlaceholder: 'All GRNs',
  },
  erp_inv_mi_item: {
    protocol: 'lookup',
    queryParamKey: 'item',
    valueKey: 'id',
    labelKey: (i) => i?.label || i?.name || String(i?.id || ''),
    requiresCompany: true,
    label: 'Item',
    placeholder: 'Select Item...',
    filterPlaceholder: 'All Items',
  },
  erp_inv_mi_bin: {
    protocol: 'lookup',
    queryParamKey: 'bin_id',
    valueKey: 'id',
    labelKey: (b) => b?.label || b?.name || String(b?.id || ''),
    requiresCompany: true,
    optionalDependencies: { warehouse: 'warehouse' },
    label: 'Bin Location',
    placeholder: 'Select Bin...',
  },
  erp_inv_mi_batch: {
    protocol: 'lookup',
    queryParamKey: 'batch_id',
    valueKey: 'id',
    labelKey: (b) => b?.label || b?.batch_number || String(b?.id || ''),
    requiresCompany: true,
    optionalDependencies: { item: 'item' },
    label: 'Batch',
    placeholder: 'Select Batch...',
  },

  // ─── ERP Inventory Adjustments, Transfers & Stock Workbenches (PR 3C) ──────
  // Stock Adjustment & Physical Count
  erp_inv_adj_status: {
    isStatic: true,
    responseKey: 'stock_adjustment_status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_inv_adj_reason: {
    isStatic: true,
    responseKey: 'stock_adjustment_reason',
    queryParamKey: 'reason_code',
    label: 'Reason',
    placeholder: 'Select Reason Category...',
    filterPlaceholder: 'All Reasons',
  },
  erp_inv_adj_direction: {
    isStatic: true,
    responseKey: 'adjustment_direction',
    queryParamKey: 'direction',
    label: 'Direction (IN/OUT)',
    placeholder: 'Select Direction...',
  },
  erp_inv_adj_warehouse: {
    apiKey: 'warehouses',
    responseKey: 'warehouses',
    queryParamKey: 'warehouse',
    searchParam: 'warehouses_search',
    pageParam: 'warehouses_page',
    valueKey: 'id',
    labelKey: (w) => (w?.code ? `${w.code} — ${w.name}` : w?.name || ''),
    requiresCompany: true,
    label: 'Warehouse',
    placeholder: 'Select Warehouse...',
    filterPlaceholder: 'All Warehouses',
  },
  erp_inv_adj_available_item: {
    apiKey: 'available_items',
    responseKey: 'available_items',
    queryParamKey: 'item_id',
    searchParam: 'available_items_search',
    pageParam: 'available_items_page',
    valueKey: 'id',
    labelKey: (i) => (i?.sku ? `${i.name} (${i.sku})` : i?.name || ''),
    requiresCompany: true,
    requiredDependencies: ['warehouse_id'],
    optionalDependencies: { warehouse_id: 'warehouse_id' },
    label: 'Item',
    placeholder: 'Select Item...',
  },
  erp_inv_adj_bin: {
    apiKey: 'bin_location',
    responseKey: 'bin_location',
    queryParamKey: 'bin_id',
    searchParam: 'bin_location_search',
    pageParam: 'bin_location_page',
    valueKey: 'id',
    labelKey: (b) => (b?.code ? `${b.code} — ${b.name}` : b?.name || ''),
    requiresCompany: true,
    requiredDependencies: ['warehouse_id'],
    optionalDependencies: { warehouse_id: 'warehouse_id' },
    label: 'Bin Location',
    placeholder: 'Select Bin...',
  },
  erp_inv_pc_status: {
    isStatic: true,
    responseKey: 'physical_count_status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_inv_pc_cost_center: {
    apiKey: 'cost_center',
    responseKey: 'cost_center',
    queryParamKey: 'cost_center_id',
    searchParam: 'cost_center_search',
    pageParam: 'cost_center_page',
    valueKey: 'id',
    labelKey: (c) => c?.cost_center_name || c?.name || '',
    requiresCompany: true,
    label: 'Cost Center',
    placeholder: 'Select Cost Center...',
  },

  // Stock Transfer
  erp_inv_transfer_status: {
    isStatic: true,
    responseKey: 'stock_transfer_status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_inv_transfer_src_wh: {
    apiKey: 'warehouses',
    responseKey: 'warehouses',
    queryParamKey: 'source_warehouse',
    searchParam: 'warehouses_search',
    pageParam: 'warehouses_page',
    valueKey: 'id',
    labelKey: (w) => (w?.code ? `${w.code} — ${w.name}` : w?.name || ''),
    requiresCompany: true,
    label: 'Source Warehouse',
    placeholder: 'Select Source Warehouse...',
    filterPlaceholder: 'All Source Warehouses',
  },
  erp_inv_transfer_dest_wh: {
    apiKey: 'warehouses',
    responseKey: 'warehouses',
    queryParamKey: 'destination_warehouse',
    searchParam: 'warehouses_search',
    pageParam: 'warehouses_page',
    valueKey: 'id',
    labelKey: (w) => (w?.code ? `${w.code} — ${w.name}` : w?.name || ''),
    requiresCompany: true,
    label: 'Destination Warehouse',
    placeholder: 'Select Destination Warehouse...',
    filterPlaceholder: 'All Destination Warehouses',
  },
  erp_inv_transfer_req: {
    apiKey: 'requisitions',
    responseKey: 'requisitions',
    queryParamKey: 'requisition_id',
    searchParam: 'requisitions_search',
    pageParam: 'requisitions_page',
    valueKey: 'id',
    labelKey: (r) => r?.requisition_no || String(r?.id || ''),
    requiresCompany: true,
    requiredDependencies: ['destination_warehouse_id'],
    optionalDependencies: { destination_warehouse_id: 'destination_warehouse_id' },
    label: 'Approved Requisition',
    placeholder: 'Select Requisition...',
  },
  erp_inv_transfer_item: {
    apiKey: 'items',
    responseKey: 'items',
    queryParamKey: 'item_id',
    searchParam: 'item_search',
    pageParam: 'items_page',
    valueKey: 'id',
    labelKey: (i) => {
      const name = i?.name || i?.item_name || '';
      const sku = i?.sku || i?.item_sku || '';
      const base = sku ? `${name} (${sku})` : name;
      return i?.available_to_promise !== undefined ? `${base} — Avail: ${i.available_to_promise}` : base;
    },
    requiresCompany: true,
    requiredDependencies: ['warehouse_id'],
    optionalDependencies: { warehouse_id: 'warehouse_id' },
    label: 'Item',
    placeholder: 'Select Item...',
  },

  // Stock Management (Balance / Ledger / Analytics)
  erp_inv_stock_status: {
    isStatic: true,
    responseKey: 'stock_statuses',
    queryParamKey: 'stock_status',
    label: 'Stock Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Stock Statuses',
  },
  erp_inv_movement_type: {
    isStatic: true,
    responseKey: 'movement_types',
    queryParamKey: 'movement_type',
    label: 'Movement Type',
    placeholder: 'Select Type...',
    filterPlaceholder: 'All Movement Types',
  },
  erp_inv_stock_warehouse: {
    apiKey: 'warehouses',
    responseKey: 'warehouses',
    queryParamKey: 'warehouse',
    searchParam: 'warehouses_search',
    pageParam: 'warehouses_page',
    valueKey: 'id',
    labelKey: (w) => (w?.code ? `${w.code} — ${w.name}` : w?.name || ''),
    requiresCompany: true,
    label: 'Warehouse',
    placeholder: 'Select Warehouse...',
    filterPlaceholder: 'All Warehouses',
  },
  erp_inv_stock_item: {
    apiKey: 'items',
    responseKey: 'items',
    queryParamKey: 'item',
    searchParam: 'item_search',
    pageParam: 'items_page',
    valueKey: 'id',
    labelKey: (i) => (i?.sku ? `${i.sku} — ${i.name}` : i?.name || ''),
    requiresCompany: true,
    label: 'Item',
    placeholder: 'Select Item...',
    filterPlaceholder: 'All Items',
  },
  erp_inv_stock_grn: {
    apiKey: 'grns',
    responseKey: 'grns',
    queryParamKey: 'grn',
    searchParam: 'grns_search',
    pageParam: 'grns_page',
    valueKey: 'id',
    labelKey: 'grn_no',
    requiresCompany: true,
    label: 'GRN',
    placeholder: 'Select GRN...',
    filterPlaceholder: 'All GRNs',
  },
  erp_inv_has_stock: {
    isStatic: true,
    queryParamKey: 'has_stock',
    label: 'Stock Availability',
    placeholder: 'All Stock Levels',
    filterPlaceholder: 'All Stock Levels',
    options: [{ value: 'true', label: 'In Stock Only' }],
  },
  erp_inv_is_reversal: {
    isStatic: true,
    queryParamKey: 'is_reversal',
    label: 'Reversal Filter',
    placeholder: 'All Movements',
    filterPlaceholder: 'All Movements',
    options: [
      { value: 'true', label: 'Reversals Only' },
      { value: 'false', label: 'Normal Movements' },
    ],
  },

  // GL Reconciliation
  erp_inv_gl_status: {
    isStatic: true,
    responseKey: 'statuses',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_inv_gl_period: {
    apiKey: 'periods',
    responseKey: 'periods',
    queryParamKey: 'period',
    searchParam: 'periods_search',
    pageParam: 'periods_page',
    valueKey: 'id',
    labelKey: (p) =>
      p?.start_date
        ? `${p.name} (${p.start_date} → ${p.end_date})${p.status === 'OPEN' ? '' : ` · ${p.status}`}`
        : p?.name || '',
    requiresCompany: true,
    label: 'Fiscal Period',
    placeholder: 'Select Fiscal Period...',
    filterPlaceholder: 'All Periods',
  },
  erp_inv_gl_cost_center: {
    apiKey: 'cost_centers',
    responseKey: 'cost_centers',
    queryParamKey: 'cost_center_id',
    searchParam: 'cost_center_search',
    pageParam: 'cost_centers_page',
    valueKey: 'id',
    labelKey: (c) => c?.cost_center_name || c?.name || '',
    requiresCompany: true,
    label: 'Cost Center',
    placeholder: 'Select Cost Center...',
  },

  // ─── Procurement Management — Setup & Sourcing (PR 4A) ───────────────────────
  erp_proc_tc_supplier: {
    apiKey: 'suppliers',
    responseKey: 'suppliers',
    queryParamKey: 'supplier',
    searchParam: 'suppliers_search',
    pageParam: 'suppliers_page',
    valueKey: 'id',
    labelKey: 'supplier_name',
    requiresCompany: true,
    label: 'Suppliers',
    placeholder: 'Select Suppliers...',
  },
  erp_proc_acc_account: {
    apiKey: 'accounts',
    responseKey: 'accounts',
    queryParamKey: 'account_id',
    searchParam: 'accounts_search',
    pageParam: 'accounts_page',
    valueKey: 'id',
    labelKey: (a) => (a?.code ? `${a.code} - ${a.name}` : a?.name || ''),
    requiresCompany: true,
    label: 'Account',
    placeholder: 'Select Account...',
  },
  erp_proc_acc_journal: {
    apiKey: 'journal',
    responseKey: 'journal',
    queryParamKey: 'journal_id',
    searchParam: 'journal_search',
    pageParam: 'journal_page',
    valueKey: 'id',
    labelKey: (j) => (j?.code ? `${j.code} - ${j.name}` : j?.name || ''),
    requiresCompany: true,
    label: 'Journal',
    placeholder: 'Select Journal...',
  },
  erp_proc_raised_status: {
    isStatic: true,
    responseKey: 'raised_for_po_status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_proc_raised_requisition: {
    apiKey: 'requisitions',
    responseKey: 'requisitions',
    queryParamKey: 'requisition',
    searchParam: 'requisitions_search',
    pageParam: 'requisitions_page',
    valueKey: 'id',
    labelKey: 'requisition_no',
    requiresCompany: true,
    humanize: false,
    label: 'Requisition',
    placeholder: 'Select Requisition...',
    filterPlaceholder: 'All Requisitions',
  },
  erp_proc_rfq_status: {
    isStatic: true,
    responseKey: 'status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_proc_rfq_supplier: {
    apiKey: 'suppliers',
    responseKey: 'suppliers',
    queryParamKey: 'supplier',
    searchParam: 'suppliers_search',
    pageParam: 'suppliers_page',
    valueKey: 'id',
    labelKey: 'supplier_name',
    requiresCompany: true,
    label: 'Supplier',
    placeholder: 'Select Supplier...',
    filterPlaceholder: 'All Suppliers',
  },
  erp_proc_rfq_raised_req: {
    apiKey: 'raised_requisitions_for_po',
    responseKey: 'raised_requisitions_for_po',
    queryParamKey: 'raised_requisition_for_po',
    searchParam: 'raised_requisitions_for_po_search',
    pageParam: 'raised_requisitions_for_po_page',
    valueKey: 'id',
    labelKey: (r) =>
      r?.requisition_no
        ? r.raised_no
          ? `${r.raised_no} (${r.requisition_no})`
          : r.requisition_no
        : r?.raised_no || String(r?.id || ''),
    requiresCompany: true,
    humanize: false,
    label: 'Raised Requisition',
    placeholder: 'Select Raised Requisition...',
    filterPlaceholder: 'All Raised Requisitions',
  },
  erp_proc_rfq_po: {
    apiKey: 'purchase_orders',
    responseKey: 'purchase_orders',
    queryParamKey: 'po',
    searchParam: 'purchase_orders_search',
    pageParam: 'purchase_orders_page',
    valueKey: 'id',
    labelKey: (p) => p?.po_no || p?.po_number || String(p?.id || ''),
    requiresCompany: true,
    humanize: false,
    label: 'Purchase Order',
    placeholder: 'Select Purchase Order...',
    filterPlaceholder: 'All Purchase Orders',
  },
  erp_proc_rfq_terms: {
    apiKey: 'terms_and_conditions',
    responseKey: 'terms_and_conditions',
    queryParamKey: 'terms_and_conditions_id',
    searchParam: 'terms_and_conditions_search',
    pageParam: 'terms_and_conditions_page',
    valueKey: 'id',
    labelKey: (t) => t?.title || t?.name || String(t?.id || ''),
    requiresCompany: true,
    label: 'Terms & Conditions',
    placeholder: 'Select Template...',
  },
  erp_proc_sq_status: {
    isStatic: true,
    responseKey: 'status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_proc_sq_rfq: {
    apiKey: 'rfqs',
    responseKey: 'rfqs',
    queryParamKey: 'rfq',
    searchParam: 'rfqs_search',
    pageParam: 'rfqs_page',
    valueKey: 'id',
    labelKey: 'rfq_no',
    requiresCompany: true,
    humanize: false,
    label: 'RFQ',
    placeholder: 'Select RFQ...',
    filterPlaceholder: 'All RFQs',
  },
  erp_proc_sq_supplier: {
    apiKey: 'suppliers',
    responseKey: 'suppliers',
    queryParamKey: 'supplier',
    searchParam: 'suppliers_search',
    pageParam: 'suppliers_page',
    valueKey: 'id',
    labelKey: 'supplier_name',
    requiresCompany: true,
    label: 'Supplier',
    placeholder: 'Select Supplier...',
    filterPlaceholder: 'All Suppliers',
  },
  erp_proc_sq_terms: {
    apiKey: 'terms_and_conditions',
    responseKey: 'terms_and_conditions',
    queryParamKey: 'terms_and_conditions_id',
    searchParam: 'terms_and_conditions_search',
    pageParam: 'terms_and_conditions_page',
    valueKey: 'id',
    labelKey: (t) => t?.title || t?.name || String(t?.id || ''),
    requiresCompany: true,
    label: 'Terms & Conditions',
    placeholder: 'Select Template...',
  },
  erp_proc_sq_currency: {
    apiKey: 'currencies',
    responseKey: 'currencies',
    queryParamKey: 'currency',
    searchParam: 'currencies_search',
    pageParam: 'currencies_page',
    valueKey: 'id',
    labelKey: (c) => (c?.code ? `${c.code}${c.symbol ? ` (${c.symbol})` : ''}` : c?.name || ''),
    requiresCompany: true,
    humanize: false,
    label: 'Currency',
    placeholder: 'Select Currency...',
  },
  erp_proc_cs_status: {
    isStatic: true,
    responseKey: 'status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_proc_cs_rfq: {
    apiKey: 'request_for_quotations',
    responseKey: 'request_for_quotations',
    queryParamKey: 'rfq',
    searchParam: 'request_for_quotations_search',
    pageParam: 'request_for_quotations_page',
    valueKey: 'id',
    labelKey: 'rfq_no',
    requiresCompany: true,
    humanize: false,
    label: 'RFQ',
    placeholder: 'Select RFQ...',
    filterPlaceholder: 'All RFQs',
  },
  erp_proc_cs_sq: {
    apiKey: 'supplier_quotations',
    responseKey: 'supplier_quotations',
    queryParamKey: 'supplier_quotation',
    searchParam: 'supplier_quotations_search',
    pageParam: 'supplier_quotations_page',
    valueKey: 'id',
    labelKey: (q) =>
      q?.quotation_no
        ? `${q.quotation_no}${q.supplier_name ? ` (${q.supplier_name})` : ''}`
        : String(q?.id || ''),
    requiresCompany: true,
    requiredDependencies: ['rfq_id'],
    optionalDependencies: { rfq_id: 'rfq_id' },
    humanize: false,
    label: 'Supplier Quotation',
    placeholder: 'Select Supplier Quotation...',
  },
  erp_proc_po_status: {
    isStatic: true,
    responseKey: 'purchase_order_status',
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Select Status...',
    filterPlaceholder: 'All Statuses',
  },
  erp_proc_po_supplier: {
    apiKey: 'suppliers',
    responseKey: 'suppliers',
    queryParamKey: 'supplier',
    searchParam: 'suppliers_search',
    pageParam: 'suppliers_page',
    valueKey: 'id',
    labelKey: 'supplier_name',
    requiresCompany: true,
    label: 'Supplier',
    placeholder: 'Select Supplier...',
    filterPlaceholder: 'All Suppliers',
  },
  erp_proc_po_rfq: {
    apiKey: 'rfq',
    responseKey: 'rfq',
    queryParamKey: 'rfq',
    searchParam: 'rfq_search',
    pageParam: 'rfq_page',
    valueKey: 'id',
    labelKey: (r) =>
      r?.rfq_no || r?.rfq_code || r?.name || r?.title || String(r?.id || ''),
    requiresCompany: true,
    humanize: false,
    label: 'RFQ',
    placeholder: 'Select RFQ...',
    filterPlaceholder: 'All RFQs',
  },
  erp_proc_po_raised: {
    apiKey: 'raised_for_po',
    responseKey: 'raised_for_po',
    queryParamKey: 'raised_for_po',
    searchParam: 'raised_for_po_search',
    pageParam: 'raised_for_po_page',
    valueKey: 'id',
    labelKey: (r) =>
      r?.requisition_no
        ? r?.raised_no
          ? `${r.raised_no} (${r.requisition_no})`
          : r.requisition_no
        : r?.raised_no || String(r?.id || ''),
    requiresCompany: true,
    humanize: false,
    label: 'Raised Requisition',
    placeholder: 'Select Raised Requisition...',
    filterPlaceholder: 'All Raised Requisitions',
  },
  erp_proc_po_creation_type: {
    isStatic: true,
    queryParamKey: 'po_creation_type',
    label: 'Creation Type',
    placeholder: 'Select Creation Type...',
    filterPlaceholder: 'All Types',
    options: [
      { value: 'direct', label: 'Direct' },
      { value: 'from_raised_po', label: 'From Raised PO' },
      { value: 'from_requisition', label: 'From Requisition' },
    ],
  },
  erp_proc_po_settlement_mode: {
    isStatic: true,
    queryParamKey: 'settlement_mode',
    label: 'Settlement',
    placeholder: 'Select Settlement...',
    filterPlaceholder: 'All',
    options: [
      { value: 'SUPPLIER', label: 'Supplier (on credit)' },
      { value: 'EMPLOYEE', label: 'Employee paid cash' },
    ],
  },
  erp_proc_po_employee: {
    apiKey: 'employees',
    responseKey: 'employees',
    queryParamKey: 'delivery_contact_person',
    searchParam: 'employees_search',
    pageParam: 'employees_page',
    valueKey: 'employee_id',
    labelKey: (e) =>
      e?.employee_full_name
        ? `${e.employee_full_name} (${e.employee_id})`
        : String(e?.employee_id || ''),
    requiresCompany: true,
    label: 'Employee',
    placeholder: 'Select Employee...',
  },
  erp_proc_po_currency: {
    apiKey: 'currencies',
    responseKey: 'currencies',
    queryParamKey: 'purchase_currency_id',
    searchParam: 'currencies_search',
    pageParam: 'currencies_page',
    valueKey: 'id',
    labelKey: (c) =>
      c?.code
        ? `${c.code}${c.symbol ? ` (${c.symbol})` : c.name ? ` - ${c.name}` : ''}`
        : c?.name || '',
    requiresCompany: true,
    humanize: false,
    label: 'Currency',
    placeholder: 'Select Currency...',
  },
  erp_proc_po_terms: {
    apiKey: 'terms_and_conditions',
    responseKey: 'terms_and_conditions',
    queryParamKey: 'terms_and_conditions_id',
    searchParam: 'terms_and_conditions_search',
    pageParam: 'terms_and_conditions_page',
    valueKey: 'id',
    labelKey: 'title',
    requiresCompany: true,
    label: 'Terms & Conditions Template',
    placeholder: 'Select Template...',
  },
  erp_proc_po_item: {
    apiKey: 'items',
    responseKey: 'items',
    queryParamKey: 'item_id',
    searchParam: 'items_search',
    pageParam: 'items_page',
    valueKey: 'id',
    labelKey: (i) => (i?.sku ? `${i.name} (${i.sku})` : i?.name || ''),
    requiresCompany: true,
    humanize: false,
    label: 'Item',
    placeholder: 'Choose Item...',
  },
  erp_proc_po_uom: {
    apiKey: 'uom',
    responseKey: 'uom',
    queryParamKey: 'order_unit_id',
    searchParam: 'uom_search',
    pageParam: 'uom_page',
    valueKey: 'id',
    labelKey: (u) => (u?.symbol ? `${u.name} (${u.symbol})` : u?.name || ''),
    requiresCompany: true,
    humanize: false,
    label: 'UOM',
    placeholder: 'Choose UOM...',
  },
  erp_proc_po_requisition: {
    apiKey: 'requisitions',
    responseKey: 'requisitions',
    queryParamKey: 'requisition_id',
    searchParam: 'requisitions_search',
    pageParam: 'requisitions_page',
    valueKey: 'id',
    labelKey: 'requisition_no',
    requiresCompany: true,
    humanize: false,
    label: 'Requisition',
    placeholder: 'Select Requisition...',
  },

  // ─── Procurement AP Bridge (PR 4C: Vendor Bill & Vendor Adjustment — System B Lookups) ──
  erp_proc_vb_status: {
    isStatic: true,
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'All Statuses',
    options: [
      { value: 'DRAFT', label: 'Draft' },
      { value: 'PENDING_APPROVAL', label: 'Pending Approval' },
      { value: 'POSTED', label: 'Posted' },
      { value: 'REJECTED', label: 'Rejected' },
      { value: 'REVERSED', label: 'Reversed' },
    ],
  },
  erp_proc_vb_match_status: {
    isStatic: true,
    queryParamKey: 'match_status',
    label: 'Match Status',
    placeholder: 'All Match States',
    options: [
      { value: 'MATCHED', label: 'Matched' },
      { value: 'VARIANCE', label: 'Variance (within tolerance)' },
      { value: 'EXCEPTION', label: 'Exception (over tolerance)' },
    ],
  },
  erp_proc_vb_supplier: {
    protocol: 'lookup',
    queryParamKey: 'supplier',
    valueKey: 'id',
    labelKey: (s) => s?.label || s?.supplier_name || s?.name || '',
    requiresCompany: true,
    humanize: false,
    label: 'Supplier',
    placeholder: 'Select Supplier...',
    filterPlaceholder: 'All Suppliers',
  },
  erp_proc_va_status: {
    isStatic: true,
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'All Statuses',
    options: [
      { value: 'DRAFT', label: 'Draft' },
      { value: 'SUBMITTED', label: 'Submitted' },
      { value: 'APPROVED', label: 'Approved' },
      { value: 'POSTED', label: 'Posted' },
      { value: 'REVERSED', label: 'Reversed' },
      { value: 'REJECTED', label: 'Rejected' },
      { value: 'CANCELLED', label: 'Cancelled' },
    ],
  },
  erp_proc_va_supplier: {
    protocol: 'lookup',
    queryParamKey: 'supplier',
    valueKey: 'id',
    labelKey: (s) => s?.label || s?.supplier_name || s?.name || '',
    requiresCompany: true,
    humanize: false,
    label: 'Supplier',
    placeholder: 'Select Supplier...',
    filterPlaceholder: 'All Suppliers',
  },

  // ─── Sales Setup, Customers & Pricing Lookups (PR 5A — System B Lookups) ──
  erp_sales_customer_type: {
    isStatic: true,
    queryParamKey: 'customer_type',
    label: 'Type',
    placeholder: 'All Types',
    options: [
      { value: 'COMPANY', label: 'Company' },
      { value: 'INDIVIDUAL', label: 'Individual' },
      { value: 'GOVERNMENT', label: 'Government / Public body' },
      { value: 'INTERCOMPANY', label: 'Sister concern (inter-company)' },
      { value: 'WALK_IN', label: 'Walk-in / Cash customer' },
    ],
  },
  erp_sales_customer_group: {
    protocol: 'lookup',
    queryParamKey: 'customer_group',
    valueKey: 'id',
    labelKey: (g) =>
      g?.name ? (g?.code ? `${g.name} (${g.code})` : g.name) : (g?.label || ''),
    requiresCompany: true,
    humanize: false,
    label: 'Group',
    placeholder: 'Select Group...',
    filterPlaceholder: 'All Groups',
  },
  erp_sales_credit_hold: {
    isStatic: true,
    queryParamKey: 'credit_hold',
    label: 'Credit',
    placeholder: 'All Credit States',
    options: [
      { value: 'true', label: 'On credit hold' },
      { value: 'false', label: 'Not on hold' },
    ],
  },
  erp_sales_is_active: {
    isStatic: true,
    queryParamKey: 'is_active',
    label: 'Status',
    placeholder: 'All Statuses',
    options: [
      { value: 'true', label: 'Active' },
      { value: 'false', label: 'Inactive' },
    ],
  },
  erp_sales_price_list_kind: {
    isStatic: true,
    queryParamKey: 'kind',
    label: 'Kind',
    placeholder: 'All Kinds',
    options: [
      { value: 'SALES', label: 'Sales' },
      { value: 'TRANSFER', label: 'Internal transfer (own projects)' },
      { value: 'INTERCOMPANY', label: 'Inter-company' },
    ],
  },
  erp_sales_price_list_status: {
    isStatic: true,
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'All Statuses',
    options: [
      { value: 'DRAFT', label: 'Draft' },
      { value: 'PENDING_APPROVAL', label: 'Pending approval' },
      { value: 'APPROVED', label: 'Approved' },
      { value: 'REJECTED', label: 'Rejected' },
      { value: 'SUPERSEDED', label: 'Superseded' },
      { value: 'ARCHIVED', label: 'Archived' },
    ],
  },
  erp_sales_customer: {
    protocol: 'lookup',
    queryParamKey: 'customer',
    requiresCompany: true,
    valueKey: 'id',
    labelKey: (c) =>
      c?.customer_code
        ? `${c.customer_name} (${c.customer_code})`
        : c?.customer_name || 'Customer',
    label: 'Customer',
    placeholder: 'Select customer…',
    filterPlaceholder: 'All Customers',
  },
  erp_sales_quotation_status: {
    isStatic: true,
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'All Statuses',
    options: [
      { value: 'DRAFT', label: 'Draft' },
      { value: 'PENDING_APPROVAL', label: 'Pending approval' },
      { value: 'APPROVED', label: 'Approved' },
      { value: 'REJECTED', label: 'Rejected' },
      { value: 'PARTIALLY_CONVERTED', label: 'Partially ordered' },
      { value: 'CONVERTED', label: 'Ordered' },
      { value: 'LOST', label: 'Lost' },
      { value: 'REVISED', label: 'Revised' },
      { value: 'CANCELLED', label: 'Cancelled' },
    ],
  },
  erp_sales_order_type: {
    isStatic: true,
    queryParamKey: 'order_type',
    label: 'Type',
    placeholder: 'All Types',
    options: [
      { value: 'STANDARD', label: 'Standard' },
      { value: 'SERVICE', label: 'Service' },
      { value: 'INTERNAL_PROJECT', label: 'Supply to own project' },
      { value: 'INTERCOMPANY', label: 'Inter-company' },
      { value: 'BLANKET', label: 'Blanket / framework' },
    ],
  },
  erp_sales_order_status: {
    isStatic: true,
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'All Statuses',
    options: [
      { value: 'DRAFT', label: 'Draft' },
      { value: 'CREDIT_HOLD', label: 'Credit hold' },
      { value: 'PENDING_APPROVAL', label: 'Pending approval' },
      { value: 'REJECTED', label: 'Rejected' },
      { value: 'APPROVED', label: 'Open' },
      { value: 'PARTIALLY_DELIVERED', label: 'Partially delivered' },
      { value: 'DELIVERED', label: 'Delivered' },
      { value: 'ON_HOLD', label: 'On hold' },
      { value: 'CLOSED', label: 'Closed' },
      { value: 'CANCELLED', label: 'Cancelled' },
    ],
  },
  erp_sales_delivery_status: {
    isStatic: true,
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'All Statuses',
    options: [
      { value: 'DRAFT', label: 'Draft' },
      { value: 'DISPATCHED', label: 'Dispatched' },
      { value: 'DELIVERED', label: 'Delivered' },
      { value: 'CANCELLED', label: 'Cancelled' },
      { value: 'REVERSED', label: 'Reversed' },
    ],
  },
  erp_sales_invoice_source: {
    isStatic: true,
    queryParamKey: 'source',
    label: 'Source',
    placeholder: 'All Sources',
    options: [
      { value: 'DELIVERY', label: 'From a delivery' },
      { value: 'CONSOLIDATED', label: 'Consolidated deliveries' },
      { value: 'ORDER', label: 'From order lines' },
      { value: 'MILESTONE', label: 'Milestone (% of order)' },
      { value: 'DIRECT', label: 'Direct / walk-in' },
    ],
  },
  erp_sales_invoice_status: {
    isStatic: true,
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'All Statuses',
    options: [
      { value: 'DRAFT', label: 'Draft' },
      { value: 'PENDING_APPROVAL', label: 'Pending approval' },
      { value: 'REJECTED', label: 'Rejected' },
      { value: 'POSTED', label: 'Posted' },
      { value: 'REVERSED', label: 'Reversed' },
      { value: 'CANCELLED', label: 'Cancelled' },
    ],
  },
  erp_sales_payment_status: {
    isStatic: true,
    queryParamKey: 'payment_status',
    label: 'Payment',
    placeholder: 'All Payment States',
    options: [
      { value: 'UNPAID', label: 'Unpaid' },
      { value: 'PARTIALLY_PAID', label: 'Partially paid' },
      { value: 'PAID', label: 'Paid' },
    ],
  },
  erp_sales_return_status: {
    isStatic: true,
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'All Statuses',
    options: [
      { value: 'DRAFT', label: 'Draft' },
      { value: 'RECEIVED', label: 'Received' },
      { value: 'REVERSED', label: 'Reversed' },
      { value: 'CANCELLED', label: 'Cancelled' },
    ],
  },
  erp_sales_credit_note_reason: {
    isStatic: true,
    queryParamKey: 'reason',
    label: 'Reason',
    placeholder: 'All Reasons',
    options: [
      { value: 'RETURN', label: 'Goods returned' },
      { value: 'PRICE_ADJUSTMENT', label: 'Price adjustment' },
      { value: 'REBATE', label: 'Rebate / allowance' },
      { value: 'OTHER', label: 'Other' },
    ],
  },
  erp_sales_debit_note_reason: {
    isStatic: true,
    queryParamKey: 'reason',
    label: 'Reason',
    placeholder: 'All Reasons',
    options: [
      { value: 'PRICE_ADJUSTMENT', label: 'Price adjustment' },
      { value: 'ADDITIONAL_CHARGE', label: 'Additional charge' },
      { value: 'OTHER', label: 'Other' },
    ],
  },
  erp_sales_note_status: {
    isStatic: true,
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'All Statuses',
    options: [
      { value: 'DRAFT', label: 'Draft' },
      { value: 'PENDING_APPROVAL', label: 'Pending approval' },
      { value: 'REJECTED', label: 'Rejected' },
      { value: 'POSTED', label: 'Posted' },
      { value: 'REVERSED', label: 'Reversed' },
      { value: 'CANCELLED', label: 'Cancelled' },
    ],
  },
  erp_sales_write_off_reason: {
    isStatic: true,
    queryParamKey: 'reason',
    label: 'Reason',
    placeholder: 'All Reasons',
    options: [
      { value: 'BAD_DEBT', label: 'Bad debt — not collectable' },
      { value: 'SMALL_BALANCE', label: 'Small balance' },
    ],
  },
  erp_sales_write_off_status: {
    isStatic: true,
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'All Statuses',
    options: [
      { value: 'DRAFT', label: 'Draft' },
      { value: 'POSTED', label: 'Posted' },
      { value: 'CANCELLED', label: 'Cancelled' },
      { value: 'REVERSED', label: 'Reversed' },
    ],
  },
  // ─── Production & Manufacturing Lookups ──────────────────────────────────
  erp_prod_wc_kind: {
    isStatic: true,
    queryParamKey: 'kind',
    label: 'Kind',
    placeholder: 'All Kinds',
    options: [
      { value: 'PLANT', label: 'Plant' },
      { value: 'LINE', label: 'Production line' },
      { value: 'MACHINE', label: 'Machine' },
      { value: 'LABOUR_POOL', label: 'Labour pool' },
    ],
  },
  erp_prod_is_active: {
    isStatic: true,
    queryParamKey: 'is_active',
    label: 'Status',
    placeholder: 'All Statuses',
    options: [
      { value: 'true', label: 'Active' },
      { value: 'false', label: 'Inactive' },
    ],
  },
  erp_prod_bom_status: {
    isStatic: true,
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'All Statuses',
    options: [
      { value: 'DRAFT', label: 'Draft' },
      { value: 'PENDING_APPROVAL', label: 'Pending approval' },
      { value: 'APPROVED', label: 'Approved' },
      { value: 'REJECTED', label: 'Rejected' },
      { value: 'SUPERSEDED', label: 'Superseded' },
      { value: 'ARCHIVED', label: 'Archived' },
    ],
  },
  erp_prod_bom_latest: {
    isStatic: true,
    queryParamKey: 'latest',
    label: 'Versions',
    placeholder: 'All Versions',
    options: [{ value: 'true', label: 'Latest version only' }],
  },
  erp_prod_order_status: {
    isStatic: true,
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'All Statuses',
    options: [
      { value: 'DRAFT', label: 'Draft' },
      { value: 'PENDING_APPROVAL', label: 'Pending approval' },
      { value: 'REJECTED', label: 'Rejected' },
      { value: 'APPROVED', label: 'Approved' },
      { value: 'RELEASED', label: 'Released' },
      { value: 'IN_PROGRESS', label: 'In progress' },
      { value: 'COMPLETED', label: 'Completed' },
      { value: 'CLOSED', label: 'Closed' },
      { value: 'CANCELLED', label: 'Cancelled' },
    ],
  },
  erp_prod_order_source: {
    isStatic: true,
    queryParamKey: 'source',
    label: 'Source',
    placeholder: 'All Sources',
    options: [
      { value: 'MANUAL', label: 'Manual' },
      { value: 'SALES_ORDER', label: 'Sales order (make to order)' },
      { value: 'PROJECT', label: 'Project demand' },
      { value: 'REPLENISHMENT', label: 'Replenishment' },
    ],
  },
  erp_prod_issue_kind: {
    isStatic: true,
    queryParamKey: 'kind',
    label: 'Kind',
    placeholder: 'All Kinds',
    options: [
      { value: 'ISSUE', label: 'Issue to production' },
      { value: 'RETURN', label: 'Return from production' },
    ],
  },
  erp_prod_issue_status: {
    isStatic: true,
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'All Statuses',
    options: [
      { value: 'DRAFT', label: 'Draft' },
      { value: 'POSTED', label: 'Posted' },
      { value: 'CANCELLED', label: 'Cancelled' },
    ],
  },
  erp_prod_log_status: {
    isStatic: true,
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'All Statuses',
    options: [
      { value: 'POSTED', label: 'Posted' },
      { value: 'CANCELLED', label: 'Cancelled' },
    ],
  },
  erp_prod_receipt_status: {
    isStatic: true,
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'All Statuses',
    options: [
      { value: 'DRAFT', label: 'Draft' },
      { value: 'PENDING_APPROVAL', label: 'Pending approval' },
      { value: 'REJECTED', label: 'Rejected' },
      { value: 'POSTED', label: 'Posted' },
      { value: 'CANCELLED', label: 'Cancelled' },
    ],
  },
  erp_prod_costing_status: {
    isStatic: true,
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'Completed & Closed',
    options: [
      { value: 'COMPLETED', label: 'Completed' },
      { value: 'CLOSED', label: 'Closed' },
    ],
  },
  erp_prod_true_up_status: {
    isStatic: true,
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'All Statuses',
    options: [
      { value: 'DRAFT', label: 'Draft' },
      { value: 'PENDING_APPROVAL', label: 'Pending approval' },
      { value: 'REJECTED', label: 'Rejected' },
      { value: 'POSTED', label: 'Posted' },
      { value: 'CANCELLED', label: 'Cancelled' },
    ],
  },
  erp_prod_mrp_status: {
    isStatic: true,
    queryParamKey: 'status',
    label: 'Status',
    placeholder: 'All Statuses',
    options: [
      { value: 'COMPLETED', label: 'Completed' },
      { value: 'ARCHIVED', label: 'Archived' },
    ],
  },
};

export function getDropdownConfig(type) {
  if (!type) return null;
  if (DROPDOWN_REGISTRY[type]) return DROPDOWN_REGISTRY[type];
  return Object.values(DROPDOWN_REGISTRY).find((item) => item.queryParamKey === type) || null;
}

const PRESERVED_ACRONYMS = new Set([
  'HR',
  'IT',
  'PM',
  'CEO',
  'CFO',
  'COO',
  'CTO',
  'VAT',
  'TIN',
  'NID',
  'PDF',
  'BOQ',
  'QC',
  'GRN',
  'ID',
  'URL',
  'API',
]);

/**
 * Smartly humanizes raw backend enums (e.g. 'INCREMENT' -> 'Increment', 'IN_PROGRESS' -> 'In Progress')
 * while preserving already-formatted strings and business acronyms.
 *
 * @param {string} str
 * @returns {string}
 */
export function smartHumanizeLabel(str) {
  if (typeof str !== 'string' || !str.trim()) return str;

  // 1. If it already contains lowercase characters (e.g. "Active", "Civil Engineering", "Project Manager (PM)"),
  // it is already formatted — do not touch it!
  if (/[a-z]/.test(str)) {
    return str;
  }

  // 2. Exact match in preserved acronyms
  const trimmed = str.trim();
  if (PRESERVED_ACRONYMS.has(trimmed)) {
    return trimmed;
  }

  // 3. Convert UPPER_SNAKE_CASE or ALL_CAPS into Title Case words
  return trimmed
    .split(/[_\s]+/)
    .map((word) => {
      if (PRESERVED_ACRONYMS.has(word)) {
        return word;
      }
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

/**
 * Normalize raw API response data into standardized options array [{ value, label, raw }]
 *
 * @param {any} rawData
 * @param {object} config
 * @returns {Array<{ value: string, label: string, raw: any }>}
 */
export function parseDropdownOptions(rawData, config = {}) {
  if (!rawData) return [];

  // Helper to format/humanize option labels
  const resolveLabel = (rawLabel, rawValue, rawItem) => {
    if (typeof config.formatLabel === 'function') {
      return config.formatLabel(rawLabel, rawValue, rawItem);
    }
    if (config.humanize === false) {
      return String(rawLabel ?? '');
    }
    return smartHumanizeLabel(String(rawLabel ?? ''));
  };

  // 1. If rawData contains the specified responseKey, unwrap it
  let data = rawData;
  if (config.responseKey && rawData[config.responseKey] !== undefined) {
    data = rawData[config.responseKey];
  } else if (config.responseKey && rawData[`${config.responseKey}s`] !== undefined) {
    data = rawData[`${config.responseKey}s`];
  } else if (config.responseKey && config.responseKey.endsWith('s') && rawData[config.responseKey.slice(0, -1)] !== undefined) {
    data = rawData[config.responseKey.slice(0, -1)];
  }

  // 2. Unwrap paginated wrapper ({ results: [...] }) or System B /dropdown/ wrapper ({ data: [...] })
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    if (Array.isArray(data.results)) {
      data = data.results;
    } else if (Array.isArray(data.data)) {
      data = data.data;
    } else if (data.data && typeof data.data === 'object' && Array.isArray(data.data.results)) {
      data = data.data.results;
    }
  }

  // 2b. Defensively unwrap legacy 2D object arrays (e.g. companies: [[{ id, company_name }]]),
  // while leaving Django 2-tuple choices ([['DRAFT', 'Draft'], ...]) untouched.
  if (
    Array.isArray(data) &&
    data.length === 1 &&
    Array.isArray(data[0]) &&
    (data[0].length === 0 || (typeof data[0][0] === 'object' && data[0][0] !== null && !Array.isArray(data[0][0])))
  ) {
    data = data[0];
  }

  // 3. If it's a key-value dictionary (e.g. { draft: "Draft", approved: "Approved" } or { increment: "INCREMENT" })
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    return Object.entries(data).map(([key, val]) => ({
      value: String(key),
      label: resolveLabel(val, key, { key, val }),
      raw: { key, val },
    }));
  }

  // 4. If it's an array of items
  if (Array.isArray(data)) {
    const { valueKey = 'id', labelKey = 'name' } = config;

    return data.map((item) => {
      let value = '';
      if (typeof valueKey === 'function') {
        value = valueKey(item);
      } else if (Array.isArray(item)) {
        value = item[0] ?? '';
      } else if (item && typeof item === 'object' && item[valueKey] !== undefined) {
        value = item[valueKey];
      } else if (item && typeof item === 'object') {
        value = item.value ?? item.id ?? item.pk ?? '';
      } else {
        value = item;
      }

      let label = '';
      if (typeof labelKey === 'function') {
        label = labelKey(item);
      } else if (Array.isArray(item)) {
        label = item[1] ?? item[0] ?? '';
      } else if (item && typeof item === 'object' && item[labelKey] !== undefined) {
        label = item[labelKey];
      } else if (item && typeof item === 'object') {
        label = item.label ?? item.company_name ?? item.name ?? item.title ?? String(value);
      } else {
        label = String(item ?? value);
      }

      return {
        value: String(value ?? ''),
        label: resolveLabel(label, value, item),
        raw: item,
      };
    });
  }

  return [];
}

export default DROPDOWN_REGISTRY;
