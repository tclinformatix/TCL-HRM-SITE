/**
 * Global Command-Palette Search Index (Single Source of Truth).
 *
 * DRY contract:
 *  - Page metadata and `keywords` come from `src/config/featuresRegistry.js`.
 *  - Sidebar hierarchy, icons, and hidden sub-tab routes come from `src/assets/data/menu-items.js`.
 *  - Protected permission fallback map is auto-derived from `MENU_ITEMS` + `FEATURES_REGISTRY`
 *    minus `PUBLIC_FEATURES` (zero hardcoded stale permission dictionaries).
 *  - Deep-link sub-tabs (`?step=`, `?tab=`, `?report=`) not already declared as separate
 *    nodes in `MENU_ITEMS` are defined once via `searchTab(FEATURE_KEYS.*, ...)`.
 */
import { MENU_ITEMS } from './menu-items.js';
import { PUBLIC_FEATURES, isPublicFeature } from './publicFeatures.js';
import { FEATURE_KEYS, FEATURES_REGISTRY } from '../../config/featuresRegistry.js';

/**
 * Superseded hidden redirect keys that must remain in `MENU_ITEMS` for Django
 * Feature-grant continuity, but should NOT clutter search results.
 */
const EXCLUDED_HIDDEN_SEARCH_KEYS = new Set([
  'my-attendance-report',
  'hr-dashboard',
]);

// Lookup table for enriching MENU_ITEMS leaves with `FEATURES_REGISTRY.keywords` and full titles
const REGISTRY_BY_MENU_KEY = new Map();
const REGISTRY_BY_URL = new Map();

for (const feature of Object.values(FEATURES_REGISTRY)) {
  if (feature.key) REGISTRY_BY_MENU_KEY.set(feature.key, feature);
  if (feature.menuKey) REGISTRY_BY_MENU_KEY.set(feature.menuKey, feature);
  if (feature.url && !REGISTRY_BY_URL.has(feature.url)) {
    REGISTRY_BY_URL.set(feature.url, feature);
  }
}

const findRegistryFeature = (item) =>
  (item?.key && REGISTRY_BY_MENU_KEY.get(item.key)) ||
  (item?.url && REGISTRY_BY_URL.get(item.url)) ||
  null;

/**
 * Auto-derive the fallback protected-permissions map (`{ [featureKey]: label }`)
 * from `MENU_ITEMS` and `FEATURES_REGISTRY`, excluding `PUBLIC_FEATURES`.
 * Merged at runtime with `/api/system_manager/common-properties/view-permissions/`.
 */
export function buildDefaultProtectedPermissions() {
  const map = {};

  const walk = (nodes) => {
    for (const node of nodes) {
      if (node.isTitle) continue;
      if (node.key && !isPublicFeature(node.key)) {
        map[node.key] = node.label;
      }
      if (Array.isArray(node.children)) {
        walk(node.children);
      }
    }
  };
  walk(MENU_ITEMS);

  for (const feature of Object.values(FEATURES_REGISTRY)) {
    if (feature.key && !isPublicFeature(feature.key) && !map[feature.key]) {
      map[feature.key] = feature.menuLabel || feature.label;
    }
    if (feature.menuKey && !isPublicFeature(feature.menuKey) && !map[feature.menuKey]) {
      map[feature.menuKey] = feature.menuLabel || feature.label;
    }
  }

  return map;
}

export const DEFAULT_PROTECTED_PERMISSIONS = buildDefaultProtectedPermissions();

/**
 * Helper to declare a deep-link sub-tab search item hydrated directly from `FEATURES_REGISTRY`.
 * Automatically inherits base URL, category/module, parent/module permission keys, icon,
 * breadcrumbs, and parent feature `keywords`.
 */
