/**
 * The Nexora User Guide: one book, in the order a company actually uses Nexora.
 *
 * This is the spine of the user manual. The PDF builder
 * (scripts/guidance-manual) walks it top to bottom: every part becomes a
 * divider page with its workflow drawn as a chain, every chapter is the page
 * guide registered under that key. A chapter whose guide is not written yet
 * still holds its place -- it shows on the part's chain as "coming in a later
 * edition" -- so adding a guide never re-orders the book, it fills a gap.
 *
 * The in-app panel reads it too, to tell the user where the page sits in the
 * workflow and what comes next.
 *
 * Rules (enforced by src/__tests__/guidance.test.js):
 *  - every chapter key is a MENU_ITEMS key (or `<menuKey>/<view>`);
 *  - a key appears once in the whole book;
 *  - every registered guide appears in the book -- a guide with no place in
 *    the workflow is a guide nobody reads in order.
 *
 * Order is the workflow, not the menu: a step comes after the steps whose
 * data it needs (a company before its locations, salary components before
 * salary structures, structures before employees are paid).
 */

/**
 * @typedef {Object} BookPart
 * @property {string} id
 * @property {string} short   - one or two words, for the cover's journey map
 * @property {string} title
 * @property {string} summary - where this part sits in the workflow, for its divider page
 * @property {string} color   - the part's accent on dividers and in the panel
 * @property {string[]} chapters - guide keys, in workflow order
 */

