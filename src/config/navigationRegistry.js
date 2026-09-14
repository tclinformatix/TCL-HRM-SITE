// src/config/navigationRegistry.js
import { MENU_ITEMS } from '@/assets/data/menu-items';
export { PUBLIC_FEATURES, isPublicFeature } from '@/assets/data/publicFeatures';
import { isPublicFeature } from '@/assets/data/publicFeatures';


/**
 * Comprehensive list of internal page tabs across ERP & HRM modules for global search.
 * Single Source of Truth for sub-tabs and searchable deep-links.
 */
export const SUPPLEMENTARY_ITEMS = [
  // ==========================================
  // ---------- ACCOUNTING MODULE TABS ----------
  // ==========================================
  {
    key: 'tab-module-gl-wiring',
    label: 'Module GL Wiring',
    url: '/accounting/accounting-configuration?step=module-gl',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Module GL Wiring'],
    icon: 'solar:link-circle-broken',
    searchTerms: 'gl wiring module gl wiring procurement treasury assets general ledger default accounts journals gr-ir ap purchase accounts tax vat accounts'
  },
  {
    key: 'tab-procurement-gl',
    label: 'Procurement GL Wiring',
    url: '/accounting/accounting-configuration?step=module-gl',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Module GL Wiring', 'Procurement'],
    icon: 'solar:link-circle-broken',
    searchTerms: 'procurement gl wiring gr-ir goods received not invoiced purchase returns rejected goods vendor bill'
  },
  {
    key: 'tab-treasury-gl',
    label: 'Treasury GL Wiring',
    url: '/accounting/accounting-configuration?step=module-gl',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Module GL Wiring', 'Treasury'],
    icon: 'solar:link-circle-broken',
    searchTerms: 'treasury gl wiring bank cash transfer settlement payment receipt journal accounts'
  },
  {
    key: 'tab-assets-gl',
    label: 'Assets GL Wiring',
    url: '/accounting/accounting-configuration?step=module-gl',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Module GL Wiring', 'Assets'],
    icon: 'solar:link-circle-broken',
    searchTerms: 'assets gl wiring fixed assets depreciation accumulated depreciation asset disposal'
  },
  {
    key: 'tab-cost-centers',
    label: 'Cost Centers Setup',
    url: '/accounting/accounting-configuration?step=cost-centers',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Cost Centers'],
    icon: 'solar:pie-chart-2-broken',
    searchTerms: 'cost center cost centers cc type short name project tagging profit center accounting setup'
  },
  {
    key: 'tab-tax-codes',
    label: 'Tax Codes & VAT',
    url: '/accounting/accounting-configuration?step=tax-code',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Tax Codes'],
    icon: 'solar:tag-price-broken',
    searchTerms: 'tax codes tax code vat ait withholding rate gl account tax type input vat'
  },
  {
    key: 'tab-subledger-policy',
    label: 'Sub-ledger Policies',
    url: '/accounting/accounting-configuration?step=subledger-policy',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Sub-ledger Policies'],
    icon: 'solar:shield-check-broken',
    searchTerms: 'subledger policy sub-ledger policies control accounts ap supplier ar customer tagging rules'
  },
  {
    key: 'tab-subsidiary-entities',
    label: 'Subsidiary Entities',
    url: '/accounting/accounting-configuration?step=subsidiary-entity',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Subsidiary Entities'],
    icon: 'solar:users-group-rounded-broken',
    searchTerms: 'subsidiary entities suppliers customers registry gl line tagging'
  },
  {
    key: 'tab-currency-setup',
    label: 'Currency Setup',
    url: '/accounting/accounting-configuration?step=currency',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Currency'],
    icon: 'solar:dollar-broken',
    searchTerms: 'currency functional base foreign currencies exchange symbol code'
  },
  {
    key: 'tab-fx-rates',
    label: 'FX Exchange Rates',
    url: '/accounting/accounting-configuration?step=fxrate',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'FX Rates'],
    icon: 'solar:card-transfer-broken',
    searchTerms: 'fx rates exchange rates foreign currency conversion multi-currency'
  },
  {
    key: 'tab-fiscal-year',
    label: 'Fiscal Year Setup',
    url: '/accounting/accounting-configuration?step=fiscalyear',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Fiscal Year'],
    icon: 'solar:calendar-broken',
    searchTerms: 'fiscal year financial year active year accounting calendar'
  },
  {
    key: 'tab-fiscal-periods',
    label: 'Fiscal Periods',
    url: '/accounting/accounting-configuration?step=fiscalperiod',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-configuration',
    breadcrumbs: ['Accounting', 'Accounting Configuration', 'Fiscal Periods'],
    icon: 'solar:calendar-date-broken',
    searchTerms: 'fiscal periods monthly quarterly periods open closed posting periods'
  },

  // Payroll Accounting Config Tabs
  {
    key: 'tab-payroll-accounts',
    label: 'Payroll Accounts Setup',
    url: '/accounting/payroll-accounting-config?tab=accounts',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'payroll-accounting',
    breadcrumbs: ['Accounting', 'Payroll Accounting', 'Accounts'],
    icon: 'solar:wallet-money-broken',
    searchTerms: 'payroll accounting accounts basic salary expense overtime bonus payable tax'
  },
  {
    key: 'tab-payroll-components',
    label: 'Component Accounts Mapping',
    url: '/accounting/payroll-accounting-config?tab=components',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'payroll-accounting',
    breadcrumbs: ['Accounting', 'Payroll Accounting', 'Component Accounts'],
    icon: 'solar:checklist-minimalistic-broken',
    searchTerms: 'payroll components component accounts allowances deductions mapping gl'
  },
  {
    key: 'tab-payroll-locations',
    label: 'Location Cost Centres Mapping',
    url: '/accounting/payroll-accounting-config?tab=locations',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'payroll-accounting',
    breadcrumbs: ['Accounting', 'Payroll Accounting', 'Location Cost Centres'],
    icon: 'solar:map-point-broken',
    searchTerms: 'payroll locations location cost centers mapping branch site cost centers'
  },

  // Bank Management Tabs
  {
    key: 'tab-bank-list',
    label: 'Banks Directory',
    url: '/accounting/bank-management?tab=banks',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'bank-management',
    breadcrumbs: ['Accounting', 'Bank Management', 'Banks'],
    icon: 'solar:buildings-2-broken',
    searchTerms: 'banks bank directory branch swift routing bank list'
  },
  {
    key: 'tab-bank-accounts',
    label: 'Bank Accounts',
    url: '/accounting/bank-management?tab=accounts',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'bank-management',
    breadcrumbs: ['Accounting', 'Bank Management', 'Bank Accounts'],
    icon: 'solar:card-broken',
    searchTerms: 'bank accounts account number iban gl ledger currency balance active accounts'
  },

  // Cheque Management Tabs
  {
    key: 'tab-cheque-register',
    label: 'Cheque Register',
    url: '/accounting/cheque-management?tab=register',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'cheque-management',
    breadcrumbs: ['Accounting', 'Cheque Management', 'Cheque Register'],
    icon: 'solar:bill-list-broken',
    searchTerms: 'cheque register checks check status issued cleared cancelled bounced'
  },
  {
    key: 'tab-pdc-register',
    label: 'PDC Register (Post-Dated Cheques)',
    url: '/accounting/cheque-management?tab=pdc',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'cheque-management',
    breadcrumbs: ['Accounting', 'Cheque Management', 'PDC Register'],
    icon: 'solar:calendar-mark-broken',
    searchTerms: 'pdc register post dated cheques maturity date pending cheques deposit'
  },
  {
    key: 'tab-cheque-books',
    label: 'Cheque Books',
    url: '/accounting/cheque-management?tab=books',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'cheque-management',
    breadcrumbs: ['Accounting', 'Cheque Management', 'Cheque Books'],
    icon: 'solar:notebook-broken',
    searchTerms: 'cheque books checkbook leaves series starting ending leaf bank book'
  },
  {
    key: 'tab-deposit-slips',
    label: 'Deposit Slips',
    url: '/accounting/cheque-management?tab=slips',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'cheque-management',
    breadcrumbs: ['Accounting', 'Cheque Management', 'Deposit Slips'],
    icon: 'solar:bill-check-broken',
    searchTerms: 'deposit slips bank deposit banking receipts pay in slip'
  },
  {
    key: 'tab-cheque-templates',
    label: 'Cheque Print Templates',
    url: '/accounting/cheque-management?tab=templates',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'cheque-management',
    breadcrumbs: ['Accounting', 'Cheque Management', 'Print Templates'],
    icon: 'solar:ruler-pen-broken',
    searchTerms: 'cheque print templates layout printing coordinates bank payee dimensions'
  },

  // Bank Reconciliation Tabs
  {
    key: 'tab-reconcile-entry',
    label: 'Manual Reconcile Entry',
    url: '/accounting/bank-reconciliation?tab=manual',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'bank-reconciliation',
    breadcrumbs: ['Accounting', 'Bank Reconciliation', 'Reconcile Entry'],
    icon: 'solar:checklist-broken',
    searchTerms: 'reconcile entry manual reconciliation match statement transaction voucher gl'
  },
  {
    key: 'tab-bank-statements',
    label: 'Bank Statements',
    url: '/accounting/bank-reconciliation?tab=statements',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'bank-reconciliation',
    breadcrumbs: ['Accounting', 'Bank Reconciliation', 'Bank Statements'],
    icon: 'solar:document-text-broken',
    searchTerms: 'bank statements statement upload lines debit credit statement balance'
  },
  {
    key: 'tab-reconciliations-history',
    label: 'Reconciliation Batches & History',
    url: '/accounting/bank-reconciliation?tab=recons',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'bank-reconciliation',
    breadcrumbs: ['Accounting', 'Bank Reconciliation', 'Reconciliations'],
    icon: 'solar:checklist-minimalistic-broken',
    searchTerms: 'reconciliations history batches matched transactions variance reconciled statements'
  },

  // Accounting Reports Hub & Explorers
  {
    key: 'tab-account-movement-explorer',
    label: 'Account Movement Explorer',
    url: '/accounting/accounting-reports?report=explorer-account-movement',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-reports',
    breadcrumbs: ['Accounting', 'Accounting Reports', 'Account Movement Explorer'],
    icon: 'solar:magnifer-zoom-in-broken',
    searchTerms: 'account movement explorer drill down balance journal lines voucher ledger detail'
  },
  {
    key: 'tab-report-general-ledger',
    label: 'General Ledger Report',
    url: '/accounting/accounting-reports?report=general-ledger',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-reports',
    breadcrumbs: ['Accounting', 'Accounting Reports', 'General Ledger'],
    icon: 'solar:document-text-broken',
    searchTerms: 'general ledger report gl transactions debit credit balance account ledger journal'
  },
  {
    key: 'tab-report-trial-balance',
    label: 'Trial Balance Report',
    url: '/accounting/accounting-reports?report=trial-balance',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-reports',
    breadcrumbs: ['Accounting', 'Accounting Reports', 'Trial Balance'],
    icon: 'solar:chart-square-broken',
    searchTerms: 'trial balance report tb debit credit net balance accounting summary'
  },
  {
    key: 'tab-report-balance-sheet',
    label: 'Balance Sheet Report',
    url: '/accounting/accounting-reports?report=balance-sheet',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-reports',
    breadcrumbs: ['Accounting', 'Accounting Reports', 'Balance Sheet'],
    icon: 'solar:chart-2-broken',
    searchTerms: 'balance sheet assets liabilities equity financial position statement'
  },
  {
    key: 'tab-report-pnl',
    label: 'Profit & Loss Statement (P&L)',
    url: '/accounting/accounting-reports?report=profit-and-loss',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-reports',
    breadcrumbs: ['Accounting', 'Accounting Reports', 'Profit & Loss'],
    icon: 'solar:graph-up-broken',
    searchTerms: 'profit and loss income statement pnl revenue expenses net profit margin'
  },
  {
    key: 'tab-report-cash-flow',
    label: 'Cash Flow Statement',
    url: '/accounting/accounting-reports?report=cash-flow',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-reports',
    breadcrumbs: ['Accounting', 'Accounting Reports', 'Cash Flow'],
    icon: 'solar:dollar-broken',
    searchTerms: 'cash flow statement operating investing financing net cash inflows outflows'
  },
  {
    key: 'tab-report-ap-aging',
    label: 'Accounts Payable (AP) Aging',
    url: '/accounting/accounting-reports?report=ap-aging',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-reports',
    breadcrumbs: ['Accounting', 'Accounting Reports', 'AP Aging'],
    icon: 'solar:clock-square-broken',
    searchTerms: 'accounts payable ap aging vendor bills outstanding due 30 60 90 days overdue'
  },
  {
    key: 'tab-report-vendor-statement',
    label: 'Vendor Statement',
    url: '/accounting/accounting-reports?report=vendor-statement',
    module: 'Accounting',
    moduleKey: 'accounting',
    parentKey: 'accounting-reports',
    breadcrumbs: ['Accounting', 'Accounting Reports', 'Vendor Statement'],
    icon: 'solar:bill-broken',
    searchTerms: 'vendor statement supplier statement invoices bills payments balance due'
  },

  // ====================================================
  // ---------- INVENTORY MANAGEMENT MODULE TABS ----------
  // ====================================================
  {
    key: 'tab-inv-gl-live',
    label: 'Live Position (Inventory GL)',
    url: '/inventory-management/gl-reconciliation?tab=preview',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'inventory-gl-reconciliation',
    breadcrumbs: ['Inventory Management', 'GL Reconciliation', 'Live Position'],
    icon: 'solar:chart-square-broken',
    searchTerms: 'live position inventory gl reconciliation subledger variance warehouse valuation'
  },
  {
    key: 'tab-inv-gl-batches',
    label: 'Reconciliation Batches',
    url: '/inventory-management/gl-reconciliation?tab=reconciliations',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'inventory-gl-reconciliation',
    breadcrumbs: ['Inventory Management', 'GL Reconciliation', 'Reconciliations'],
    icon: 'solar:clipboard-check-broken',
    searchTerms: 'reconciliation batches inventory gl reconciliations history discrepancy'
  },
  {
    key: 'tab-inv-gl-control-accounts',
    label: 'Control Accounts (Inventory)',
    url: '/inventory-management/gl-reconciliation?tab=control-accounts',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'inventory-gl-reconciliation',
    breadcrumbs: ['Inventory Management', 'GL Reconciliation', 'Control Accounts'],
    icon: 'solar:wallet-money-broken',
    searchTerms: 'control accounts inventory gl mapping valuation gr-ir variance accounts'
  },
  {
    key: 'tab-stock-balance',
    label: 'Warehouse Stock Balance',
    url: '/inventory-management/stock-management?tab=balance',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'stock-management',
    breadcrumbs: ['Inventory Management', 'Stock Management', 'Warehouse Stock Balance'],
    icon: 'solar:box-minimalistic-broken',
    searchTerms: 'warehouse stock balance inventory quantity on hand available reserved allocated'
  },
  {
    key: 'tab-stock-ledger',
    label: 'Stock Ledger (Inventory)',
    url: '/inventory-management/stock-management?tab=ledger',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'stock-management',
    breadcrumbs: ['Inventory Management', 'Stock Management', 'Stock Ledger'],
    icon: 'solar:clipboard-list-broken',
    searchTerms: 'stock ledger movement history in out transfer adjustment grn issue balance'
  },
  {
    key: 'tab-stock-analytics',
    label: 'Stock Analytics & Valuation',
    url: '/inventory-management/stock-management?tab=analytics',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'stock-management',
    breadcrumbs: ['Inventory Management', 'Stock Management', 'Stock Analytics'],
    icon: 'solar:pie-chart-broken',
    searchTerms: 'stock analytics valuation aging abc classification fast moving slow moving'
  },
  {
    key: 'tab-stock-adjustment-records',
    label: 'Stock Adjustments',
    url: '/inventory-management/stock-adjustment?tab=adjustment',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'stock-adjustment',
    breadcrumbs: ['Inventory Management', 'Stock Adjustment', 'Stock Adjustments'],
    icon: 'solar:refresh-circle-broken',
    searchTerms: 'stock adjustments variance write off write in loss damage correction'
  },
  {
    key: 'tab-physical-count',
    label: 'Physical Count (Stock Audit)',
    url: '/inventory-management/stock-adjustment?tab=physical-count',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'stock-adjustment',
    breadcrumbs: ['Inventory Management', 'Stock Adjustment', 'Physical Count'],
    icon: 'solar:clipboard-check-broken',
    searchTerms: 'physical count stock audit cycle count verification warehouse inventory tally'
  },
  {
    key: 'tab-qc-inspection-list',
    label: 'QC Inspection List',
    url: '/inventory-management/qc-inspection?tab=qc',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'qc-inspection',
    breadcrumbs: ['Inventory Management', 'Quality Control', 'QC Inspection'],
    icon: 'solar:checklist-broken',
    searchTerms: 'qc inspection quality control inspect passed rejected grn materials received'
  },
  {
    key: 'tab-debit-note',
    label: 'Debit Notes (QC Rejections)',
    url: '/inventory-management/qc-inspection?tab=debit-note',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'qc-inspection',
    breadcrumbs: ['Inventory Management', 'Quality Control', 'Debit Note'],
    icon: 'solar:document-text-broken',
    searchTerms: 'debit note supplier return rejected goods damage vendor debit memo'
  },
  {
    key: 'tab-exp-stock-ledger',
    label: 'Stock Ledger Explorer',
    url: '/inventory-management/inventory-reports?report=explorer-ledger',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'inventory-reports',
    breadcrumbs: ['Inventory Management', 'Inventory Reports', 'Stock Ledger Explorer'],
    icon: 'solar:magnifer-zoom-in-broken',
    searchTerms: 'stock ledger explorer interactive movement running balance items warehouses'
  },
  {
    key: 'tab-exp-valuation',
    label: 'Valuation Explorer',
    url: '/inventory-management/inventory-reports?report=explorer-valuation',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'inventory-reports',
    breadcrumbs: ['Inventory Management', 'Inventory Reports', 'Valuation Explorer'],
    icon: 'solar:chart-square-broken',
    searchTerms: 'valuation explorer on hand stock value rollups category warehouse'
  },
  {
    key: 'tab-exp-gl-recon',
    label: 'GL Reconciliation Explorer',
    url: '/inventory-management/inventory-reports?report=explorer-gl-recon',
    module: 'Inventory Management',
    moduleKey: 'inventory-management',
    parentKey: 'inventory-reports',
    breadcrumbs: ['Inventory Management', 'Inventory Reports', 'GL Reconciliation Explorer'],
    icon: 'solar:wallet-money-broken',
    searchTerms: 'gl reconciliation explorer subledger general ledger variance'
  },

  // ====================================================
  // ---------- REQUISITION MANAGEMENT MODULE TABS -------
  // ====================================================
  {
    key: 'tab-top-sheet',
    label: 'Top Sheet (Requisition Summarizer)',
    url: '/requisition-management/requisition-summarizer?tab=top-sheet',
    module: 'Requisition Management',
    moduleKey: 'requisition-management',
    parentKey: 'requisition-summarizer',
    breadcrumbs: ['Requisition Management', 'Requisition Summarizer', 'Top Sheet'],
    icon: 'solar:layers-minimalistic-broken',
    searchTerms: 'top sheet requisition summarizer summary daily purchase allocation'
  },
  {
    key: 'tab-daily-site-requisitions',
    label: 'Daily Site Requisitions',
    url: '/requisition-management/requisition-summarizer?tab=daily-site-requisitions',
    module: 'Requisition Management',
    moduleKey: 'requisition-management',
    parentKey: 'requisition-summarizer',
    breadcrumbs: ['Requisition Management', 'Requisition Summarizer', 'Daily Site Requisitions'],
    icon: 'solar:clipboard-list-broken',
    searchTerms: 'daily site requisitions site materials demand items project requisition'
  },

  // ====================================================
  // ---------- PLANNING & FORECASTING MODULE TABS ------
  // ====================================================
  {
    key: 'tab-structure-hierarchy',
    label: 'Portfolio Hierarchy',
    url: '/planning-forecasting/structure?tab=hierarchy',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'planning-portfolio',
    breadcrumbs: ['Planning & Forecasting', 'Portfolios & Programs', 'Hierarchy'],
    icon: 'solar:siderbar-broken',
    searchTerms: 'portfolio hierarchy programs structure tree organization projects'
  },
  {
    key: 'tab-structure-goals',
    label: 'Strategic Goals',
    url: '/planning-forecasting/structure?tab=goals',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'planning-portfolio',
    breadcrumbs: ['Planning & Forecasting', 'Portfolios & Programs', 'Strategic Goals'],
    icon: 'solar:target-broken',
    searchTerms: 'strategic goals objectives portfolio targets milestones kpi'
  },
  {
    key: 'tab-structure-bu',
    label: 'Portfolio Business Units',
    url: '/planning-forecasting/structure?tab=business-units',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'planning-portfolio',
    breadcrumbs: ['Planning & Forecasting', 'Portfolios & Programs', 'Business Units'],
    icon: 'solar:buildings-3-broken',
    searchTerms: 'portfolio business units bu division corporate entities structure'
  },
  {
    key: 'tab-structure-categories',
    label: 'Portfolio Categories',
    url: '/planning-forecasting/structure?tab=categories',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'planning-portfolio',
    breadcrumbs: ['Planning & Forecasting', 'Portfolios & Programs', 'Categories'],
    icon: 'solar:widget-broken',
    searchTerms: 'portfolio categories project classification grouping tags sectors'
  },
  {
    key: 'tab-structure-templates',
    label: 'Portfolio Templates',
    url: '/planning-forecasting/structure?tab=templates',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'planning-portfolio',
    breadcrumbs: ['Planning & Forecasting', 'Portfolios & Programs', 'Templates'],
    icon: 'solar:copy-broken',
    searchTerms: 'portfolio templates project blueprints wbs standard plans'
  },
  {
    key: 'tab-construction-contracts',
    label: 'Construction Contracts',
    url: '/planning-forecasting/construction?tab=contracts',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Contracts'],
    icon: 'solar:document-broken',
    searchTerms: 'construction contracts client agreements contract value clauses terms'
  },
  {
    key: 'tab-construction-measurements',
    label: 'Construction Measurements',
    url: '/planning-forecasting/construction?tab=measurements',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Measurements'],
    icon: 'solar:ruler-pen-broken',
    searchTerms: 'construction measurements site survey quantity executed boq verification'
  },
  {
    key: 'tab-construction-billing',
    label: 'Construction Billing (IPC / RA)',
    url: '/planning-forecasting/construction?tab=billing',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Billing'],
    icon: 'solar:bill-list-broken',
    searchTerms: 'construction billing ipc ra interim payment certificate running accounts revrec vouchers'
  },
  {
    key: 'tab-construction-billing-ipc',
    label: 'Billing IPC',
    url: '/planning-forecasting/construction?tab=billing&sub_tab=ipc',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Billing', 'IPC'],
    icon: 'solar:bill-list-broken',
    searchTerms: 'billing ipc interim payment certificate construction billing invoices claim'
  },
  {
    key: 'tab-construction-billing-ra',
    label: 'Billing RA',
    url: '/planning-forecasting/construction?tab=billing&sub_tab=ra',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Billing', 'RA'],
    icon: 'solar:bill-check-broken',
    searchTerms: 'billing ra running accounts bills contractor progress claim'
  },
  {
    key: 'tab-construction-billing-revrec',
    label: 'Billing Revenue Recognition',
    url: '/planning-forecasting/construction?tab=billing&sub_tab=revrec',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Billing', 'RevRec'],
    icon: 'solar:graph-up-broken',
    searchTerms: 'revenue recognition revrec construction percentage completion earned revenue'
  },
  {
    key: 'tab-construction-billing-vouchers',
    label: 'Construction Vouchers',
    url: '/planning-forecasting/construction?tab=billing&sub_tab=vouchers',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Billing', 'Vouchers'],
    icon: 'solar:document-text-broken',
    searchTerms: 'construction vouchers accounting journal billing post vouchers'
  },
  {
    key: 'tab-construction-vo',
    label: 'Variation Orders (VO)',
    url: '/planning-forecasting/construction?tab=vo',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Variations'],
    icon: 'solar:diagram-up-broken',
    searchTerms: 'variation orders vo scope change addendum cost adjustment'
  },
  {
    key: 'tab-construction-subcontracts',
    label: 'Subcontracts',
    url: '/planning-forecasting/construction?tab=subcontracts',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Subcontracts'],
    icon: 'solar:users-group-rounded-broken',
    searchTerms: 'subcontracts packages work orders material reconciliation subcontractors'
  },
  {
    key: 'tab-construction-subcontract-packages',
    label: 'Subcontract Packages',
    url: '/planning-forecasting/construction?tab=subcontracts&sub_tab=packages',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Subcontracts', 'Packages'],
    icon: 'solar:box-minimalistic-broken',
    searchTerms: 'subcontract packages work packages trade packages scope awarding'
  },
  {
    key: 'tab-construction-subcontract-work-orders',
    label: 'Subcontract Work Orders',
    url: '/planning-forecasting/construction?tab=subcontracts&sub_tab=work-orders',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Subcontracts', 'Work Orders'],
    icon: 'solar:clipboard-check-broken',
    searchTerms: 'subcontract work orders wo contractor tasks assigned agreements'
  },
  {
    key: 'tab-construction-subcontract-materials',
    label: 'Subcontract Materials Reconciliation',
    url: '/planning-forecasting/construction?tab=subcontracts&sub_tab=material',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Subcontracts', 'Materials'],
    icon: 'solar:refresh-circle-broken',
    searchTerms: 'subcontract material reconciliation issued consumed wastage balance'
  },
  {
    key: 'tab-construction-site',
    label: 'Site Execution (DPR & Equipment)',
    url: '/planning-forecasting/construction?tab=site',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Site Execution'],
    icon: 'solar:buildings-2-broken',
    searchTerms: 'site execution dpr daily progress report equipment site reconciliation norms'
  },
  {
    key: 'tab-construction-site-dpr',
    label: 'Site Daily Progress (DPR)',
    url: '/planning-forecasting/construction?tab=site&sub_tab=dpr',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Site Execution', 'Daily Progress'],
    icon: 'solar:calendar-date-broken',
    searchTerms: 'dpr daily progress report site activity work logs manpower weather'
  },
  {
    key: 'tab-construction-site-equipment',
    label: 'Site Equipment & Heavy Machinery',
    url: '/planning-forecasting/construction?tab=site&sub_tab=equipment',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Site Execution', 'Equipment'],
    icon: 'solar:treadmill-round-broken',
    searchTerms: 'site equipment heavy machinery crane excavator fuel hours deployed'
  },
  {
    key: 'tab-construction-site-recon',
    label: 'Site Material Reconciliation',
    url: '/planning-forecasting/construction?tab=site&sub_tab=reconciliation',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'Site Execution', 'Reconciliation'],
    icon: 'solar:refresh-square-broken',
    searchTerms: 'site material reconciliation consumption cement steel aggregate loss'
  },
  {
    key: 'tab-construction-wip',
    label: 'Work in Progress (WIP)',
    url: '/planning-forecasting/construction?tab=wip',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'WIP'],
    icon: 'solar:wallet-money-broken',
    searchTerms: 'work in progress wip cost ledger wip relief wip report construction accounting'
  },
  {
    key: 'tab-construction-wip-ledger',
    label: 'WIP Cost Ledger',
    url: '/planning-forecasting/construction?tab=wip&sub_tab=ledger',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'WIP', 'Ledger'],
    icon: 'solar:clipboard-list-broken',
    searchTerms: 'wip cost ledger work in progress direct costs materials labor overheads'
  },
  {
    key: 'tab-construction-wip-relief',
    label: 'WIP Relief Calculation',
    url: '/planning-forecasting/construction?tab=wip&sub_tab=relief',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'WIP', 'Relief'],
    icon: 'solar:calculator-broken',
    searchTerms: 'wip relief cogs recognition transfer cost of goods sold completion'
  },
  {
    key: 'tab-construction-wip-report',
    label: 'WIP Summary Report',
    url: '/planning-forecasting/construction?tab=wip&sub_tab=report',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'construction-and-wip',
    breadcrumbs: ['Planning & Forecasting', 'Construction & WIP', 'WIP', 'Report'],
    icon: 'solar:document-text-broken',
    searchTerms: 'wip report summary accumulated wip billings cost variance margin'
  },
  {
    key: 'tab-resources-list',
    label: 'Resource Pool List',
    url: '/planning-forecasting/resources?tab=resources',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'resource-planning',
    breadcrumbs: ['Planning & Forecasting', 'Resource Pool', 'Resources'],
    icon: 'solar:users-group-rounded-broken',
    searchTerms: 'resource pool resources personnel staff manpower capacity rate'
  },
  {
    key: 'tab-resources-teams',
    label: 'Resource Teams',
    url: '/planning-forecasting/resources?tab=teams',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'resource-planning',
    breadcrumbs: ['Planning & Forecasting', 'Resource Pool', 'Teams'],
    icon: 'solar:users-group-two-rounded-broken',
    searchTerms: 'resource teams crews squads department teams leads members'
  },
  {
    key: 'tab-resources-skills',
    label: 'Resource Skills & Competencies',
    url: '/planning-forecasting/resources?tab=skills',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'resource-planning',
    breadcrumbs: ['Planning & Forecasting', 'Resource Pool', 'Skills'],
    icon: 'solar:medal-star-broken',
    searchTerms: 'resource skills certifications competencies trades capabilities'
  },
  {
    key: 'tab-resources-allocation',
    label: 'Resource Allocation',
    url: '/planning-forecasting/resources?tab=allocation',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'resource-planning',
    breadcrumbs: ['Planning & Forecasting', 'Resource Pool', 'Allocation'],
    icon: 'solar:fire-broken',
    searchTerms: 'resource allocation assignments project workload utilization schedule'
  },
  {
    key: 'tab-resources-optimiser',
    label: 'Resource Optimiser',
    url: '/planning-forecasting/resources?tab=optimiser',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'resource-planning',
    breadcrumbs: ['Planning & Forecasting', 'Resource Pool', 'Optimiser'],
    icon: 'solar:magic-stick-3-broken',
    searchTerms: 'resource optimiser leveling conflict resolution capacity planning ai allocation'
  },
  {
    key: 'tab-pf-cockpits',
    label: 'Portfolio Cockpits',
    url: '/planning-forecasting/analytics?tab=cockpits',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'pf-reports',
    breadcrumbs: ['Planning & Forecasting', 'Dashboards & Reports', 'Cockpits'],
    icon: 'solar:chart-square-broken',
    searchTerms: 'portfolio cockpits project health progress evm budget burn'
  },
  {
    key: 'tab-pf-reports',
    label: 'Planning Analytical Reports',
    url: '/planning-forecasting/analytics?tab=reports',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'pf-reports',
    breadcrumbs: ['Planning & Forecasting', 'Dashboards & Reports', 'Reports'],
    icon: 'solar:document-text-broken',
    searchTerms: 'planning analytical reports project statements variance forecast'
  },
  {
    key: 'tab-pf-ai',
    label: 'AI Project Insights',
    url: '/planning-forecasting/analytics?tab=ai',
    module: 'Planning & Forecasting',
    moduleKey: 'planning-forecasting',
    parentKey: 'pf-reports',
    breadcrumbs: ['Planning & Forecasting', 'Dashboards & Reports', 'AI Insights'],
    icon: 'solar:magic-stick-3-broken',
    searchTerms: 'ai insights project intelligence anomaly detection schedule slip forecast'
  },

  // ====================================================
  // ---------- ATTENDANCE MODULE TABS ------------------
  // ====================================================
  {
    key: 'tab-overtime-type',
    label: 'Overtime Types Setup',
    url: '/attendance/overtime?tab=overtime-type',
    module: 'Attendance',
    moduleKey: 'attendance',
    parentKey: 'overtime',
    breadcrumbs: ['Attendance', 'Overtime', 'Overtime Type'],
    icon: 'solar:settings-broken',
    searchTerms: 'overtime type overtime rate multiplier holiday weekend overtime'
  },
  {
    key: 'tab-overtime-record',
    label: 'Overtime Records',
    url: '/attendance/overtime?tab=overtime-record',
    module: 'Attendance',
    moduleKey: 'attendance',
    parentKey: 'overtime',
    breadcrumbs: ['Attendance', 'Overtime', 'Overtime Record'],
    icon: 'solar:clock-square-broken',
    searchTerms: 'overtime record employee overtime hours approved ot daily entries'
  },
  {
    key: 'tab-company-holiday',
    label: 'Company Holidays',
    url: '/attendance/holiday?tab=company-holiday',
    module: 'Attendance',
    moduleKey: 'attendance',
    parentKey: 'holiday',
    breadcrumbs: ['Attendance', 'Holiday', 'Company Holiday'],
    icon: 'solar:calendar-broken',
    searchTerms: 'company holiday public holidays calendar off days festival holiday'
  },
  {
    key: 'tab-employee-specific-holiday',
    label: 'Employee Specific Holidays',
    url: '/attendance/holiday?tab=employee-specific-holiday',
    module: 'Attendance',
    moduleKey: 'attendance',
    parentKey: 'holiday',
    breadcrumbs: ['Attendance', 'Holiday', 'Employee Specific Holiday'],
    icon: 'solar:user-broken',
    searchTerms: 'employee specific holiday individual off days custom holiday'
  },
  {
    key: 'tab-regularization-pending',
    label: 'Pending Regularization Requests',
    url: '/attendance/my-regularization-request?tab=pending',
    module: 'Attendance',
    moduleKey: 'attendance',
    parentKey: 'attendance-regularization-request',
    breadcrumbs: ['Attendance', 'My Regularization Request', 'Pending Requests'],
    icon: 'solar:clock-circle-broken',
    searchTerms: 'pending regularization requests punch miss checkin checkout correction'
  },
  {
    key: 'tab-regularization-history',
    label: 'Regularization Request History',
    url: '/attendance/my-regularization-request?tab=history',
    module: 'Attendance',
    moduleKey: 'attendance',
    parentKey: 'attendance-regularization-request',
    breadcrumbs: ['Attendance', 'My Regularization Request', 'History'],
    icon: 'solar:history-broken',
    searchTerms: 'regularization history past regularization approved rejected attendance fix'
  },
  {
    key: 'tab-regularization-create',
    label: 'Create Regularization Request',
    url: '/attendance/my-regularization-request?tab=create',
    module: 'Attendance',
    moduleKey: 'attendance',
    parentKey: 'attendance-regularization-request',
    breadcrumbs: ['Attendance', 'My Regularization Request', 'New Request'],
    icon: 'solar:add-circle-broken',
    searchTerms: 'new regularization request apply submit miss punch attendance adjustment'
  },

  // ====================================================
  // ---------- LEAVE MANAGEMENT MODULE TABS ------------
  // ====================================================
  {
    key: 'tab-approval-workflow',
    label: 'Approval Workflow Configuration',
    url: '/leave-management/leave-policy',
    module: 'Leave Management',
    moduleKey: 'leave-management',
    parentKey: 'leave-policy',
    breadcrumbs: ['Leave Management', 'Leave Policy', 'Approval Workflow'],
    icon: 'ri:git-commit-line',
    searchTerms: 'leave policy approval workflow signatory config hierarchy steps rules approvers'
  },
  {
    key: 'tab-leave-types',
    label: 'Leave Types & Entitlements',
    url: '/leave-management/leave-policy',
    module: 'Leave Management',
    moduleKey: 'leave-management',
    parentKey: 'leave-policy',
    breadcrumbs: ['Leave Management', 'Leave Policy', 'Leave Types'],
    icon: 'ri:calendar-event-line',
    searchTerms: 'leave types quota casual medical annual earn maternity entitlements balance'
  },
  {
    key: 'tab-leave-requests-list',
    label: 'My Leave Requests',
    url: '/leave-management/my-leave-requests?tab=requests',
    module: 'Leave Management',
    moduleKey: 'leave-management',
    parentKey: 'my-leave-requests',
    breadcrumbs: ['Leave Management', 'My Leave Requests', 'Leave Requests'],
    icon: 'solar:calendar-broken',
    searchTerms: 'my leave requests apply casual sick annual leave vacation approved pending'
  },
  {
    key: 'tab-leave-balance-detail',
    label: 'Leave Balance Details',
    url: '/leave-management/my-leave-requests?tab=balance',
    module: 'Leave Management',
    moduleKey: 'leave-management',
    parentKey: 'my-leave-requests',
    breadcrumbs: ['Leave Management', 'My Leave Requests', 'Leave Balance'],
    icon: 'solar:pie-chart-2-broken',
    searchTerms: 'leave balance details quota remaining used accrued entitlements'
  },

  // ====================================================
  // ---------- PAYROLL MODULE TABS ---------------------
  // ====================================================
  {
    key: 'tab-payroll-general-settings',
    label: 'General Payroll Settings',
    url: '/payroll/payroll-settings?tab=general',
    module: 'Payroll',
    moduleKey: 'payroll',
    parentKey: 'payroll-settings',
    breadcrumbs: ['Payroll', 'Payroll Settings', 'General'],
    icon: 'solar:settings-broken',
    searchTerms: 'general payroll settings frequency pay period tax overtime late penalty'
  },
  {
    key: 'tab-attendance-pay-rules',
    label: 'Attendance Pay Rules',
    url: '/payroll/payroll-settings?tab=attendance-rules',
    module: 'Payroll',
    moduleKey: 'payroll',
    parentKey: 'payroll-settings',
    breadcrumbs: ['Payroll', 'Payroll Settings', 'Attendance Pay Rules'],
    icon: 'solar:calendar-mark-broken',
    searchTerms: 'attendance pay rules wage valuation day rate present absent deduction formula'
  },
  {
    key: 'tab-tax-summary',
    label: 'Tax Summary',
    url: '/payroll/tax-management?tab=tax-summary',
    module: 'Payroll',
    moduleKey: 'payroll',
    parentKey: 'tax-management',
    breadcrumbs: ['Payroll', 'Tax Management', 'Tax Summary'],
    icon: 'solar:pie-chart-broken',
    searchTerms: 'tax summary income tax taxable amount withholding slab overview'
  },
  {
    key: 'tab-tax-brackets',
    label: 'Tax Brackets & Slabs',
    url: '/payroll/tax-management?tab=tax-brackets',
    module: 'Payroll',
    moduleKey: 'payroll',
    parentKey: 'tax-management',
    breadcrumbs: ['Payroll', 'Tax Management', 'Tax Brackets'],
    icon: 'solar:list-broken',
    searchTerms: 'tax brackets slabs percentage tax rates income tax slab thresholds'
  },
  {
    key: 'tab-manual-tax',
    label: 'Manual Tax Adjustments',
    url: '/payroll/tax-management?tab=manual-tax',
    module: 'Payroll',
    moduleKey: 'payroll',
    parentKey: 'tax-management',
    breadcrumbs: ['Payroll', 'Tax Management', 'Manual Tax'],
    icon: 'solar:banknote-broken',
    searchTerms: 'manual tax adjustments custom tax deduction override employee tax'
  },

  // ====================================================
  // ---------- SALARY & APPRAISAL MODULE TABS ----------
  // ====================================================
  {
    key: 'tab-salary-allowance-type',
    label: 'Salary Allowance Types',
    url: '/salary/salary-allowance-type',
    module: 'Salary',
    moduleKey: 'salary',
    parentKey: 'salary-allowance-type',
    breadcrumbs: ['Salary', 'Salary Allowance Types'],
    icon: 'ri:money-dollar-circle-line',
    searchTerms: 'salary allowance type house rent medical conveyance festival bonus allowances'
  },
  {
    key: 'tab-salary-deduction-type',
    label: 'Salary Deduction Types',
    url: '/salary/salary-deduction-type',
    module: 'Salary',
    moduleKey: 'salary',
    parentKey: 'salary-deduction-type',
    breadcrumbs: ['Salary', 'Salary Deduction Types'],
    icon: 'ri:money-cny-circle-line',
    searchTerms: 'salary deduction type tax provident fund pf loan advance deductions'
  },
  {
    key: 'tab-salary-allowances',
    label: 'Salary Allowances Configuration',
    url: '/salary/salary-allowance-deduction?tab=allowances',
    module: 'Salary',
    moduleKey: 'salary',
    parentKey: 'salary-allowance-deduction',
    breadcrumbs: ['Salary', 'Allowance and Deduction', 'Allowances'],
    icon: 'solar:money-bag-broken',
    searchTerms: 'salary allowances structure house rent medical transport conveyance bonus'
  },
  {
    key: 'tab-salary-deductions',
    label: 'Salary Deductions Configuration',
    url: '/salary/salary-allowance-deduction?tab=deductions',
    module: 'Salary',
    moduleKey: 'salary',
    parentKey: 'salary-allowance-deduction',
    breadcrumbs: ['Salary', 'Allowance and Deduction', 'Deductions'],
    icon: 'solar:hand-money-broken',
    searchTerms: 'salary deductions pf provident fund tax insurance loan recovery structure'
  },
  {
    key: 'tab-hr-appraisal-requests',
    label: 'Employee Appraisal Requests',
    url: '/salary-appraisal/hr-salary-appraisal?tab=requests',
    module: 'Salary Appraisal',
    moduleKey: 'salary-appraisal',
    parentKey: 'hr-salary-appraisal',
    breadcrumbs: ['Salary Appraisal', 'HR Salary Appraisal', 'Requests'],
    icon: 'solar:user-speak-broken',
    searchTerms: 'employee appraisal requests salary increment recommendations submissions'
  },
  {
    key: 'tab-hr-appraisals-review',
    label: 'Salary Appraisals Review',
    url: '/salary-appraisal/hr-salary-appraisal?tab=appraisals',
    module: 'Salary Appraisal',
    moduleKey: 'salary-appraisal',
    parentKey: 'hr-salary-appraisal',
    breadcrumbs: ['Salary Appraisal', 'HR Salary Appraisal', 'Appraisals'],
    icon: 'solar:checklist-broken',
    searchTerms: 'salary appraisals review evaluate promotion increment percentage rating'
  },
  {
    key: 'tab-my-increment-requests',
    label: 'My Increment Requests',
    url: '/salary-appraisal/employee-salary-increment-request?tab=requests',
    module: 'Salary Appraisal',
    moduleKey: 'salary-appraisal',
    parentKey: 'employee-salary-increment-request',
    breadcrumbs: ['Salary Appraisal', 'Increment Request', 'My Requests'],
    icon: 'solar:hand-stars-broken',
    searchTerms: 'my increment requests apply salary raise review self appraisal'
  },

  // ====================================================
  // ---------- LOAN & ADVANCE MODULE TABS --------------
  // ====================================================
  {
    key: 'tab-loan-installment-calc',
    label: 'Installment Calculator',
    url: '/loan/loan-calculator?tab=installment',
    module: 'Loan',
    moduleKey: 'loan',
    parentKey: 'loan-calculator',
    breadcrumbs: ['Loan', 'Loan Calculator', 'Installment Calculator'],
    icon: 'solar:calculator-broken',
    searchTerms: 'loan installment calculator emi interest rate monthly payment tenure principal'
  },
  {
    key: 'tab-loan-amortization-schedule',
    label: 'Loan Amortization Schedule',
    url: '/loan/loan-calculator?tab=schedule',
    module: 'Loan',
    moduleKey: 'loan',
    parentKey: 'loan-calculator',
    breadcrumbs: ['Loan', 'Loan Calculator', 'Amortization Schedule'],
    icon: 'solar:calendar-broken',
    searchTerms: 'amortization schedule loan repayment breakdown principal interest balance'
  },
  {
    key: 'tab-loan-eligibility',
    label: 'Loan Eligibility Check',
    url: '/loan/loan-calculator?tab=eligibility',
    module: 'Loan',
    moduleKey: 'loan',
    parentKey: 'loan-calculator',
    breadcrumbs: ['Loan', 'Loan Calculator', 'Eligibility Check'],
    icon: 'solar:user-check-broken',
    searchTerms: 'loan eligibility check borrow ceiling credit limit salary multiple'
  },
  {
    key: 'tab-loan-settlement',
    label: 'Loan Early Settlement Calculator',
    url: '/loan/loan-calculator?tab=settlement',
    module: 'Loan',
    moduleKey: 'loan',
    parentKey: 'loan-calculator',
    breadcrumbs: ['Loan', 'Loan Calculator', 'Early Settlement'],
    icon: 'solar:banknote-2-broken',
    searchTerms: 'loan early settlement payoff rebate prepayment outstanding balance'
  },
  {
    key: 'tab-my-active-loans',
    label: 'My Active Loans',
    url: '/loan/my-loans?tab=active',
    module: 'Loan',
    moduleKey: 'loan',
    parentKey: 'my-loans',
    breadcrumbs: ['Loan', 'My Loans', 'Active Loans'],
    icon: 'solar:wallet-money-broken',
    searchTerms: 'my active loans outstanding balance remaining installments monthly deduction'
  },
  {
    key: 'tab-my-pending-loans',
    label: 'Loan Applications Awaiting Approval',
    url: '/loan/my-loans?tab=pending',
    module: 'Loan',
    moduleKey: 'loan',
    parentKey: 'my-loans',
    breadcrumbs: ['Loan', 'My Loans', 'Awaiting Approval'],
    icon: 'solar:clock-circle-broken',
    searchTerms: 'loan applications awaiting approval pending review submitted loan request'
  },
  {
    key: 'tab-my-past-loans',
    label: 'Closed & Settled Loans',
    url: '/loan/my-loans?tab=past',
    module: 'Loan',
    moduleKey: 'loan',
    parentKey: 'my-loans',
    breadcrumbs: ['Loan', 'My Loans', 'Closed Loans'],
    icon: 'solar:check-circle-broken',
    searchTerms: 'closed loans settled loans completed loans loan history past records'
  },
  {
    key: 'tab-my-active-advances',
    label: 'My Active Salary Advances',
    url: '/salary/my-advances?tab=active',
    module: 'Salary Advance',
    moduleKey: 'salary-advance',
    parentKey: 'my-advances',
    breadcrumbs: ['Salary Advance', 'My Advances', 'Active Advances'],
    icon: 'solar:wallet-money-broken',
    searchTerms: 'my active salary advances current recovery schedule deduction balance'
  },
  {
    key: 'tab-my-pending-advances',
    label: 'Salary Advances Awaiting Approval',
    url: '/salary/my-advances?tab=pending',
    module: 'Salary Advance',
    moduleKey: 'salary-advance',
    parentKey: 'my-advances',
    breadcrumbs: ['Salary Advance', 'My Advances', 'Awaiting Approval'],
    icon: 'solar:clock-circle-broken',
    searchTerms: 'advance applications awaiting approval pending advance advance request'
  },
  {
    key: 'tab-my-past-advances',
    label: 'Settled Advance History',
    url: '/salary/my-advances?tab=past',
    module: 'Salary Advance',
    moduleKey: 'salary-advance',
    parentKey: 'my-advances',
    breadcrumbs: ['Salary Advance', 'My Advances', 'Settled Advances'],
    icon: 'solar:check-circle-broken',
    searchTerms: 'settled advances advance history recovered advances past salary advance'
  },

  // ====================================================
  // ---------- EMPLOYEE MODULE TABS --------------------
  // ====================================================
  {
    key: 'tab-pending-resignations',
    label: 'Pending Employee Resignations',
    url: '/employees/termination-approval?tab=pending-resignations',
    module: 'Employees',
    moduleKey: 'employees',
    parentKey: 'termination-approval',
    breadcrumbs: ['Employees', 'Termination Approval', 'Pending Resignations'],
    icon: 'solar:document-text-broken',
    searchTerms: 'pending employee resignations resignation requests notice period approvals'
  },
  {
    key: 'tab-pending-terminations',
    label: 'Pending Company Terminations',
    url: '/employees/termination-approval?tab=pending-terminations',
    module: 'Employees',
    moduleKey: 'employees',
    parentKey: 'termination-approval',
    breadcrumbs: ['Employees', 'Termination Approval', 'Pending Terminations'],
    icon: 'solar:buildings-broken',
    searchTerms: 'pending company terminations separation exit process clearance'
  },
  {
    key: 'tab-termination-approvals',
    label: 'Termination & Resignation Approvals History',
    url: '/employees/termination-approval?tab=approvals',
    module: 'Employees',
    moduleKey: 'employees',
    parentKey: 'termination-approval',
    breadcrumbs: ['Employees', 'Termination Approval', 'Approvals'],
    icon: 'solar:check-circle-broken',
    searchTerms: 'termination approvals history all approvals processed resignations'
  },
  {
    key: 'tab-my-location-transfers',
    label: 'My Location Transfer Requests',
    url: '/employees/employee-working-location-transfer?tab=my-requests',
    module: 'Employees',
    moduleKey: 'employees',
    parentKey: 'employee-working-location-transfer',
    breadcrumbs: ['Employees', 'Location Transfer Request', 'My Requests'],
    icon: 'solar:map-point-broken',
    searchTerms: 'my location transfer requests apply branch transfer site relocate'
  },
  {
    key: 'tab-location-transfer-history',
    label: 'Location Transfer History',
    url: '/employees/employee-working-location-transfer?tab=location-history',
    module: 'Employees',
    moduleKey: 'employees',
    parentKey: 'employee-working-location-transfer',
    breadcrumbs: ['Employees', 'Location Transfer Request', 'Location History'],
    icon: 'solar:history-broken',
    searchTerms: 'location transfer history employee movement past transfers postings'
  },

  // ====================================================
  // ---------- BUSINESS & COMPANY MODULE TABS ----------
  // ====================================================
  {
    key: 'tab-employee-id-basic',
    label: 'Employee ID Basic Settings',
    url: '/business-company/employee-id-settings?tab=basic',
    module: 'Business & Company',
    moduleKey: 'business-company',
    parentKey: 'employee-id-settings',
    breadcrumbs: ['Business & Company', 'Employee Id Settings', 'Basic'],
    icon: 'solar:settings-broken',
    searchTerms: 'employee id settings basic id generation format auto counter sequence'
  },
  {
    key: 'tab-employee-id-prefixes',
    label: 'Employee ID Prefix Rules',
    url: '/business-company/employee-id-settings?tab=prefixes',
    module: 'Business & Company',
    moduleKey: 'business-company',
    parentKey: 'employee-id-settings',
    breadcrumbs: ['Business & Company', 'Employee Id Settings', 'Prefixes'],
    icon: 'solar:tag-broken',
    searchTerms: 'employee id prefixes company prefix department designation id code'
  },
  {
    key: 'tab-employee-id-advanced',
    label: 'Employee ID Advanced Rules',
    url: '/business-company/employee-id-settings?tab=advanced',
    module: 'Business & Company',
    moduleKey: 'business-company',
    parentKey: 'employee-id-settings',
    breadcrumbs: ['Business & Company', 'Employee Id Settings', 'Advanced Rules'],
    icon: 'solar:code-broken',
    searchTerms: 'employee id advanced rules regex padding custom pattern id format'
  },

  // ====================================================
  // ---------- SYSTEM SETTINGS & ACCOUNT TABS ----------
  // ====================================================
  {
    key: 'tab-signatory-settings',
    label: 'Signatory & Approval Settings',
    url: '/settings',
    module: 'Settings',
    moduleKey: 'settings',
    parentKey: 'settings',
    breadcrumbs: ['Settings', 'Signatories'],
    icon: 'ri:quill-pen-line',
    searchTerms: 'signatory card signature authority approval workflow designations sign'
  },
  {
    key: 'tab-system-settings',
    label: 'General System & Theme Settings',
    url: '/settings',
    module: 'Settings',
    moduleKey: 'settings',
    parentKey: 'settings',
    breadcrumbs: ['Settings', 'Theme & Appearance'],
    icon: 'ri:settings-4-line',
    searchTerms: 'settings dark mode light appearance theme configuration preferences colors topbar sidebar'
  },
  {
    key: 'tab-user-profile',
    label: 'My User Profile & Security',
    url: '/pages/profile',
    module: 'Account',
    moduleKey: 'settings',
    parentKey: 'settings',
    breadcrumbs: ['Account', 'Profile Details'],
    icon: 'ri:user-settings-line',
    searchTerms: 'profile account password security my details photo employee information email username'
  }
];