export function searchTab(featureKey, querySuffix, label, terms = '', overrides = {}) {
  const feature = FEATURES_REGISTRY[featureKey];
  if (!feature) {
    throw new Error(
      `[searchIndex] Unknown featureKey "${featureKey}" in searchTab("${label}").`
    );
  }

  const basePath = (feature.url || '').split('?')[0];
  const url = overrides.url || `${basePath}${querySuffix}`;
  const parentLabel = feature.menuLabel || feature.label;
  const moduleName = overrides.module || feature.category || parentLabel;
  const parentKey = overrides.parentKey ?? feature.menuKey ?? feature.key;
  const moduleKey = overrides.moduleKey ?? feature.parentKey ?? parentKey;
  const breadcrumbs =
    overrides.breadcrumbs ||
    (parentLabel === label ? [moduleName, label] : [moduleName, parentLabel, label]);
  const registryKeywords = Array.isArray(feature.keywords) ? feature.keywords.join(' ') : '';
  const key =
    overrides.key ||
    `tab-${parentKey}-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;

  return {
    key,
    label,
    url,
    module: moduleName,
    moduleKey,
    parentKey,
    breadcrumbs,
    icon: overrides.icon || feature.icon || 'ri:file-list-3-line',
    searchTerms: `${terms} ${registryKeywords}`.trim(),
  };
}

/**
 * Deep-link internal tabs/steps/reports not already declared as individual URLs in `MENU_ITEMS`.
 * (Hidden sub-tabs already in `MENU_ITEMS` — such as Bank Accounts, PDC Register, Cheque Books,
 * Construction Contracts/IPC/RA/RevRec/DPR/WIP, Portfolio Structure tabs, Overtime/Holiday tabs —
 * are indexed automatically from `MENU_ITEMS` with zero duplication.)
 */
export const SEARCH_TAB_ITEMS = [
  // ─── Accounting Configuration Steps ─────────────────────────────────────────
  searchTab(
    FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
    '?step=module-gl',
    'Module GL Wiring',
    'gl wiring module gl wiring procurement treasury assets general ledger default accounts journals gr-ir ap purchase accounts tax vat accounts',
    { icon: 'solar:link-circle-broken' }
  ),
  searchTab(
    FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
    '?step=module-gl',
    'Procurement GL Wiring',
    'procurement gl wiring gr-ir goods received not invoiced purchase returns rejected goods vendor bill',
    {
      icon: 'solar:link-circle-broken',
      breadcrumbs: ['Accounting', 'Accounting Configuration', 'Module GL Wiring', 'Procurement'],
    }
  ),
  searchTab(
    FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
    '?step=module-gl',
    'Treasury GL Wiring',
    'treasury gl wiring bank cash transfer settlement payment receipt journal accounts',
    {
      icon: 'solar:link-circle-broken',
      breadcrumbs: ['Accounting', 'Accounting Configuration', 'Module GL Wiring', 'Treasury'],
    }
  ),
  searchTab(
    FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
    '?step=module-gl',
    'Assets GL Wiring',
    'assets gl wiring fixed assets depreciation accumulated depreciation asset disposal',
    {
      icon: 'solar:link-circle-broken',
      breadcrumbs: ['Accounting', 'Accounting Configuration', 'Module GL Wiring', 'Assets'],
    }
  ),
  searchTab(
    FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
    '?step=cost-centers',
    'Cost Centers Setup',
    'cost center cost centers cc type short name project tagging profit center accounting setup',
    { icon: 'solar:pie-chart-2-broken' }
  ),
  searchTab(
    FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
    '?step=tax-code',
    'Tax Codes & VAT',
    'tax codes tax code vat ait withholding rate gl account tax type input vat',
    { icon: 'solar:tag-price-broken' }
  ),
  searchTab(
    FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
    '?step=subledger-policy',
    'Sub-ledger Policies',
    'subledger policy sub-ledger policies control accounts ap supplier ar customer tagging rules'
  ),
  searchTab(
    FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
    '?step=subsidiary-entity',
    'Subsidiary Entities',
    'subsidiary entities suppliers customers registry gl line tagging'
  ),
  searchTab(
    FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
    '?step=currency',
    'Currency Setup',
    'currency functional base foreign currencies exchange symbol code'
  ),
  searchTab(
    FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
    '?step=fxrate',
    'FX Exchange Rates',
    'fx rates exchange rates foreign currency conversion multi-currency'
  ),
  searchTab(
    FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
    '?step=fiscalyear',
    'Fiscal Year Setup',
    'fiscal year financial year active year accounting calendar'
  ),
  searchTab(
    FEATURE_KEYS.ACCOUNTING_CONFIGURATION,
    '?step=fiscalperiod',
    'Fiscal Periods',
    'fiscal periods monthly quarterly periods open closed posting periods'
  ),

  // ─── Payroll Accounting Config Tabs ─────────────────────────────────────────
  searchTab(
    FEATURE_KEYS.PAYROLL_ACCOUNTING,
    '?tab=accounts',
    'Payroll Accounts Setup',
    'payroll accounting accounts basic salary expense overtime bonus payable tax'
  ),
  searchTab(
    FEATURE_KEYS.PAYROLL_ACCOUNTING,
    '?tab=components',
    'Component Accounts Mapping',
    'payroll components component accounts allowances deductions mapping gl'
  ),
  searchTab(
    FEATURE_KEYS.PAYROLL_ACCOUNTING,
    '?tab=locations',
    'Location Cost Centres Mapping',
    'payroll locations location cost centers mapping branch site cost centers'
  ),

  // ─── Banking & Cheque Primary Tabs ──────────────────────────────────────────
  searchTab(
    FEATURE_KEYS.BANK_MANAGEMENT,
    '?tab=banks',
    'Banks Directory',
    'banks bank directory branch swift routing bank list'
  ),
  searchTab(
    FEATURE_KEYS.CHEQUE_MANAGEMENT,
    '?tab=register',
    'Cheque Register',
    'cheque register checks check status issued cleared cancelled bounced'
  ),

  // ─── Accounting Reports Hub Explorers & Statements ──────────────────────────
  searchTab(
    FEATURE_KEYS.ACCOUNTING_REPORTS,
    '?report=explorer-account-movement',
    'Account Movement Explorer',
    'account movement explorer drill down balance journal lines voucher ledger detail'
  ),
  searchTab(
    FEATURE_KEYS.ACCOUNTING_REPORTS,
    '?report=general-ledger',
    'General Ledger Report',
    'general ledger report gl transactions debit credit balance account ledger journal'
  ),
  searchTab(
    FEATURE_KEYS.ACCOUNTING_REPORTS,
    '?report=trial-balance',
    'Trial Balance Report',
    'trial balance report tb debit credit net balance accounting summary'
  ),
  searchTab(
    FEATURE_KEYS.ACCOUNTING_REPORTS,
    '?report=balance-sheet',
    'Balance Sheet Report',
    'balance sheet assets liabilities equity financial position statement'
  ),
  searchTab(
    FEATURE_KEYS.ACCOUNTING_REPORTS,
    '?report=profit-and-loss',
    'Profit & Loss Statement (P&L)',
    'profit and loss income statement pnl revenue expenses net profit margin'
  ),
  searchTab(
    FEATURE_KEYS.ACCOUNTING_REPORTS,
    '?report=cash-flow',
    'Cash Flow Statement',
    'cash flow statement operating investing financing net cash inflows outflows'
  ),
  searchTab(
    FEATURE_KEYS.ACCOUNTING_REPORTS,
    '?report=ap-aging',
    'Accounts Payable (AP) Aging',
    'accounts payable ap aging vendor bills outstanding due 30 60 90 days overdue'
  ),
  searchTab(
    FEATURE_KEYS.ACCOUNTING_REPORTS,
    '?report=vendor-statement',
    'Vendor Statement',
    'vendor statement supplier statement invoices bills payments balance due'
  ),

  // ─── Inventory Hubs & Reports ───────────────────────────────────────────────
  searchTab(
    FEATURE_KEYS.INVENTORY_GL_RECONCILIATION,
    '?tab=preview',
    'Live Position (Inventory GL)',
    'live position inventory gl reconciliation subledger variance warehouse valuation'
  ),
  searchTab(
    FEATURE_KEYS.INVENTORY_GL_RECONCILIATION,
    '?tab=reconciliations',
    'Reconciliation Batches',
    'reconciliation batches inventory gl reconciliations history discrepancy'
  ),
  searchTab(
    FEATURE_KEYS.INVENTORY_GL_RECONCILIATION,
    '?tab=control-accounts',
    'Control Accounts (Inventory)',
    'control accounts inventory gl mapping valuation gr-ir variance accounts'
  ),
  searchTab(
    FEATURE_KEYS.STOCK_MANAGEMENT,
    '?tab=balance',
    'Warehouse Stock Balance',
    'warehouse stock balance inventory quantity on hand available reserved allocated'
  ),
  searchTab(
    FEATURE_KEYS.STOCK_MANAGEMENT,
    '?tab=ledger',
    'Stock Ledger (Inventory)',
    'stock ledger movement history in out transfer adjustment grn issue balance'
  ),
  searchTab(
    FEATURE_KEYS.STOCK_MANAGEMENT,
    '?tab=analytics',
    'Stock Analytics & Valuation',
    'stock analytics valuation aging abc classification fast moving slow moving'
  ),
  searchTab(
    FEATURE_KEYS.STOCK_ADJUSTMENT,
    '?tab=adjustment',
    'Stock Adjustments',
    'stock adjustments variance write off write in loss damage correction'
  ),
  searchTab(
    FEATURE_KEYS.STOCK_ADJUSTMENT,
    '?tab=physical-count',
    'Physical Count (Stock Audit)',
    'physical count stock audit cycle count verification warehouse inventory tally'
  ),
  searchTab(
    FEATURE_KEYS.QC_INSPECTION,
    '?tab=qc',
    'QC Inspection List',
    'qc inspection quality control inspect passed rejected grn materials received'
  ),
  searchTab(
    FEATURE_KEYS.QC_INSPECTION,
    '?tab=debit-note',
    'Debit Notes (QC Rejections)',
    'debit note supplier return rejected goods damage vendor debit memo'
  ),
  searchTab(
    FEATURE_KEYS.INVENTORY_REPORTS,
    '?report=explorer-ledger',
    'Stock Ledger Explorer',
    'stock ledger explorer interactive movement running balance items warehouses'
  ),
  searchTab(
    FEATURE_KEYS.INVENTORY_REPORTS,
    '?report=explorer-valuation',
    'Valuation Explorer',
    'valuation explorer on hand stock value rollups category warehouse'
  ),
  searchTab(
    FEATURE_KEYS.INVENTORY_REPORTS,
    '?report=explorer-gl-recon',
    'GL Reconciliation Explorer',
    'gl reconciliation explorer subledger general ledger variance'
  ),

  // ─── Planning & Forecasting Tabs ────────────────────────────────────────────
  searchTab(
    FEATURE_KEYS.RESOURCE_PLANNING,
    '?tab=resources',
    'Resource Pool List',
    'resource pool resources personnel staff manpower capacity rate'
  ),
  searchTab(
    FEATURE_KEYS.PF_REPORTS,
    '?tab=cockpits',
    'Portfolio Cockpits',
    'portfolio cockpits project health progress evm budget burn'
  ),
  searchTab(
    FEATURE_KEYS.PF_REPORTS,
    '?tab=reports',
    'Planning Analytical Reports',
    'planning analytical reports project statements variance forecast'
  ),
  searchTab(
    FEATURE_KEYS.PF_REPORTS,
    '?tab=ai',
    'AI Project Insights',
    'ai insights project intelligence anomaly detection schedule slip forecast'
  ),

  // ─── HRM Workspace & Self-Service Tabs ──────────────────────────────────────
  searchTab(
    FEATURE_KEYS.ATTENDANCE_REGULARIZATION_REQUEST,
    '?tab=pending',
    'Pending Regularization Requests',
    'pending regularization requests punch miss checkin checkout correction'
  ),
  searchTab(
    FEATURE_KEYS.ATTENDANCE_REGULARIZATION_REQUEST,
    '?tab=history',
    'Regularization Request History',
    'regularization history past regularization approved rejected attendance fix'
  ),
  searchTab(
    FEATURE_KEYS.ATTENDANCE_REGULARIZATION_REQUEST,
    '?tab=create',
    'Create Regularization Request',
    'new regularization request apply submit miss punch attendance adjustment'
  ),
  searchTab(
    FEATURE_KEYS.MY_LEAVE_REQUESTS,
    '?tab=requests',
    'My Leave Requests (List)',
    'my leave requests apply casual sick annual leave vacation approved pending'
  ),
  searchTab(
    FEATURE_KEYS.MY_LEAVE_REQUESTS,
    '?tab=balance',
    'Leave Balance Details',
    'leave balance details quota remaining used accrued entitlements'
  ),
  searchTab(
    FEATURE_KEYS.PAYROLL_SETTINGS,
    '?tab=general',
    'General Payroll Settings',
    'general payroll settings frequency pay period tax overtime late penalty'
  ),
  searchTab(
    FEATURE_KEYS.PAYROLL_SETTINGS,
    '?tab=attendance-rules',
    'Attendance Pay Rules',
    'attendance pay rules wage valuation day rate present absent deduction formula'
  ),
  searchTab(
    FEATURE_KEYS.TAX_MANAGEMENT,
    '?tab=tax-summary',
    'Tax Summary',
    'tax summary income tax taxable amount withholding slab overview'
  ),
  searchTab(
    FEATURE_KEYS.TAX_MANAGEMENT,
    '?tab=tax-brackets',
    'Tax Brackets & Slabs',
    'tax brackets slabs percentage tax rates income tax slab thresholds'
  ),
  searchTab(
    FEATURE_KEYS.TAX_MANAGEMENT,
    '?tab=manual-tax',
    'Manual Tax Adjustments',
    'manual tax adjustments custom tax deduction override employee tax'
  ),
  searchTab(
    FEATURE_KEYS.LOAN_CALCULATOR,
    '?tab=installment',
    'Installment Calculator',
    'loan installment calculator emi interest rate monthly payment tenure principal'
  ),
  searchTab(
    FEATURE_KEYS.LOAN_CALCULATOR,
    '?tab=schedule',
    'Loan Amortization Schedule',
    'amortization schedule loan repayment breakdown principal interest balance'
  ),
  searchTab(
    FEATURE_KEYS.LOAN_CALCULATOR,
    '?tab=eligibility',
    'Loan Eligibility Check',
    'loan eligibility check borrow ceiling credit limit salary multiple'
  ),
  searchTab(
    FEATURE_KEYS.LOAN_CALCULATOR,
    '?tab=settlement',
    'Loan Early Settlement Calculator',
    'loan early settlement payoff rebate prepayment outstanding balance'
  ),
  searchTab(
    FEATURE_KEYS.MY_LOANS,
    '?tab=active',
    'My Active Loans',
    'my active loans outstanding balance remaining installments monthly deduction'
  ),
  searchTab(
    FEATURE_KEYS.MY_LOANS,
    '?tab=pending',
    'Loan Applications Awaiting Approval',
    'loan applications awaiting approval pending review submitted loan request'
  ),
  searchTab(
    FEATURE_KEYS.MY_LOANS,
    '?tab=past',
    'Closed & Settled Loans',
    'closed loans settled loans completed loans loan history past records'
  ),
  searchTab(
    FEATURE_KEYS.MY_ADVANCES,
    '?tab=active',
    'My Active Salary Advances',
    'my active salary advances current recovery schedule deduction balance'
  ),
  searchTab(
    FEATURE_KEYS.MY_ADVANCES,
    '?tab=pending',
    'Salary Advances Awaiting Approval',
    'advance applications awaiting approval pending advance advance request'
  ),
  searchTab(
    FEATURE_KEYS.MY_ADVANCES,
    '?tab=past',
    'Settled Advance History',
    'settled advances advance history recovered advances past salary advance'
  ),
  searchTab(
    FEATURE_KEYS.EMPLOYEE_ID_SETTINGS,
    '?tab=basic',
    'Employee ID Basic Settings',
    'employee id settings basic id generation format auto counter sequence'
  ),
  searchTab(
    FEATURE_KEYS.EMPLOYEE_ID_SETTINGS,
    '?tab=prefixes',
    'Employee ID Prefix Rules',
    'employee id prefixes company prefix department designation id code'
  ),
  searchTab(
    FEATURE_KEYS.EMPLOYEE_ID_SETTINGS,
    '?tab=advanced',
    'Employee ID Advanced Rules',
    'employee id advanced rules regex padding custom pattern id format'
  ),

  // ─── Account / Profile (Public) ─────────────────────────────────────────────
  searchTab(
    FEATURE_KEYS.SETTINGS,
    '',
    'My User Profile & Security',
    'profile account password security my details photo employee information email username',
    {
      key: 'tab-user-profile',
      url: '/pages/profile',
      module: 'Account',
      breadcrumbs: ['Account', 'Profile Details'],
      icon: 'ri:user-settings-line',
    }
  ),
];

/**
 * Flatten a menu tree into searchable page entries enriched with `FEATURES_REGISTRY`
 * keywords and full titles.
 */
export function flattenMenuItems(
  items,
  parentBreadcrumb = [],
  parentIcon = null,
  topModuleName = null,
  topModuleKey = null
) {
  let result = [];
  if (!Array.isArray(items)) return result;

  for (const item of items) {
    if (item.isTitle) continue;

    const currentBreadcrumb = [...parentBreadcrumb, item.label];
    const currentIcon = item.icon || parentIcon || 'ri:file-list-3-line';
    const currentModule = topModuleName || item.label;
    const currentModuleKey = topModuleKey || item.key;

    if (item.url && !item.url.includes('/:')) {
      const feature = findRegistryFeature(item);
      const urlClean = item.url.replace(/[\/\-_?=&]/g, ' ');
      const registryKeywords = Array.isArray(feature?.keywords) ? feature.keywords.join(' ') : '';
      const registryFullLabel =
        feature?.label && feature.label !== item.label ? feature.label : '';

      result.push({
        key: item.key || item.url,
        label: item.label,
        url: item.url,
        icon: currentIcon,
        module: currentModule,
        moduleKey: currentModuleKey,
        parentKey: item.parentKey,
        breadcrumbs: currentBreadcrumb,
        searchTerms: `${item.label} ${registryFullLabel} ${currentModule} ${currentBreadcrumb.join(' ')} ${urlClean} ${item.key || ''} ${registryKeywords}`.toLowerCase(),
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
}

/**
 * Determine whether the current user is allowed to see a searchable item.
 */
export function canViewSearchItem(
  item,
  { isSuperUser = false, menuPermissions = {}, protectedPermissionsMap = DEFAULT_PROTECTED_PERMISSIONS } = {}
) {
  if (!item) return false;
  if (isSuperUser) return true;

  const { key, parentKey, moduleKey } = item;

  // Always allow public features (e.g. Employee Workspace, Settings/Profile)
  if (
    (key && isPublicFeature(key)) ||
    (parentKey && isPublicFeature(parentKey) && (!key || key.startsWith('tab-')))
  ) {
    return true;
  }

  // If permissions are not loaded yet or empty, trust the already-filtered menu tree
  if (!menuPermissions || Object.keys(menuPermissions).length === 0) {
    return true;
  }

  if (key && protectedPermissionsMap[key] !== undefined && !menuPermissions[key]) {
    return false;
  }
  if (parentKey && protectedPermissionsMap[parentKey] !== undefined && !menuPermissions[parentKey]) {
    return false;
  }
  if (moduleKey && protectedPermissionsMap[moduleKey] !== undefined && !menuPermissions[moduleKey]) {
    return false;
  }

  return true;
}

/**
 * Build the deduplicated, permission-filtered list of searchable pages + hidden sub-tabs + deep-link tabs.
 */
export function buildSearchablePages({
  menuSource = MENU_ITEMS,
  canView = () => true,
  fullMenuTree = MENU_ITEMS,
} = {}) {
  const flattenedVisible = flattenMenuItems(menuSource).filter(
    (item) => !EXCLUDED_HIDDEN_SEARCH_KEYS.has(item.key) && canView(item)
  );
  const accessibleTopKeys = new Set(
    (Array.isArray(menuSource) ? menuSource : [])
      .filter((n) => !n.isTitle && n.key)
      .map((n) => n.key)
  );

  // Include non-superseded `hideInMenu: true` sub-tab items from MENU_ITEMS whose parent
  // top-level group is accessible, so every hidden tab route is searchable without duplication.
  const visibleUrls = new Set(flattenedVisible.map((item) => item.url));
  const hiddenSubTabs = flattenMenuItems(fullMenuTree).filter((item) => {
    if (visibleUrls.has(item.url)) return false;
    if (EXCLUDED_HIDDEN_SEARCH_KEYS.has(item.key)) return false;
    if (item.moduleKey && !accessibleTopKeys.has(item.moduleKey)) return false;
    return canView(item);
  });

  const indexedUrls = new Set([...visibleUrls, ...hiddenSubTabs.map((item) => item.url)]);

  const allowedSupplements = SEARCH_TAB_ITEMS.filter((item) => {
    if (!canView(item)) return false;
    return !indexedUrls.has(item.url);
  }).map((item) => ({
    ...item,
    searchTerms: `${item.label} ${item.module || ''} ${(item.breadcrumbs || []).join(' ')} ${item.url ? item.url.replace(/[\/\-_?=&]/g, ' ') : ''} ${item.searchTerms || ''}`.toLowerCase(),
  }));

  const combined = [...flattenedVisible, ...hiddenSubTabs, ...allowedSupplements];
  const seen = new Set();
  const uniqueList = [];

  for (const item of combined) {
    if (!item || !item.url) continue;
    const dedupeKey = `${(item.label || '').trim().toLowerCase()}:::${(item.url || '').trim().toLowerCase()}`;
    if (!seen.has(dedupeKey)) {
      seen.add(dedupeKey);
      uniqueList.push(item);
    }
  }

  return uniqueList;
}

/**
 * Rank searchable pages against a user query (all whitespace-separated terms must match).
 */
export function scoreSearchResults(searchablePages, rawQuery, limit = 20) {
  const cleanQuery = (rawQuery || '').trim().toLowerCase();
  if (!cleanQuery) return [];

  const terms = cleanQuery.split(/\s+/).filter(Boolean);

  return searchablePages
    .map((item) => {
      let score = 0;
      const lowerLabel = (item.label || '').toLowerCase();
      const lowerBreadcrumbs = (item.breadcrumbs || []).join(' > ').toLowerCase();
      const haystack = item.searchTerms || '';

      if (lowerLabel === cleanQuery) {
        score += 100;
      } else if (lowerLabel.startsWith(cleanQuery)) {
        score += 60;
      } else if (lowerLabel.includes(cleanQuery)) {
        score += 40;
      }

      let allTermsMatch = true;
      for (const term of terms) {
        if (haystack.includes(term)) {
          score += 15;
          if (lowerLabel.includes(term)) score += 10;
          if (lowerBreadcrumbs.includes(term)) score += 5;
        } else {
          allTermsMatch = false;
        }
      }

      if (!allTermsMatch) {
        score = 0;
      }

      return { ...item, score };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

export { PUBLIC_FEATURES };