export const BOOK = {
  title: 'Nexora User Guide',
  subtitle: 'Every workflow, in the order you will use it',
  /** @type {BookPart[]} */
  parts: [
    {
      id: 'organisation',
      short: 'Organisation',
      title: 'Set up your organisation',
      summary:
        'This is the foundation for both HR and ERP. Everything in Nexora belongs to a company: describe your companies, where they operate and how they are organised before adding anyone. Companies and locations are sent to ERP automatically.',
      color: '#4f46e5',
      chapters: [
        'industry',
        'company-group',
        'company-group/detail',
        'company',
        'company/detail',
        'company-location',
        'company-location/detail',
        'company-department-type',
        'company-department',
        'company-department/detail',
        'designation',
        'designation/detail',
        'employee-id-settings',
        'employee-id-settings/detail',
        'company-relationship',
        'company-relationship/detail',
      ],
    },
    {
      id: 'access',
      short: 'Access',
      title: 'Decide who can do what',
      summary:
        'Roles, permissions and approval chains decide what each person sees and who signs off on what. Set them before people start working in the system.',
      color: '#0891b2',
      chapters: ['role-management', 'default-permissions', 'employee-permissions', 'erp-signatory-engine', 'erp-signatory-engine/detail', 'settings'],
    },
    {
      id: 'pay-foundations',
      short: 'Pay setup',
      title: 'Define how people are paid',
      summary:
        'Salary grades, allowances, deductions and structures are the building blocks of every payslip. Payroll settings, pay periods and tax rules decide how a run is calculated.',
      color: '#059669',
      chapters: [
        'salary-grade',
        'salary-allowance-type',
        'salary-deduction-type',
        'salary-structures',
        'salary-structures/detail',
        'bonus-types',
        'payroll-settings',
        'pay-period',
        'tax-management',
      ],
    },
    {
      id: 'people',
      short: 'People',
      title: 'Bring your people in',
      summary:
        'Add employees, give them a salary structure, allowances and deductions, place them in the reporting hierarchy and produce their documents.',
      color: '#d97706',
      chapters: [
        'add-employee',
        'employee',
        'employee/detail',
        'employee-salary-structures',
        'employee-salary-structures/detail',
        'employee-allowances',
        'employee-allowances/detail',
        'employee-deductions',
        'employee-deductions/detail',
        'employee-hierarchy',
        'employee-working-location-transfer-request',
        'employee-working-location-transfer-request/detail',
        'employee-working-location-transfer-management',
        'employee-working-location-transfer-management/detail',
        'generate-documents',
        'employee-reports',
      ],
    },
    {
      id: 'time',
      short: 'Time & leave',
      title: 'Track time, attendance and leave',
      summary:
        'Shifts and holidays define the working calendar; attendance, overtime and leave record what actually happened. Payroll reads all of it.',
      color: '#7c3aed',
      chapters: [
        'attendance-settings',
        'workshifts',
        'workshifts/detail',
        'holiday',
        'overtime',
        'overtime/detail',
        'record-attendance',
        'manual-attendance',
        'attendance-regularization-request',
        'attendance-regularization-request/detail',
        'attendance-regularization',
        'attendance-regularization/detail',
        'attendance-reports',
        'leave-policy',
        'leave-policy/detail',
        'leave-signatory-layers',
        'leave-signatory-layers/detail',
        'leave-balance',
        'leave-balance/detail',
        'my-leave-requests',
        'my-leave-requests/detail',
        'employee-leave-management',
        'employee-leave-management/detail',
        'employee-encashment',
        'employee-encashment/detail',
        'hr-encashment',
        'hr-encashment/detail',
        'leave-reports',
      ],
    },
    {
      id: 'benefits',
      short: 'Benefits',
      title: 'Benefits, loans and advances',
      summary:
        'Meals, loans, salary advances, early payouts and investments: things employees ask for during the month that payroll later settles.',
      color: '#db2777',
      chapters: [
        'mess-fooding-config',
        'mess-fooding-management',
        'mess-fooding-management/detail',
        'loan-settings',
        'loan-types',
        'loan-types/detail',
        'loan-calculator',
        'my-loans',
        'my-loans/detail',
        'loan-management',
        'loan-management/detail',
        'loan-repayments',
        'loan-reports',
        'salary-advance-settings',
        'my-advances',
        'my-advances/detail',
        'salary-advance-management',
        'salary-advance-management/detail',
        'salary-advance-reports',
        'payroll-payment-collection-settings',
        'my-payroll-payment-collection',
        'my-payroll-payment-collection/detail',
        'employee-payroll-payment-collection-request',
        'employee-payroll-payment-collection-request/detail',
        'emergency-advance-payout',
        'emergency-advance-payout/detail',
        'employee-investment-request',
        'employee-investment-request/detail',
        'employee-investment-management',
        'employee-investment-management/detail',
      ],
    },
    {
      id: 'payroll',
      short: 'Payroll',
      title: 'Run payroll',
      summary:
        'Calculate the month, review and approve it, pay it out and send the bank its advice. Everything in the parts before this one feeds the run.',
      color: '#16a34a',
      chapters: [
        'payroll-run-management',
        'payroll-record-management',
        'bonus-records',
        'bonus-records/detail',
        'payroll-disbursement',
        'bank-advice',
        'payroll-reports',
      ],
    },
    {
      id: 'career',
      short: 'Career',
      title: 'Grow and part ways',
      summary: 'Promotions, appraisals and salary increments through their approval chain, and resignations and terminations through to final settlement.',
      color: '#ea580c',
      chapters: [
        'company-salary-appraisal-settings',
        'company-salary-appraisal-settings/detail',
        'auto-created-appraisals',
        'auto-created-appraisals/detail',
        'employee-salary-increment-request',
        'employee-salary-increment-request/detail',
        'employee-salary-increment-management',
        'employee-salary-increment-management/detail',
        'hr-salary-appraisal',
        'hr-salary-appraisal/detail',
        'company-resignation-policy-settings',
        'company-resignation-policy-settings/detail',
        'company-termination-policy-settings',
        'company-termination-policy-settings/detail',
        'employee-resignation-request',
        'employee-resignation-request/detail',
        'employee-resignation-management',
        'employee-resignation-management/detail',
        'employee-termination-management',
        'employee-termination-management/detail',
      ],
    },
    {
      id: 'accounting-setup',
      short: 'Accounts setup',
      title: 'Set up accounting',
      summary:
        'The chart of accounts, voucher types, banks and cash, and the mappings that let payroll, procurement and inventory post their journals automatically.',
      color: '#0f766e',
      chapters: [
        'accounting-configuration',
        'chart-of-accounts',
        'voucher-type-management',
        'bank-management',
        'cash-management',
        'payroll-accounting',
        'procurement-accounting-config',
        'adjustment-reason-accounts',
      ],
    },
    {
      id: 'projects',
      short: 'Projects',
      title: 'Plan and run projects',
      summary:
        'Define work types and the breakdown structure, create projects with their BOQ and budget, then plan, resource and bill the work.',
      color: '#2563eb',
      chapters: [
        'work-type',
        'work-type/detail',
        'work-breakdown',
        'work-breakdown/detail',
        'project-types',
        'project-types/detail',
        'project',
        'project/detail',
        'project-works',
        'project-signatory',
        'boq-management',
        'boq-management/detail',
        'boq-items',
        'budget-management',
        'budget-management/detail',
        'budget-items',
        'pf-dashboard',
        'planning-program',
        'planning-portfolio',
        'planning-calendar',
        'resource-planning',
        'resource-team',
        'resource-allocation',
        'construction-and-wip',
        'construction-billing',
        'planning-wip',
        'project-reports',
        'project-financial-reports',
        'pf-reports',
      ],
    },
    {
      id: 'procurement',
      short: 'Buying',
      title: 'Request and buy',
      summary:
        'From a site requisition to a purchase order and the vendor’s bill: vendors, requisitions, quotations, comparison and ordering.',
      color: '#9333ea',
      chapters: [
        'vendor-types',
        'vendors',
        'vendors/detail',
        'terms-and-conditions',
        'requisition-list',
        'requisition-list/detail',
        'daily-site-requisitions',
        'requisition-summarizer',
        'approved-requisitions',
        'raised-requisitions-for-purchase',
        'request-for-quotation',
        'supplier-quotation',
        'comparative-statement',
        'purchase-order',
        'vendor-bill',
        'vendor-adjustment',
        'requisition-reports',
        'procurement-reports',
      ],
    },
    {
      id: 'stock',
      short: 'Stock & assets',
      title: 'Manage stock and assets',
      summary:
        'Items, warehouses and the movement of stock from receipt to issue; then the company’s assets, who has them and how they are maintained.',
      color: '#b45309',
      chapters: [
        'unit-of-measurement',
        'uom-conversion',
        'item-category',
        'item-sub-category',
        'item',
        'warehouse-management',
        'opening-stock',
        'manage-meterials-received',
        'qc-inspection',
        'stock-management',
        'stock-adjustment',
        'material-issue',
        'stock-transfer',
        'inventory-reports',
        'inventory-gl-reconciliation',
        'asset-category',
        'asset-category/detail',
        'asset-sub-category',
        'asset-sub-category/detail',
        'asset-subcategory-signatory',
        'asset-subcategory-signatory/detail',
        'asset',
        'asset/detail',
        'my-asset-requests',
        'my-asset-requests/detail',
        'all-asset-requests',
        'all-asset-requests/detail',
        'asset-assignment',
        'asset-assignment/detail',
        'my-asset-return-requests',
        'my-asset-return-requests/detail',
        'all-asset-return-requests',
        'all-asset-return-requests/detail',
        'asset-meter-reading',
        'asset-meter-reading/detail',
        'asset-fuel-log',
        'asset-fuel-log/detail',
        'asset-work-log',
        'asset-work-log/detail',
        'asset-maintenance-plan',
        'asset-maintenance-plan/detail',
      ],
    },
    {
      id: 'sales-production',
      short: 'Sales & plant',
      title: 'Sell and manufacture',
      summary: 'Sales orders, deliveries, invoicing, receivables, and manufacturing orders, WIP, and plant costing reports.',
      color: '#e11d48',
      chapters: ['sales-reports', 'production-reports'],
    },
    {
      id: 'money',
      short: 'Money',
      title: 'Pay, receive and reconcile',
      summary: 'Vouchers, payments, receipts, cheques and bank reconciliation — and the reports that close the books.',
      color: '#0d9488',
      chapters: [
        'voucher-management',
        'payment-management',
        'receipt-management',
        'cheque-management',
        'electronic-banking',
        'bank-reconciliation',
        'accounting-reports',
      ],
    },
    {
      id: 'insight',
      short: 'Insight',
      title: 'Watch the business',
      summary: 'Dashboards and approval reports that show how everything above is going.',
      color: '#475569',
      chapters: [
        'analytics',
        'hr-analytics',
        'payroll-analytics',
        'project-analytics',
        'finance-analytics',
        'procurement-analytics',
        'inventory-analytics',
        'requisition-analytics',
        'approval-reports',
      ],
    },
  ],
}

/** Where a key sits in the book: its part, its step number in that part, and its neighbours. */
export function workflowPosition(key, book = BOOK) {
  const all = book.parts.flatMap((part) => part.chapters.map((k) => ({ key: k, part })))
  const i = all.findIndex((c) => c.key === key)
  if (i < 0) return null
  const { part } = all[i]
  return {
    part,
    partNumber: book.parts.indexOf(part) + 1,
    step: part.chapters.indexOf(key) + 1,
    steps: part.chapters.length,
    previous: all[i - 1]?.key || null,
    next: all[i + 1]?.key || null,
  }
}