/**
 * Flattens hierarchical menu items into a search-indexed list.
 */
export const flattenMenuItems = (items, parentBreadcrumb = [], parentIcon = null, topModuleName = null, topModuleKey = null) => {
  let result = [];
  if (!Array.isArray(items)) return result;

  for (const item of items) {
    if (item.isTitle) continue;

    const currentBreadcrumb = [...parentBreadcrumb, item.label];
    const currentIcon = item.icon || parentIcon || 'ri:file-list-3-line';
    const currentModule = topModuleName || item.label;
    const currentModuleKey = topModuleKey || item.key;

    if (item.url && !item.url.includes('/:')) {
      const urlClean = item.url.replace(/[\/\-_?=&]/g, ' ');
      result.push({
        key: item.key || item.url,
        label: item.label,
        url: item.url,
        icon: currentIcon,
        module: currentModule,
        moduleKey: currentModuleKey,
        parentKey: item.parentKey,
        breadcrumbs: currentBreadcrumb,
        searchTerms: `${item.label} ${currentModule} ${currentBreadcrumb.join(' ')} ${urlClean} ${item.key || ''}`.toLowerCase(),
      });
    }

    if (item.children && item.children.length > 0) {
      result = result.concat(
        flattenMenuItems(
          item.children,
          currentBreadcrumb,
          currentIcon,
          currentModule,
          currentModuleKey
        )
      );
    }
  }

  return result;
};

/**
 * Find menu item in hierarchy by URL
 */
export const findMenuItemByUrl = (items, targetUrl) => {
  if (!Array.isArray(items) || !targetUrl) return null;

  for (const item of items) {
    if (item.url === targetUrl) {
      return item;
    }
    if (item.children && item.children.length > 0) {
      const found = findMenuItemByUrl(item.children, targetUrl);
      if (found) return found;
    }
  }
  return null;
};

export { FEATURE_NAMES, FEATURES } from '@/config/features';
export { MENU_ITEMS };
