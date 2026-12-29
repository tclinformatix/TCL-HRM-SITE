import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as coreExports from '@/core';

const ROOT = process.cwd();
const ADMIN_DIR = path.join(ROOT, 'src', 'app', '(admin)');

const walkFiles = (dir, { includeTests = false, excludeDirs = [] } = {}, out = []) => {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!includeTests && entry.name === '__tests__') continue;
      if (entry.name === 'node_modules') continue;
      if (excludeDirs.includes(entry.name)) continue;
      walkFiles(full, { includeTests, excludeDirs }, out);
    } else {
      out.push(full);
    }
  }
  return out;
};

/**
 * Modules locked into the Single-Source-of-Truth @/core architecture (A-H).
 * Appended at the end of each signed-off module phase (starting in Phase 1.2).
 *
 * Entry shape:
 * {
 *   path: 'requisition-management/requisition-reports',
 *   arch: 'C', // 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H'
 *   allowLegacy?: false,
 * }
 */
export const VERIFIED_MODULES = [
  // Phase 1.2 — Arch C: All 9 ERP Report Hubs & Explorers
  { path: 'project-management/project-reports', arch: 'C' },
  { path: 'project-management/project-financial-reports', arch: 'C' },
  { path: 'requisition-management/requisition-reports', arch: 'C' },
  { path: 'procurement-management/procurement-reports', arch: 'C' },
  { path: 'sales-management/sales-reports', arch: 'C' },
  { path: 'production-management/production-reports', arch: 'C' },
  { path: 'accounting/accounting-reports', arch: 'C' },
  { path: 'inventory-management/inventory-reports', arch: 'C' },
  { path: 'planning-forecasting/analytics', arch: 'C' },

  // Phase 1.3 — Arch B (Batch 1): Signatory, Vendor & Project Masters
  { path: 'erp-signatory/erp-signatory-layers', arch: 'B' },
  { path: 'vendor-management/vendor-types', arch: 'B' },
  { path: 'project-management/project-works', arch: 'B' },
  { path: 'project-management/project-signatory', arch: 'B' },

  // Phase 1.4 — Arch B (Batch 2): Inventory & Sales Masters
  { path: 'inventory-management/batch', arch: 'B' },
  { path: 'inventory-management/serial', arch: 'B' },
  { path: 'inventory-management/adjustment-reason-accounts', arch: 'B' },
  { path: 'sales-management/customer-groups', arch: 'B' },
  { path: 'sales-management/payment-terms', arch: 'B' },
  { path: 'sales-management/write-offs', arch: 'B', readOnlyWorkflowQueue: true },

  // Phase 1.5 — Arch B (Batch 3): Accounting Masters & Cash/EFT
  { path: 'accounting/voucher-type-management', arch: 'B' },
  { path: 'accounting/cash-management', arch: 'B' },
  { path: 'accounting/electronic-banking', arch: 'B' },

  // Phase 2.1 — Arch A (Batch 1): Signatory Engine & Vendors
  { path: 'erp-signatory/erp-signatory-engine', arch: 'A' },
  { path: 'vendor-management/vendors', arch: 'A' },

  // Phase 2.2 — Arch A (Batch 2): Asset Categories, Signatory & Requests
  { path: 'asset-management/asset-category', arch: 'A' },
  { path: 'asset-management/asset-sub-category', arch: 'A' },
  { path: 'asset-management/asset-subcategory-signatory', arch: 'A' },
  { path: 'asset-management/all-asset-requests', arch: 'A' },
  { path: 'asset-management/my-asset-requests', arch: 'A' },
  { path: 'asset-management/all-asset-return-requests', arch: 'A' },
  { path: 'asset-management/my-asset-return-requests', arch: 'A' },

  // Phase 2.3 — Arch A (Batch 3): Asset Core & Operational Logs
  { path: 'asset-management/asset', arch: 'A' },
  { path: 'asset-management/asset-assignment', arch: 'A' },
  { path: 'asset-management/asset-meter-reading', arch: 'A' },
  { path: 'asset-management/asset-fuel-log', arch: 'A' },
  { path: 'asset-management/asset-work-log', arch: 'A' },
  { path: 'asset-management/asset-maintenance-plan', arch: 'A' },

  // Phase 2.4 — Arch A (Batch 4): Project Core Masters
  { path: 'project-management/project-types', arch: 'A' },
  { path: 'project-management/work-type', arch: 'A' },
  { path: 'project-management/project', arch: 'A' },

  // Phase 2.5 — Arch A (Batch 5): Inventory Masters & Warehouses
  { path: 'inventory-management/unit-of-measurement', arch: 'A' },
  { path: 'inventory-management/uom-conversion', arch: 'A' },
  { path: 'inventory-management/item-category', arch: 'A' },
  { path: 'inventory-management/item-sub-category', arch: 'A' },
  { path: 'inventory-management/item', arch: 'A' },
  { path: 'inventory-management/warehouse-management', arch: 'A' },

  // Phase 2.6 — Arch A (Batch 6): Procurement, Sales & Production Entities
  { path: 'procurement-management/terms-and-conditions', arch: 'A' },
  { path: 'procurement-management/raised-requisitions-for-purchase', arch: 'A' },
  { path: 'sales-management/customers', arch: 'A' },
  { path: 'sales-management/intercompany', arch: 'A' },
  { path: 'production-management/work-centers', arch: 'A' },
  { path: 'production-management/routings', arch: 'A' },
  { path: 'production-management/production-costing', arch: 'A' },

  // Phase 2.7 — Arch A (Batch 7): Planning Standalone Entities
  { path: 'planning-forecasting/calendars', arch: 'A' },
  { path: 'planning-forecasting/projects', arch: 'A', excludeDirs: ['[code]'] },
  { path: 'planning-forecasting/resources/[id]', arch: 'A' },

  // Phase 3.2 — Arch F: Company-Singleton Configuration Modules
  { path: 'sales-management/sales-configuration', arch: 'F' },
  { path: 'production-management/production-configuration', arch: 'F' },
  { path: 'procurement-management/procurement-accounting-config', arch: 'F' },
  { path: 'accounting/payroll-accounting-config', arch: 'F' },

  // Phase 4.2 — Arch G: Hierarchical Tree & Grouped List Modules
  { path: 'accounting/chart-of-accounts', arch: 'G' },
  { path: 'project-management/work-breakdown', arch: 'G' },
  {
    path: 'project-management/budget-management/budget-items',
    arch: 'G',
    excludeDirs: ['[budgetHeaderId]'],
  },
  { path: 'planning-forecasting/structure/_features/hierarchy', arch: 'G' },

  // Phase 5.1 — Arch D (Wave 1): Inventory Receiving & Issue Documents
  { path: 'inventory-management/opening-stock', arch: 'D' },
  { path: 'inventory-management/manage-meterials-received', arch: 'D' },
  { path: 'inventory-management/qc-inspection', arch: 'D' },
  { path: 'inventory-management/debit-note', arch: 'D' },
  { path: 'inventory-management/material-issue', arch: 'D' },

  // Phase 5.2 — Arch D (Wave 2): Inventory Adjustments/Transfers & Requisition Suite
  { path: 'inventory-management/stock-adjustment', arch: 'D' },
  { path: 'inventory-management/physical-count', arch: 'D' },
  { path: 'inventory-management/stock-transfer', arch: 'D' },
  {
    path: 'requisition-management/requisition-list',
    arch: 'D',
    sharedDetailPath: 'requisition-management/requisition-details',
  },
  { path: 'requisition-management/approved-requisitions', arch: 'D' },
  { path: 'requisition-management/requisition-details', arch: 'D' },

  // Phase 5.3 — Arch D (Wave 3): Accounting Financial Documents
  {
    path: 'accounting/voucher-management',
    arch: 'D',
    sharedDetailPath: 'accounting/voucher-details',
  },
  { path: 'accounting/voucher-details', arch: 'D' },
  { path: 'accounting/payment-management', arch: 'D' },
  { path: 'accounting/receipt-management', arch: 'D' },

  // Phase 5.4 — Arch D (Wave 4): Procurement Sourcing & Purchase Order
  { path: 'procurement-management/request-for-quotation', arch: 'D' },
  { path: 'procurement-management/supplier-quotation', arch: 'D' },
  { path: 'procurement-management/comparative-statement', arch: 'D' },
  { path: 'procurement-management/purchase-order', arch: 'D' },

  // Phase 5.5 — Arch D (Wave 5): Procurement AP & Project BOQ / Budget
  { path: 'procurement-management/vendor-bill', arch: 'D' },
  { path: 'procurement-management/vendor-adjustment', arch: 'D' },
  { path: 'project-management/boq-management', arch: 'D' },
  {
    path: 'project-management/budget-management',
    arch: 'D',
    excludeDirs: ['budget-items'],
    sharedDetailPath: 'project-management/budget-management/budget-items/[budgetHeaderId]',
  },
  { path: 'project-management/budget-management/budget-items/[budgetHeaderId]', arch: 'D' },

  // Phase 5.6 — Arch D (Wave 6): Sales O2C Core Documents
  { path: 'sales-management/price-lists', arch: 'D' },
  {
    path: 'sales-management/quotations',
    arch: 'D',
    sharedDetailPath: 'sales-management/_shared',
  },
  {
    path: 'sales-management/sales-orders',
    arch: 'D',
    sharedDetailPath: 'sales-management/_shared',
  },
  { path: 'sales-management/deliveries', arch: 'D' },

  // Phase 5.7 — Arch D (Wave 7): Sales Invoicing, Returns & Notes
  { path: 'sales-management/sales-invoices', arch: 'D' },
  { path: 'sales-management/sales-returns', arch: 'D' },
  {
    path: 'sales-management/credit-notes',
    arch: 'D',
    sharedDetailPath: 'sales-management/_shared',
  },
  {
    path: 'sales-management/debit-notes',
    arch: 'D',
    sharedDetailPath: 'sales-management/_shared',
  },

  // Phase 5.8 — Arch D (Wave 8): Production Manufacturing Documents
  { path: 'production-management/bom', arch: 'D' },
  { path: 'production-management/production-orders', arch: 'D' },
  { path: 'production-management/production-execution/receipts/[id]', arch: 'D' },
  { path: 'production-management/overhead-true-up', arch: 'D' },

  // Phase 5.9 — Arch D (Wave 9): Planning Construction Documents
  { path: 'planning-forecasting/construction/contracts/[id]', arch: 'D' },
  { path: 'planning-forecasting/construction/vo/[id]', arch: 'D' },
  { path: 'planning-forecasting/construction/ipc/[id]', arch: 'D' },
  { path: 'planning-forecasting/construction/ra/[id]', arch: 'D' },
  { path: 'planning-forecasting/construction/revrec/[id]', arch: 'D' },
  { path: 'planning-forecasting/construction/packages/[id]', arch: 'D' },
  { path: 'planning-forecasting/construction/daily-progress/[id]', arch: 'D' },
  { path: 'planning-forecasting/construction/wip-relief/[id]', arch: 'D' },

  // Phase 6.1 — Arch E (Wave 1): Accounting Operational Hubs
  { path: 'accounting/bank-management', arch: 'E' },
  { path: 'accounting/bank-reconciliation', arch: 'E' },
  { path: 'accounting/cheque-management', arch: 'E' },

  // Phase 6.2 — Arch E (Wave 2): Accounting Configuration Mega-Hub
  { path: 'accounting/accounting-configuration', arch: 'E' },

  // Phase 6.3 — Arch E (Wave 3): Inventory, Sales & Production Hubs
  { path: 'inventory-management/stock-management', arch: 'E' },
  { path: 'inventory-management/gl-reconciliation', arch: 'E' },
  { path: 'sales-management/receivables', arch: 'E' },
  { path: 'sales-management/revenue', arch: 'E' },
  {
    path: 'production-management/production-execution',
    arch: 'E',
    excludeDirs: ['receipts'],
  },

  // Phase 6.4 — Arch E (Wave 4): Planning Structure, Resources & Construction Hubs
  {
    path: 'planning-forecasting/structure',
    arch: 'E',
    excludeDirs: ['hierarchy'],
  },
  {
    path: 'planning-forecasting/resources',
    arch: 'E',
    excludeDirs: ['[id]'],
  },
  {
    path: 'planning-forecasting/construction',
    arch: 'E',
    excludeDirs: [
      'contracts',
      'vo',
      'ipc',
      'ra',
      'revrec',
      'packages',
      'daily-progress',
      'wip-relief',
    ],
  },

  // Phase 6.5 — Arch E (Wave 5): Planning 11-Tab Project Workspace & 10 Nested Detail Routes
  { path: 'planning-forecasting/projects/[code]', arch: 'E' },

  // HRM — Arch E: Payroll Records (by pay period, by run, by employee)
  { path: 'payroll/payroll-record-management', arch: 'E' },

  // Phase 7.1 — Arch H (Batch 1): Sales & Requisition Specialized Workbenches
  { path: 'sales-management/collections', arch: 'H' },
  { path: 'requisition-management/requisition-summarizer', arch: 'H' },
  { path: 'requisition-management/daily-site-requisitions', arch: 'H' },

  // Phase 7.2 — Arch H (Batch 2): Planning, Production & Accounting Visual Workbenches
  { path: 'planning-forecasting/cockpit', arch: 'H' },
  { path: 'production-management/mrp', arch: 'A' },

  // Permissions — Arch A & H: Role Management, Employee Permissions, Default Permissions
  { path: 'permissions/role-management', arch: 'A' },
  { path: 'permissions/employee-permissions', arch: 'A' },
  { path: 'permissions/default-permissions', arch: 'H' },
];

const ARCH_REQUIRED_CORE_PRIMITIVE = {
  A: /\b(CrudListPage|CrudDetailsPage|useCrudList|useCrudDetails)\b/,
  B: /\b(CrudListPage|CrudFormModal|CrudModal|useCrudList)\b/,
  C: /\b(ReportHubPage|ReportExplorerFrame|defineReportConfig)\b/,
  D: /\b(RHFLineItemsGrid|CrudDocumentLinesSection|DocumentTotalsCard|AccountingTraceCard|GLPreviewPanel|DocumentAttachmentsSection)\b/,
  E: /\b(CrudWorkspaceHub|useWorkspaceScope|CrudTabs|CrudTabTable)\b/,
  F: /\b(CrudConfigPage)\b/,
  G: /(?:\b(?:CrudTreeListPage|useLazyTree|CrudTreeTable|CrudGroupedTable)\b|\bviewMode\s*=\s*['"](?:tree|grouped)['"])/,
  H: /\b(CrudWorkbenchPage)\b/,
};

/**
 * Pure validator used both on VERIFIED_MODULES and in self-tests to prove
 * violations are caught reliably.
 */
export function findArchitectureViolations(relFile, src, { arch, readOnlyWorkflowQueue = false } = {}) {
  const violations = [];

  if (/@hookform\/resolvers\/zod/.test(src)) {
    violations.push(`${relFile}: imports @hookform/resolvers/zod (must use zodResolver from @/core)`);
  }

  if (/@\/legacy\//.test(src)) {
    violations.push(`${relFile}: imports from @/legacy/ in a verified module`);
  }

  if (/\bfetch\s*\(/.test(src)) {
    violations.push(`${relFile}: uses raw fetch() instead of erpHttp / @/core API factory`);
  }

  if (/\bfrom\s+['"]@\/utils\/httpClient['"]/.test(src) && /\bhttp\b/.test(src) && !/\berpHttp\b/.test(src)) {
    violations.push(`${relFile}: imports HRM http instead of erpHttp`);
  }

  if (/\brender\s*:\s*formatDateText\b/.test(src)) {
    violations.push(`${relFile}: bare render: formatDateText passes row as 2nd fallback arg (use render: (v) => formatDateText(v))`);
  }

  const normalizedRel = relFile.replace(/\\/g, '/');

  if (/\berpMoney\s*\(/.test(src)) {
    violations.push(`${relFile}: erpMoney is an arithmetic object, not a function (use formatAmount from @/core for formatting)`);
  }

  if (arch && /new\s+Date\s*\(\s*\)\s*\.toISOString\s*\(\s*\)\s*\.(?:slice\s*\(\s*0\s*,\s*10\s*\)|split\s*\(\s*['"]T['"]\s*\))/.test(src)) {
    violations.push(`${relFile}: uses UTC date slice/split instead of todayDhaka() from @/core`);
  }

  if (arch && /<Modal\b/.test(src)) {
    violations.push(`${relFile}: uses raw react-bootstrap <Modal> instead of AppModal / CrudModal / CrudFormModal`);
  }

  if ((arch === 'A' || arch === 'B') && /<Form\.Select\b/.test(src)) {
    violations.push(`${relFile}: uses raw <Form.Select> instead of RHFDropdown / RHFSearchableDropdown`);
  }

  if (arch && normalizedRel.endsWith('/page.jsx') && /<Suspense\b/.test(src)) {
    violations.push(`${relFile}: page.jsx must not add redundant <Suspense> wrapper (admin layout owns Suspense)`);
  }

  if (arch && normalizedRel.endsWith('/form.config.js') && /\blookupFn\s*:/.test(src) && !/getLookups/.test(src)) {
    violations.push(`${relFile}: form.config.js must use /utils/ via DROPDOWN_REGISTRY instead of custom lookupFn (unless System B /lookups/)`);
  }

  // Prevent hiding RHFCompanyField on edit in form.config.js (breaks company-scoped edit dropdowns)
  if (arch && normalizedRel.endsWith('/form.config.js')) {
    const companyFieldBlock = src.match(/\{\s*name:\s*['"]company['"][\s\S]*?\}/);
    if (companyFieldBlock && /\bhidden\s*:/.test(companyFieldBlock[0])) {
      violations.push(`${relFile}: company field must use editDisabled: true instead of hidden (so Edit dropdowns retain companyId)`);
    }
  }
  if (arch && /\b(?:createModalProps|editModalProps)\s*=\s*\{\{[^}]*\bcompanyId\s*:/.test(src)) {
    violations.push(`${relFile}: passes companyId inside createModalProps/editModalProps`);
  }
  if (arch && /<(?:Create|Edit)[A-Za-z0-9_]*Modal\b[^>]*\bcompanyId\s*=/.test(src)) {
    violations.push(`${relFile}: passes companyId={...} to Create/Edit modal instead of autonomous RHFCompanyField`);
  }

  // Enforce declarative Arch A contract on root page.jsx and [id]/[pk]/page.jsx
  const isRootModulePage =
    normalizedRel.endsWith('/page.jsx') &&
    !normalizedRel.endsWith('/[id]/page.jsx') &&
    !/\/\[[^/]+\]\//.test(normalizedRel);
  const isDetailPage = /\/\[[^/]+\]\/page\.jsx$/.test(normalizedRel);

  if (arch === 'A' && isRootModulePage) {
    if (!/\bCrudListPage\b/.test(src) || !/\buseCrudList\b/.test(src)) {
      violations.push(`${relFile}: Arch A page.jsx must use CrudListPage + useCrudList (no imperative page shell)`);
    }
    const imperativeLeaks = ['useCompanySolver', 'ModuleActionModals', 'ModuleGuard', 'PageTitle']
      .filter((sym) => new RegExp(`\\b${sym}\\b`).test(src));
    if (/\buseFeaturePermissions\s*\(\s*[A-Z0-9_]+_CONFIG\b/.test(src)) {
      imperativeLeaks.push('useFeaturePermissions(*_CONFIG)');
    }
    if (imperativeLeaks.length > 0) {
      violations.push(`${relFile}: Arch A page.jsx must not hand-roll ${imperativeLeaks.join(', ')} (CrudListPage owns these)`);
    }
    if (/\bconst\s+actions\s*=\s*useMemo\s*\(/.test(src)) {
      violations.push(`${relFile}: Arch A page.jsx must keep row actions in config.listActions or use*TableConfig, not inline const actions = useMemo(...)`);
    }
  }

  if (arch === 'A') {
    const deletedModals = [
      'CreateEngineModal',
      'EditEngineModal',
      'CreateLayerModal',
      'EditLayerModal',
      'ViewLayerModal',
      'CapabilityMetaModal',
      'AssetCategoryModal',
      'AssetSubCategoryModal',
      'AssetAssignModal',
      'AssetAssignmentModal',
      'AssetMeterReadingModal',
      'AssetFuelLogModal',
      'AssetMaintenancePlanModal',
      'AssetFuelLogStats',
      'AssetWorkLogStats',
      'AssetMaintenancePlanStats',
      'ProjectTypeModal',
      'WorkTypeModal',
      'WorkTypeStatsStrip',
      'CreateUomModal',
      'CreateCategoryModal',
      'CreateSubCategoryModal',
      'SupplierLinkModal',
      'CreateWarehouseModal',
      'CreateBinLocationModal',
      'RaisedRequisitionEditModal',
      'CalendarFilters',
      'CreateCalendarModal',
      'CalendarTabsSection',
      'ProjectFilters',
      'AddRateModal',
      'AddSkillModal',
    ].filter((sym) => new RegExp(`\\b${sym}\\b`).test(src));
    if (deletedModals.length > 0) {
      violations.push(`${relFile}: Arch A module must not reference deleted legacy modals/stats (${deletedModals.join(', ')})`);
    }
  }

  if (arch === 'A' && isDetailPage) {
    if (!/\bCrudDetailsPage\b/.test(src)) {
      violations.push(`${relFile}: Arch A detail page.jsx must use CrudDetailsPage`);
    }
    if (/\bBoundEditModal\b/.test(src) && /\bcompanyId\b/.test(src)) {
      violations.push(`${relFile}: Arch A detail page.jsx must not wrap BoundEditModal with companyId prop`);
    }
  }

  // Enforce declarative Arch B page contract on module root page.jsx
  if (arch === 'B' && normalizedRel.endsWith('/page.jsx')) {
    if (!/\bCrudListPage\b/.test(src) || !/\buseCrudList\b/.test(src)) {
      violations.push(`${relFile}: Arch B page.jsx must use CrudListPage + useCrudList (no imperative page shell)`);
    }
    const imperativeLeaks = ['useCompanySolver', 'ModuleActionModals', 'CrudTabTable', 'ModuleGuard', 'PageTitle']
      .filter((sym) => new RegExp(`\\b${sym}\\b`).test(src));
    if (/\buseFeaturePermissions\s*\(\s*[A-Z0-9_]+_CONFIG\b/.test(src)) {
      imperativeLeaks.push('useFeaturePermissions(*_CONFIG)');
    }
    if (imperativeLeaks.length > 0) {
      violations.push(`${relFile}: Arch B page.jsx must not hand-roll ${imperativeLeaks.join(', ')} (CrudListPage owns these)`);
    }
    if (!readOnlyWorkflowQueue && !/\bformConfig\s*=/.test(src)) {
      violations.push(`${relFile}: Arch B page.jsx must pass declarative formConfig={...} to CrudListPage`);
    }
    if (readOnlyWorkflowQueue && !/\bdetailConfig\s*=/.test(src)) {
      violations.push(`${relFile}: Arch B workflow queue page.jsx must pass declarative detailConfig={...} to CrudListPage`);
    }
    if (/\b(?:CreateModal|EditModal)\s*=/.test(src)) {
      violations.push(`${relFile}: Arch B page.jsx must use declarative formConfig={...} instead of CreateModal/EditModal`);
    }
    if (/\bdetailConfig\s*=/.test(src) && /<CrudDetailModal\b/.test(src)) {
      violations.push(`${relFile}: Arch B page.jsx must not render a duplicate <CrudDetailModal> when detailConfig is passed to CrudListPage`);
    }
    if (/\bconst\s+actions\s*=\s*useMemo\s*\(/.test(src)) {
      violations.push(`${relFile}: Arch B page.jsx must keep row actions in config.listActions or use*TableConfig, not inline const actions = useMemo(...)`);
    }
  }

  // Enforce declarative Arch D (Multi-Line Commercial & Financial Document) contract
  if (arch === 'D') {
    const legacyDocumentComponents = [
      'SalesDocumentModal',
      'SalesLinesEditor',
      'PickLinesModal',
      'ReasonModal',
      'DocumentLinesTable',
      'SalesTotals',
      'NoteDetail',
      'ReverseGrnModal',
      'ReverseMaterialIssueModal',
      'ReverseStockAdjustmentModal',
      'ReverseStockTransferModal',
    ].filter((sym) => new RegExp(`\\b${sym}\\b`).test(src));
    if (legacyDocumentComponents.length > 0) {
      violations.push(
        `${relFile}: Arch D module must use @/core document primitives instead of legacy ${legacyDocumentComponents.join(', ')}`
      );
    }
    if (isDetailPage && !/\bCrudDetailsPage\b/.test(src)) {
      violations.push(`${relFile}: Arch D detail page.jsx must use CrudDetailsPage`);
    }
  }

  // Enforce declarative Arch E (Multi-Tab & Hierarchical Workspace Hub) contract
  if (arch === 'E') {
    const legacyHubPrimitives = [
      'CompanySelector',
      'useTabState',
      'PageAccessGuard',
      'ModuleStateGuard',
    ].filter((sym) => new RegExp(`\\b${sym}\\b`).test(src));
    if (legacyHubPrimitives.length > 0) {
      violations.push(
        `${relFile}: Arch E module must use CrudWorkspaceHub / useWorkspaceScope instead of legacy ${legacyHubPrimitives.join(', ')}`
      );
    }
    if (/\bcomponent\s*:\s*\(\s*\)\s*=>/.test(src)) {
      violations.push(
        `${relFile}: Arch E tab descriptor must pass a stable component reference (or render: (ctx) => ...) instead of inline component: () => ... (causes React tab remount bug)`
      );
    }
    if (isRootModulePage && !/\bCrudWorkspaceHub\b/.test(src)) {
      violations.push(`${relFile}: Arch E page.jsx must render CrudWorkspaceHub from @/core`);
    }
  }

  // Enforce declarative Arch F (Company-Singleton Configuration) contract
  if (arch === 'F') {
    if (/\bCompanyConfigPage\b/.test(src)) {
      violations.push(`${relFile}: Arch F module must use CrudConfigPage from @/core instead of legacy CompanyConfigPage`);
    }
    if (isRootModulePage && !/\bCrudConfigPage\b/.test(src)) {
      violations.push(`${relFile}: Arch F page.jsx must render CrudConfigPage from @/core`);
    }
  }

  // Enforce declarative Arch G (Hierarchical Tree & Grouped List) contract
  if (arch === 'G') {
    if (/\bTreeTableView\b/.test(src)) {
      violations.push(`${relFile}: Arch G module must use CrudTreeTable / CrudTreeListPage from @/core instead of legacy TreeTableView`);
    }
    if (/\bGroupedSmartTableSection\b/.test(src)) {
      violations.push(`${relFile}: Arch G module must use CrudGroupedTable / CrudListPage viewMode="grouped" from @/core instead of legacy GroupedSmartTableSection`);
    }
    if (
      isRootModulePage &&
      !/\b(CrudTreeListPage|CrudTreeTable|CrudGroupedTable)\b/.test(src) &&
      !/\bviewMode\s*=\s*['"](?:tree|grouped)['"]/.test(src)
    ) {
      violations.push(`${relFile}: Arch G page.jsx must render CrudTreeListPage or CrudListPage with viewMode="tree"|"grouped"`);
    }
  }

  // Enforce declarative Arch H (Specialized Interactive Workbench) contract
  if (arch === 'H') {
    const legacyWorkbenchPrimitives = [
      'CompanySelector',
      'CompanyFilter',
      'PageAccessGuard',
      'ModuleStateGuard',
      'ReasonModal',
      'DocumentParts',
    ].filter((sym) => new RegExp(`\\b${sym}\\b`).test(src));
    if (legacyWorkbenchPrimitives.length > 0) {
      violations.push(
        `${relFile}: Arch H workbench must use CrudWorkbenchPage / WorkflowActionModal instead of legacy ${legacyWorkbenchPrimitives.join(', ')}`
      );
    }
    if (isRootModulePage && !/\bCrudWorkbenchPage\b/.test(src)) {
      violations.push(`${relFile}: Arch H page.jsx must render CrudWorkbenchPage from @/core`);
    }
  }

  // Validate named imports from @/core resolve to real exports
  const importRegex = /import\s*\{([^}]*)\}\s*from\s*['"]@\/core['"]/g;
  let match;
  while ((match = importRegex.exec(src)) !== null) {
    const cleaned = match[1].replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    const names = cleaned
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => s.replace(/^type\s+/, '').split(/\s+as\s+/)[0].trim())
      .filter(Boolean);

    for (const name of names) {
      if (coreExports[name] === undefined) {
        violations.push(`${relFile}: imports non-existent @/core export "${name}"`);
      }
    }
  }

  if (arch && ARCH_REQUIRED_CORE_PRIMITIVE[arch] && relFile.endsWith('page.jsx')) {
    // Allow detail/list pages within a verified module as long as at least one
    // core engine primitive for the declared architecture is used across the module.
  }

  return violations;
};

describe('ERP Architecture Compliance Guard (Phase 0.2+)', () => {
  describe('Repo-Wide Baseline Invariants', () => {
    const adminCodeFiles = walkFiles(ADMIN_DIR).filter((f) => /\.(js|jsx|ts|tsx)$/.test(f));

    it('contains zero stray .txt files inside src/app/', () => {
      const txtFiles = walkFiles(path.join(ROOT, 'src', 'app'), { includeTests: true })
        .filter((f) => f.endsWith('.txt'))
        .map((f) => path.relative(ROOT, f));
      expect(txtFiles).toEqual([]);
    });

    it('resolves every named @/core import across src/app/(admin) to a real export', () => {
      const violations = [];
      for (const file of adminCodeFiles) {
        const rel = path.relative(ROOT, file);
        const src = fs.readFileSync(file, 'utf8');
        const bad = findArchitectureViolations(rel, src).filter((v) =>
          v.includes('non-existent @/core export')
        );
        violations.push(...bad);
      }
      expect(violations).toEqual([]);
    });

    it('uses @/core zodResolver instead of @hookform/resolvers/zod across src/app/(admin)', () => {
      const violations = [];
      for (const file of adminCodeFiles) {
        const rel = path.relative(ROOT, file);
        const src = fs.readFileSync(file, 'utf8');
        const bad = findArchitectureViolations(rel, src).filter((v) =>
          v.includes('@hookform/resolvers/zod')
        );
        violations.push(...bad);
      }
      expect(violations).toEqual([]);
    });
  });

  describe('Guard Self-Test (Proves Violations Are Caught)', () => {
    it('flags @hookform/resolvers/zod, raw fetch(), @/legacy/, HRM http, and missing @/core exports', () => {
      const badSample = `
        import { zodResolver } from '@hookform/resolvers/zod';
        import { useToast, CrudListPage } from '@/core';
        import OldModal from '@/legacy/OldModal';
        import { http } from '@/utils/httpClient';
        export async function load() { return fetch('/api/test'); }
      `;
      const violations = findArchitectureViolations('sample/page.jsx', badSample);
      expect(violations.some((v) => v.includes('@hookform/resolvers/zod'))).toBe(true);
      expect(violations.some((v) => v.includes('@/legacy/'))).toBe(true);
      expect(violations.some((v) => v.includes('raw fetch()'))).toBe(true);
      expect(violations.some((v) => v.includes('HRM http'))).toBe(true);
      expect(violations.some((v) => v.includes('non-existent @/core export "useToast"'))).toBe(true);
    });

    it('flags imperative Arch B page shells and companyId prop leaks', () => {
      const imperativePage = `
        import { ModuleGuard, CrudTabTable, useFeaturePermissions, useCompanySolver } from '@/core';
        export default function ImperativePage() {
          const { can } = useFeaturePermissions();
          const { companyId } = useCompanySolver();
          return <ModuleGuard><CrudTabTable editModalProps={{ companyId: crud.company }} /></ModuleGuard>;
        }
      `;
      const violations = findArchitectureViolations('mod/page.jsx', imperativePage, { arch: 'B' });
      expect(violations.some((v) => v.includes('CrudListPage + useCrudList'))).toBe(true);
      expect(violations.some((v) => v.includes('must not hand-roll'))).toBe(true);
      expect(violations.some((v) => v.includes('declarative formConfig'))).toBe(true);
      expect(violations.some((v) => v.includes('companyId inside createModalProps/editModalProps'))).toBe(true);
    });

    it('flags imperative Arch A list/detail pages, Suspense wrappers, and deleted modal imports', () => {
      const badList = `
        import { Suspense } from 'react';
        import { ModuleGuard, PageTitle, useCompanySolver } from '@/core';
        export default function BadList() {
          const { companyId } = useCompanySolver();
          return <Suspense fallback={null}><ModuleGuard><PageTitle title="Bad" /></ModuleGuard></Suspense>;
        }
      `;
      const listViolations = findArchitectureViolations('mod/page.jsx', badList, { arch: 'A' });
      expect(listViolations.some((v) => v.includes('CrudListPage + useCrudList'))).toBe(true);
      expect(listViolations.some((v) => v.includes('must not hand-roll'))).toBe(true);
      expect(listViolations.some((v) => v.includes('redundant <Suspense>'))).toBe(true);

      const badDetail = `
        import AssetCategoryModal from './modals/AssetCategoryModal';
        export default function BadDetail() { return <AssetCategoryModal />; }
      `;
      const detailViolations = findArchitectureViolations('mod/[pk]/page.jsx', badDetail, { arch: 'A' });
      expect(detailViolations.some((v) => v.includes('CrudDetailsPage'))).toBe(true);
      expect(detailViolations.some((v) => v.includes('deleted legacy modals/stats'))).toBe(true);

      const badUiPrimitives = `
        import { Modal, Form } from 'react-bootstrap';
        const today = new Date().toISOString().split('T')[0];
        export function Legacy() { return <Modal><Form.Select /></Modal>; }
      `;
      const uiViolations = findArchitectureViolations('mod/components/Legacy.jsx', badUiPrimitives, { arch: 'A' });
      expect(uiViolations.some((v) => v.includes('<Modal>'))).toBe(true);
      expect(uiViolations.some((v) => v.includes('<Form.Select>'))).toBe(true);
      expect(uiViolations.some((v) => v.includes('todayDhaka()'))).toBe(true);
    });

    it('flags legacy CompanyConfigPage and bypassed CrudConfigPage on Arch F modules', () => {
      const legacyConfigPage = `
        import CompanyConfigPage from '@/components/config/CompanyConfigPage';
        export default function BadConfigPage() { return <CompanyConfigPage />; }
      `;
      const violations = findArchitectureViolations('mod/page.jsx', legacyConfigPage, { arch: 'F' });
      expect(violations.some((v) => v.includes('legacy CompanyConfigPage'))).toBe(true);
      expect(violations.some((v) => v.includes('must render CrudConfigPage'))).toBe(true);
    });

    it('flags legacy TreeTableView / GroupedSmartTableSection and bypassed Arch G shells', () => {
      const legacyTreePage = `
        import TreeTableView from '@/components/table/TreeTableView';
        import GroupedSmartTableSection from '@/components/table/GroupedSmartTableSection';
        export default function BadTreePage() { return <><TreeTableView /><GroupedSmartTableSection /></>; }
      `;
      const violations = findArchitectureViolations('mod/page.jsx', legacyTreePage, { arch: 'G' });
      expect(violations.some((v) => v.includes('legacy TreeTableView'))).toBe(true);
      expect(violations.some((v) => v.includes('legacy GroupedSmartTableSection'))).toBe(true);
      expect(violations.some((v) => v.includes('must render CrudTreeListPage or CrudListPage'))).toBe(true);
    });

    it('flags legacy SalesLinesEditor/SalesDocumentModal and bypassed CrudDetailsPage on Arch D modules', () => {
      const legacyDocDetail = `
        import SalesLinesEditor from '@/components/sales/SalesLinesEditor';
        import SalesDocumentModal from '@/components/sales/SalesDocumentModal';
        export default function BadDocDetail() { return <><SalesLinesEditor /><SalesDocumentModal /></>; }
      `;
      const violations = findArchitectureViolations('mod/[id]/page.jsx', legacyDocDetail, { arch: 'D' });
      expect(violations.some((v) => v.includes('legacy SalesDocumentModal, SalesLinesEditor'))).toBe(true);
      expect(violations.some((v) => v.includes('Arch D detail page.jsx must use CrudDetailsPage'))).toBe(true);
    });

    it('flags legacy CompanySelector/useTabState, inline component: () => remount traps, and bypassed CrudWorkspaceHub on Arch E modules', () => {
      const legacyHubPage = `
        import CompanySelector from '@/components/ui/CompanySelector';
        import useTabState from '@/hooks/useTabState';
        const tabs = [{ key: 'a', component: () => <div /> }];
        export default function BadHubPage() { const [t] = useTabState('tab', 'a'); return <CompanySelector value={t} />; }
      `;
      const violations = findArchitectureViolations('hub/page.jsx', legacyHubPage, { arch: 'E' });
      expect(violations.some((v) => v.includes('legacy CompanySelector, useTabState'))).toBe(true);
      expect(violations.some((v) => v.includes('React tab remount bug'))).toBe(true);
      expect(violations.some((v) => v.includes('must render CrudWorkspaceHub'))).toBe(true);
    });

    it('flags legacy CompanyFilter/ReasonModal and bypassed CrudWorkbenchPage on Arch H modules', () => {
      const legacyWorkbenchPage = `
        import CompanyFilter from '@/components/ui/CompanyFilter';
        import { ReasonModal } from '@/components/sales/DocumentParts';
        export default function BadWorkbenchPage() { return <><CompanyFilter /><ReasonModal /></>; }
      `;
      const violations = findArchitectureViolations('wb/page.jsx', legacyWorkbenchPage, { arch: 'H' });
      expect(violations.some((v) => v.includes('legacy CompanyFilter, ReasonModal, DocumentParts'))).toBe(true);
      expect(violations.some((v) => v.includes('must render CrudWorkbenchPage'))).toBe(true);
    });
  });

  describe('VERIFIED_MODULES Architecture Lock', () => {
    it('exports a valid VERIFIED_MODULES registry array', () => {
      expect(Array.isArray(VERIFIED_MODULES)).toBe(true);
    });

    if (VERIFIED_MODULES.length > 0) {
      it.each(VERIFIED_MODULES)('enforces Arch $arch compliance on $path', (entry) => {
        const modDir = path.join(ADMIN_DIR, entry.path);
        expect(fs.existsSync(modDir), `Missing verified module dir: ${entry.path}`).toBe(true);

        const modFiles = walkFiles(modDir, { excludeDirs: entry.excludeDirs || [] }).filter((f) =>
          /\.(js|jsx|ts|tsx)$/.test(f)
        );
        expect(modFiles.length).toBeGreaterThan(0);

        const allViolations = [];
        let combinedSrc = '';
        for (const file of modFiles) {
          const rel = path.relative(ROOT, file);
          const src = fs.readFileSync(file, 'utf8');
          combinedSrc += '\n' + src;
          allViolations.push(...findArchitectureViolations(rel, src, entry));
        }

        expect(allViolations).toEqual([]);

        const reqRegex = ARCH_REQUIRED_CORE_PRIMITIVE[entry.arch];
        if (reqRegex) {
          let primitiveSearchSrc = combinedSrc;
          if (entry.sharedDetailPath) {
            const detailDir = path.join(ADMIN_DIR, entry.sharedDetailPath);
            expect(fs.existsSync(detailDir), `Missing sharedDetailPath: ${entry.sharedDetailPath}`).toBe(true);
            for (const f of walkFiles(detailDir).filter((file) => /\.(js|jsx|ts|tsx)$/.test(file))) {
              primitiveSearchSrc += '\n' + fs.readFileSync(f, 'utf8');
            }
          }
          expect(
            primitiveSearchSrc,
            `${entry.path} (Arch ${entry.arch}) must use its @/core engine primitive`
          ).toMatch(reqRegex);
        }
      });
    }

    it('keeps shared Planning APIs (planningApi & resourceApi) free of raw fetch()', () => {
      const apiFiles = [
        'src/app/(admin)/planning-forecasting/_shared/planningApi.js',
        'src/app/(admin)/planning-forecasting/resources/utils/resourceApi.js',
      ];
      for (const rel of apiFiles) {
        const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        expect(findArchitectureViolations(rel, src)).toEqual([]);
      }
    });

    it('retires legacy CompanyConfigPage.jsx and keeps embedded accounting-configuration GL panels on Arch F / erpHttp', () => {
      expect(
        fs.existsSync(path.join(ROOT, 'src/components/config/CompanyConfigPage.jsx')),
        'Legacy CompanyConfigPage.jsx must stay deleted'
      ).toBe(false);

      const embeddedConfigFiles = [
        'src/app/(admin)/accounting/accounting-configuration/steps/module-gl/ProcurementConfigPanel.jsx',
        'src/app/(admin)/accounting/accounting-configuration/steps/module-gl/TreasuryConfigForm.jsx',
        'src/app/(admin)/accounting/accounting-configuration/utils/moduleGLApi.js',
      ];
      for (const rel of embeddedConfigFiles) {
        const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        expect(findArchitectureViolations(rel, src, { arch: 'F' })).toEqual([]);
      }
    });

    it('retires legacy GroupedSmartTableSection & COA tree clones, and keeps structureApi + WBS picker compliant', () => {
      expect(
        fs.existsSync(path.join(ROOT, 'src/components/table/GroupedSmartTableSection.jsx')),
        'Legacy GroupedSmartTableSection.jsx must stay deleted'
      ).toBe(false);
      expect(
        fs.existsSync(path.join(ROOT, 'src/app/(admin)/accounting/chart-of-accounts/hooks/useLazyAccountTree.js')),
        'Legacy useLazyAccountTree.js must stay deleted'
      ).toBe(false);
      expect(
        fs.existsSync(path.join(ROOT, 'src/app/(admin)/accounting/chart-of-accounts/components/AccountTreeNode.jsx')),
        'Legacy AccountTreeNode.jsx must stay deleted'
      ).toBe(false);

      const structureApiRel = 'src/app/(admin)/planning-forecasting/structure/utils/structureApi.js';
      const structureApiSrc = fs.readFileSync(path.join(ROOT, structureApiRel), 'utf8');
      expect(findArchitectureViolations(structureApiRel, structureApiSrc)).toEqual([]);

      const wbsPickerRel = 'src/app/(admin)/project-management/boq-management/boq-items/modals/SelectWorkBreakdownModal.jsx';
      const wbsPickerSrc = fs.readFileSync(path.join(ROOT, wbsPickerRel), 'utf8');
      expect(findArchitectureViolations(wbsPickerRel, wbsPickerSrc, { arch: 'G' })).toEqual([]);
      expect(wbsPickerSrc).toMatch(/\buseLazyTree\b/);
    });

    it('retires legacy Phase 5.1 & 5.2 reverse reason modals (replaced by CrudDetailsPage requiresReason)', () => {
      const retiredModals = [
        'src/app/(admin)/inventory-management/manage-meterials-received/modals/ReverseGrnModal.jsx',
        'src/app/(admin)/inventory-management/material-issue/components/ReverseMaterialIssueModal.jsx',
        'src/app/(admin)/inventory-management/stock-adjustment/components/ReverseStockAdjustmentModal.jsx',
        'src/app/(admin)/inventory-management/stock-transfer/components/ReverseStockTransferModal.jsx',
      ];
      for (const rel of retiredModals) {
        expect(fs.existsSync(path.join(ROOT, rel)), `Legacy ${rel} must stay deleted`).toBe(false);
      }
    });

    it('keeps shared Sales O2C Arch D primitives compliant and retires legacy Sales document components (Phases 5.6–5.7)', () => {
      const sharedSalesFiles = [
        'src/app/(admin)/sales-management/_shared/salesO2cApi.js',
        'src/app/(admin)/sales-management/_shared/SalesDocumentComposerModal.jsx',
        'src/app/(admin)/sales-management/_shared/SalesPickLinesModal.jsx',
        'src/app/(admin)/sales-management/_shared/SalesLinesSection.jsx',
        'src/app/(admin)/sales-management/_shared/SalesNoteFormModal.jsx',
        'src/app/(admin)/sales-management/_shared/CreditFromInvoiceModal.jsx',
        'src/app/(admin)/sales-management/_shared/SalesNoteDetailTabs.jsx',
      ];
      for (const rel of sharedSalesFiles) {
        const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        expect(findArchitectureViolations(rel, src, { arch: 'D' })).toEqual([]);
      }

      const retiredSalesFiles = [
        'src/components/sales/SalesDocumentModal.jsx',
        'src/components/sales/SalesLinesEditor.jsx',
        'src/components/sales/QuotationModal.jsx',
        'src/components/sales/SalesOrderModal.jsx',
        'src/components/sales/DirectInvoiceModal.jsx',
        'src/components/sales/NewInvoiceModal.jsx',
        'src/components/sales/NewReturnModal.jsx',
        'src/components/sales/InvoiceRevenueParts.jsx',
        'src/components/sales/NoteDetail.jsx',
        'src/components/sales/NoteModals.jsx',
      ];
      for (const rel of retiredSalesFiles) {
        expect(fs.existsSync(path.join(ROOT, rel)), `Legacy ${rel} must stay deleted`).toBe(false);
      }
    });

    it('retires legacy Phase 5.8 Production manufacturing modals & panels and keeps receipt detail config compliant', () => {
      const receiptConfigRel = 'src/app/(admin)/production-management/production-execution/config/detail.config.js';
      const receiptConfigSrc = fs.readFileSync(path.join(ROOT, receiptConfigRel), 'utf8');
      expect(findArchitectureViolations(receiptConfigRel, receiptConfigSrc, { arch: 'D' })).toEqual([]);

      const retiredProductionFiles = [
        'src/components/production/BomModal.jsx',
        'src/components/production/BomCostPanel.jsx',
        'src/components/production/OrderModal.jsx',
        'src/components/production/IssueModal.jsx',
        'src/components/production/LogModal.jsx',
        'src/components/production/ReceiptModal.jsx',
        'src/components/production/OrderCostPanel.jsx',
        'src/components/production/TrueUpModal.jsx',
        'src/components/production/TrueUpLinesTable.jsx',
      ];
      for (const rel of retiredProductionFiles) {
        expect(fs.existsSync(path.join(ROOT, rel)), `Legacy ${rel} must stay deleted`).toBe(false);
      }
    });

    it('keeps Construction APIs/modals Arch D compliant and retires legacy planning GLPreviewPanel & line hooks (Phase 5.9)', () => {
      const constructionSupportFiles = [
        'src/app/(admin)/planning-forecasting/construction/utils/constructionApi.js',
        'src/app/(admin)/planning-forecasting/construction/utils/wipApi.js',
        'src/app/(admin)/planning-forecasting/construction/_features/subcontracts/utils/subcontractApi.js',
        'src/app/(admin)/planning-forecasting/construction/_features/site/utils/siteApi.js',
        'src/app/(admin)/planning-forecasting/construction/_shared/constructionGl.js',
        'src/app/(admin)/planning-forecasting/construction/_features/contracts/modals/MilestoneModal.jsx',
        'src/app/(admin)/planning-forecasting/construction/_features/vo/modals/VoLineModal.jsx',
        'src/app/(admin)/planning-forecasting/construction/_features/measurements/modals/CreateEditMeasurementModal.jsx',
        'src/app/(admin)/planning-forecasting/construction/_features/measurements/modals/ViewMeasurementModal.jsx',
        'src/app/(admin)/planning-forecasting/construction/_features/billing/ipc/modals/PostReceiptModal.jsx',
        'src/app/(admin)/planning-forecasting/construction/_features/billing/ra/modals/PayRaModal.jsx',
        'src/app/(admin)/planning-forecasting/construction/_features/billing/revrec/modals/RevRecModal.jsx',
        'src/app/(admin)/planning-forecasting/construction/_features/subcontracts/packages/modals/EditPackageModal.jsx',
        'src/app/(admin)/planning-forecasting/construction/_features/subcontracts/packages/modals/PackageLineModal.jsx',
        'src/app/(admin)/planning-forecasting/construction/_features/site/dpr/modals/DprModal.jsx',
        'src/app/(admin)/planning-forecasting/construction/_features/site/dpr/modals/DprLineModal.jsx',
        'src/app/(admin)/planning-forecasting/construction/_features/wip/relief/modals/EditReliefModal.jsx',
        'src/app/(admin)/planning-forecasting/construction/_features/wip/relief/modals/ReliefLineModal.jsx',
      ];
      for (const rel of constructionSupportFiles) {
        const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        expect(findArchitectureViolations(rel, src, { arch: 'D' })).toEqual([]);
      }

      const retiredConstructionFiles = [
        'src/components/planning/GLPreviewPanel.jsx',
        'src/app/(admin)/planning-forecasting/construction/_features/vo/hooks/useVoLinesTableConfig.js',
        'src/app/(admin)/planning-forecasting/construction/_features/subcontracts/packages/hooks/usePackageLinesTableConfig.js',
        'src/app/(admin)/planning-forecasting/construction/_features/site/dpr/hooks/useDprLinesTableConfig.js',
        'src/app/(admin)/planning-forecasting/construction/_features/wip/relief/hooks/useReliefLinesTableConfig.js',
      ];
      for (const rel of retiredConstructionFiles) {
        expect(fs.existsSync(path.join(ROOT, rel)), `Legacy ${rel} must stay deleted`).toBe(false);
      }
    });

    it('retires legacy Phase 6.1 Accounting hub inner wrappers (replaced by CrudWorkspaceHub)', () => {
      const retiredHubWrappers = [
        'src/app/(admin)/accounting/bank-reconciliation/components/ReconciliationManagement.jsx',
        'src/app/(admin)/accounting/cheque-management/components/ChequeManagement.jsx',
      ];
      for (const rel of retiredHubWrappers) {
        expect(fs.existsSync(path.join(ROOT, rel)), `Legacy ${rel} must stay deleted`).toBe(false);
      }
    });

    it('keeps Phase 6.3 QC/Stock-Adj hubs on CrudWorkspaceHub and Sales Receivables/Revenue shared tabs compliant', () => {
      const dualArchHubs = [
        'src/app/(admin)/inventory-management/qc-inspection/components/QcInspectionManagement.jsx',
        'src/app/(admin)/inventory-management/stock-adjustment/components/StockAdjustmentManagement.jsx',
      ];
      for (const rel of dualArchHubs) {
        const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        expect(findArchitectureViolations(rel, src, { arch: 'E' })).toEqual([]);
        expect(src, `${rel} must use CrudWorkspaceHub`).toMatch(/\bCrudWorkspaceHub\b/);
      }

      const sharedSalesHubTabs = [
        'src/components/sales/receivables/AgeingTab.jsx',
        'src/components/sales/receivables/StatementTab.jsx',
        'src/components/sales/receivables/DunningTab.jsx',
        'src/components/sales/revenue/LedgerTab.jsx',
        'src/components/sales/revenue/RunsTab.jsx',
        'src/components/sales/revenue/RevenueReports.jsx',
      ];
      for (const rel of sharedSalesHubTabs) {
        const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        expect(findArchitectureViolations(rel, src, { arch: 'E' })).toEqual([]);
      }

      const runsSrc = fs.readFileSync(path.join(ROOT, 'src/components/sales/revenue/RunsTab.jsx'), 'utf8');
      expect(runsSrc).not.toMatch(/DocumentParts/);
      expect(runsSrc).toMatch(/\bWorkflowActionModal\b/);

      const helpersSrc = fs.readFileSync(path.join(ROOT, 'src/components/sales/salesHelpers.js'), 'utf8');
      expect(helpersSrc).not.toMatch(/toISOString\(\)\.(slice|split)/);
    });

    it('retires Phase 6.4 legacy Construction 2-level wrappers, 16 filter clones, and 4 split Material/WorkOrder modals', () => {
      const base = 'src/app/(admin)/planning-forecasting/construction/_features';
      const retiredConstructionHubFiles = [
        `${base}/billing/BillingTab.jsx`,
        `${base}/site/SiteTab.jsx`,
        `${base}/subcontracts/SubcontractsTab.jsx`,
        `${base}/wip/WipTab.jsx`,
        `${base}/billing/ipc/components/IpcFilters.jsx`,
        `${base}/billing/ra/components/RaFilters.jsx`,
        `${base}/billing/revrec/components/RevRecFilters.jsx`,
        `${base}/contracts/components/ContractFilters.jsx`,
        `${base}/measurements/components/MeasurementFilters.jsx`,
        `${base}/site/dpr/components/DprFilters.jsx`,
        `${base}/site/equipment/components/EquipmentFilters.jsx`,
        `${base}/site/norms/components/NormsFilters.jsx`,
        `${base}/site/reconciliation/components/ReconciliationFilters.jsx`,
        `${base}/subcontracts/material/components/MaterialsFilters.jsx`,
        `${base}/subcontracts/packages/components/PackagesFilters.jsx`,
        `${base}/subcontracts/work_orders/components/WorkOrdersFilters.jsx`,
        `${base}/vo/components/VoFilters.jsx`,
        `${base}/wip/ledger/components/LedgerFilters.jsx`,
        `${base}/wip/relief/components/ReliefFilters.jsx`,
        `${base}/wip/report/components/ReportFilters.jsx`,
        `${base}/subcontracts/material/modals/CreateMaterialModal.jsx`,
        `${base}/subcontracts/material/modals/EditMaterialModal.jsx`,
        `${base}/subcontracts/work_orders/modals/CreateWorkOrderModal.jsx`,
        `${base}/subcontracts/work_orders/modals/EditWorkOrderModal.jsx`,
      ];
      for (const rel of retiredConstructionHubFiles) {
        expect(fs.existsSync(path.join(ROOT, rel)), `Legacy ${rel} must stay deleted`).toBe(false);
      }

      const unifiedFiles = [
        'src/app/(admin)/planning-forecasting/construction/_shared/ConstructionFilterBar.jsx',
        `${base}/subcontracts/material/modals/MaterialModal.jsx`,
        `${base}/subcontracts/work_orders/modals/WorkOrderModal.jsx`,
        'src/app/(admin)/planning-forecasting/resources/components/modals/ResourceModal.jsx',
      ];
      for (const rel of unifiedFiles) {
        const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        expect(findArchitectureViolations(rel, src, { arch: 'E' })).toEqual([]);
      }
    });

    it('locks Phase 6.5 Project Workspace onto CrudWorkspaceHub, all 10 nested detail routes onto CrudDetailsPage, and retires duplicates', () => {
      const wsBase = 'src/app/(admin)/planning-forecasting/projects/[code]';

      const workspacePageSrc = fs.readFileSync(path.join(ROOT, `${wsBase}/page.jsx`), 'utf8');
      expect(workspacePageSrc).toMatch(/\bCrudWorkspaceHub\b/);

      const nestedDetailPages = [
        `${wsBase}/baselines/[id]/page.jsx`,
        `${wsBase}/budget-versions/[id]/page.jsx`,
        `${wsBase}/change-request/[id]/page.jsx`,
        `${wsBase}/decisions/[id]/page.jsx`,
        `${wsBase}/escalations/[id]/page.jsx`,
        `${wsBase}/lessons/[id]/page.jsx`,
        `${wsBase}/meetings/[id]/page.jsx`,
        `${wsBase}/ncrs/[id]/page.jsx`,
        `${wsBase}/risks/[id]/page.jsx`,
        `${wsBase}/risks/[id]/responses/[responseId]/page.jsx`,
      ];
      for (const rel of nestedDetailPages) {
        const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        expect(src, `${rel} must render CrudDetailsPage`).toMatch(/\bCrudDetailsPage\b/);
        expect(findArchitectureViolations(rel, src, { arch: 'E' })).toEqual([]);
      }

      const retiredWorkspaceFiles = [
        `${wsBase}/baselines/components/BaselineModal.jsx`,
        `${wsBase}/_features/risk/RiskTab.jsx`,
        `${wsBase}/_features/stakeholder/StakeholdersTab.jsx`,
        `${wsBase}/_features/quality/QualityTab.jsx`,
      ];
      for (const rel of retiredWorkspaceFiles) {
        expect(fs.existsSync(path.join(ROOT, rel)), `Legacy ${rel} must stay deleted`).toBe(false);
      }

      const routesRel = 'src/components/planning/planningRoutes.js';
      const routesSrc = fs.readFileSync(path.join(ROOT, routesRel), 'utf8');
      expect(findArchitectureViolations(routesRel, routesSrc, { arch: 'E' })).toEqual([]);
    });

    it('locks Phase 7.1 Arch H workbenches, decomposes Collections monolith, and retires SummarizerFilterBar', () => {
      const retiredFilterBar =
        'src/app/(admin)/requisition-management/requisition-summarizer/components/SummarizerFilterBar.jsx';
      expect(fs.existsSync(path.join(ROOT, retiredFilterBar)), 'SummarizerFilterBar.jsx must stay deleted').toBe(false);

      const collectionsPageSrc = fs.readFileSync(
        path.join(ROOT, 'src/app/(admin)/sales-management/collections/page.jsx'),
        'utf8'
      );
      expect(collectionsPageSrc).toMatch(/\bCrudWorkbenchPage\b/);
      expect(collectionsPageSrc).toMatch(/\bWorkflowActionModal\b/);
      expect(collectionsPageSrc.split('\n').length).toBeLessThan(550);

      const extractedFiles = [
        'src/app/(admin)/sales-management/collections/components/CollectionsWorkspace.jsx',
        'src/app/(admin)/sales-management/collections/modals/AllocateModal.jsx',
        'src/app/(admin)/sales-management/collections/modals/AutoMatchModal.jsx',
        'src/app/(admin)/sales-management/collections/modals/CertificateModal.jsx',
        'src/app/(admin)/sales-management/collections/modals/WriteOffModal.jsx',
      ];
      for (const rel of extractedFiles) {
        expect(fs.existsSync(path.join(ROOT, rel)), `Extracted ${rel} must exist`).toBe(true);
      }
    });

    it('locks Phase 7.2 Cockpit, MRP, AI Insights, Cheque Calibrator & shared visual canvases compliant', () => {
      const retiredCockpitFiles = [
        'src/app/(admin)/planning-forecasting/cockpit/components/CockpitFilters.jsx',
        'src/app/(admin)/planning-forecasting/cockpit/hooks/useCockpitTableConfig.js',
      ];
      for (const rel of retiredCockpitFiles) {
        expect(fs.existsSync(path.join(ROOT, rel)), `Legacy ${rel} must stay deleted`).toBe(false);
      }

      const aiWorkbenchPages = [
        'src/app/(admin)/planning-forecasting/projects/[code]/ai-insights/page.jsx',
        'src/app/(admin)/planning-forecasting/projects/[code]/ai-insights/budget/page.jsx',
        'src/app/(admin)/planning-forecasting/projects/[code]/ai-insights/risk/page.jsx',
      ];
      for (const rel of aiWorkbenchPages) {
        const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        expect(src, `${rel} must render CrudWorkbenchPage`).toMatch(/\bCrudWorkbenchPage\b/);
        expect(findArchitectureViolations(rel, src, { arch: 'H' })).toEqual([]);
      }

      const visualCanvases = [
        'src/components/production/MrpRunModal.jsx',
        'src/components/production/MrpRequisitionModal.jsx',
        'src/app/(admin)/planning-forecasting/_features/ai/AiInsightsTab.jsx',
        'src/app/(admin)/planning-forecasting/_features/ai/InsightInbox.jsx',
        'src/app/(admin)/planning-forecasting/_features/ai/aiApi.js',
        'src/app/(admin)/accounting/cheque-management/modals/ChequeTemplateModal.jsx',
        'src/app/(admin)/accounting/cheque-management/components/PrintTemplatesTab.jsx',
        'src/app/(admin)/inventory-management/gl-reconciliation/components/VarianceWaterfall.jsx',
        'src/components/planning/GanttChart.jsx',
        'src/components/planning/KanbanBoard.jsx',
        'src/components/planning/DependencyNetwork.jsx',
        'src/app/(admin)/planning-forecasting/projects/[code]/_features/stakeholder/components/tabs/register/PowerInterestGrid.jsx',
        'src/app/(admin)/planning-forecasting/resources/components/AllocationTab.jsx',
        'src/app/(admin)/planning-forecasting/resources/components/OptimiserTab.jsx',
      ];
      for (const rel of visualCanvases) {
        const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
        expect(findArchitectureViolations(rel, src, { arch: 'H' })).toEqual([]);
      }
    });

    it('locks 100% of ERP route modules across all 11 ERP domains in VERIFIED_MODULES (Phase 7.3)', () => {
      const ERP_DOMAINS = [
        'erp-signatory',
        'vendor-management',
        'requisition-management',
        'asset-management',
        'project-management',
        'inventory-management',
        'procurement-management',
        'sales-management',
        'production-management',
        'accounting',
        'planning-forecasting',
      ];

      const verifiedPaths = VERIFIED_MODULES.map((m) => m.path);
      const isCovered = (relModule) =>
        verifiedPaths.some(
          (vp) => vp === relModule || relModule.startsWith(`${vp}/`) || vp.startsWith(`${relModule}/`)
        );

      const uncovered = [];
      for (const domain of ERP_DOMAINS) {
        const domainDir = path.join(ADMIN_DIR, domain);
        if (!fs.existsSync(domainDir)) continue;
        for (const entry of fs.readdirSync(domainDir, { withFileTypes: true })) {
          if (!entry.isDirectory() || entry.name.startsWith('_')) continue;
          const modDir = path.join(domainDir, entry.name);
          const hasAnyPage = walkFiles(modDir).some((f) => path.basename(f) === 'page.jsx');
          if (!hasAnyPage) continue;
          const relModule = `${domain}/${entry.name}`;
          if (!isCovered(relModule)) {
            uncovered.push(relModule);
          }
        }
      }
      expect(uncovered).toEqual([]);
    });

    it('enforces zero legacy guards/filters/modals across all 11 ERP domains, permissions/, and settings/ (Phase 7.3)', () => {
      const GUARDED_SCOPES = [
        'src/app/(admin)/erp-signatory',
        'src/app/(admin)/vendor-management',
        'src/app/(admin)/requisition-management',
        'src/app/(admin)/asset-management',
        'src/app/(admin)/project-management',
        'src/app/(admin)/inventory-management',
        'src/app/(admin)/procurement-management',
        'src/app/(admin)/sales-management',
        'src/app/(admin)/production-management',
        'src/app/(admin)/accounting',
        'src/app/(admin)/planning-forecasting',
        'src/app/(admin)/permissions',
        'src/app/(admin)/settings',
        'src/app/(admin)/notifications',
        'src/app/(admin)/profile',
      ];

      const files = [
        ...GUARDED_SCOPES.flatMap((rel) =>
          walkFiles(path.join(ROOT, rel)).filter((f) => /\.(js|jsx|ts|tsx)$/.test(f))
        ),
        path.join(ROOT, 'src/components/views/SettingsPage.jsx'),
        path.join(ROOT, 'src/components/views/MyProfilePage.jsx'),
      ];

      const forbiddenPatterns = [
        { label: 'CompanyFilter', regex: /\bCompanyFilter\b/ },
        { label: 'CompanySelector', regex: /\bCompanySelector\b/ },
        { label: 'PageAccessGuard', regex: /\bPageAccessGuard\b/ },
        { label: 'ModuleStateGuard', regex: /\bModuleStateGuard\b/ },
        { label: 'useTabState', regex: /\buseTabState\b/ },
        { label: 'raw <Modal>', regex: /<Modal\b/ },
        { label: 'react-hot-toast', regex: /\breact-hot-toast\b/ },
        { label: 'raw fetch()', regex: /\bfetch\s*\(/ },
      ];

      const violations = [];
      for (const file of files) {
        const rel = path.relative(ROOT, file);
        const src = fs.readFileSync(file, 'utf8');
        for (const { label, regex } of forbiddenPatterns) {
          if (regex.test(src)) {
            violations.push(`${rel}: contains forbidden legacy pattern ${label}`);
          }
        }
      }
      expect(violations).toEqual([]);
    });

    it('keeps permissions/ pages & redirect stubs on ModuleGuard, SettingsPage on ActionConfirmModal, and retires 13 legacy files (Phase 7.3)', () => {
      const permissionPages = [
        'src/app/(admin)/permissions/default-permissions/page.jsx',
        'src/app/(admin)/permissions/employee-permissions/page.jsx',
        'src/app/(admin)/permissions/employee-permissions/[id]/page.jsx',
        'src/app/(admin)/permissions/role-management/page.jsx',
        'src/app/(admin)/permissions/role-management/[id]/page.jsx',
        'src/app/(admin)/permissions/employee-role-assign/page.jsx',
        'src/app/(admin)/permissions/role-permissions/page.jsx',
      ];
      for (const rel of permissionPages) {
        const full = path.join(ROOT, rel);
        expect(fs.existsSync(full), `Permission route ${rel} must exist`).toBe(true);
        const src = fs.readFileSync(full, 'utf8');
        expect(src, `${rel} must use ModuleGuard, CrudListPage, CrudDetailsPage, or CrudWorkbenchPage`).toMatch(
          /\b(ModuleGuard|CrudListPage|CrudDetailsPage|CrudWorkbenchPage)\b/
        );
      }

      const roleFormSrc = fs.readFileSync(
        path.join(ROOT, 'src/app/(admin)/permissions/role-management/modals/RoleFormModal.jsx'),
        'utf8'
      );
      expect(roleFormSrc).toMatch(/\bCrudModal\b/);
      expect(roleFormSrc).toMatch(/\bzodResolver\b/);

      const settingsSrc = fs.readFileSync(
        path.join(ROOT, 'src/components/views/SettingsPage.jsx'),
        'utf8'
      );
      expect(settingsSrc).toMatch(/\bActionConfirmModal\b/);
      expect(settingsSrc).toMatch(/\bshowToast\b/);

      const analyticsPageSrc = fs.readFileSync(
        path.join(ROOT, 'src/app/(admin)/planning-forecasting/analytics/page.jsx'),
        'utf8'
      );
      expect(analyticsPageSrc).toMatch(/\bCrudWorkspaceHub\b/);

      const retiredPhase73Files = [
        'src/components/sales/DocumentParts.jsx',
        'src/components/signatory/SignatoryApprovalButton.jsx',
        'src/components/table/TreeTableView.jsx',
        'src/components/ui/CompanySelector.jsx',
        'src/legacy/components/CompanySelector.jsx',
        'src/components/form/SearchableDropdown.jsx',
        'src/legacy/components/SearchableDropdown.jsx',
        'src/components/form/SearchableFilterDropdown.jsx',
        'src/legacy/components/SearchableFilterDropdown.jsx',
        'src/legacy/employee-dashboard-page.jsx.bak',
        'src/legacy/hr-dashboard-page.jsx.bak',
        'src/legacy/my-attendance-report-page.jsx.bak',
        'src/legacy/utils-dashboardApi.js.bak',
        'src/app/(other)/auth/reset-password/components/ResetPassword.jsx',
      ];
      for (const rel of retiredPhase73Files) {
        expect(fs.existsSync(path.join(ROOT, rel)), `Legacy ${rel} must stay deleted`).toBe(false);
      }

      // Platform Notifications & Auth modernization lock
      const notifSrc = fs.readFileSync(
        path.join(ROOT, 'src/app/(admin)/notifications/page.jsx'),
        'utf8'
      );
      expect(notifSrc).toMatch(/\bActionConfirmModal\b/);
      expect(notifSrc).toMatch(/\bauthenticatedFetch\b/);

      const notifFiltersSrc = fs.readFileSync(
        path.join(ROOT, 'src/app/(admin)/notifications/components/NotificationFilters.jsx'),
        'utf8'
      );
      expect(notifFiltersSrc).toMatch(/\btodayDhaka\b/);
      expect(notifFiltersSrc).not.toMatch(/toISOString\(\)\.(slice|split)/);

      const authFiles = walkFiles(path.join(ROOT, 'src/app/(other)/auth')).filter((f) =>
        /\.(js|jsx|ts|tsx)$/.test(f)
      );
      expect(authFiles.length).toBeGreaterThan(0);
      for (const file of authFiles) {
        const rel = path.relative(ROOT, file);
        const src = fs.readFileSync(file, 'utf8');
        expect(src, `${rel} must not use yup`).not.toMatch(/\byupResolver\b|from\s+['"]yup['"]/);
        expect(src, `${rel} must not use legacy TextFormInput`).not.toMatch(/\bTextFormInput\b/);
        if (!rel.replace(/\\/g, '/').endsWith('/_shared/authApi.js')) {
          expect(src, `${rel} must use authApi instead of raw fetch()`).not.toMatch(/\bfetch\s*\(/);
        }
      }
    });

    it('locks HRM Phase 1 triage retirements, redirect stubs, and Arch B Payroll Core modules', () => {
      // 1. Permanently deleted dead payroll routes
      const retiredHrmPhase1Dirs = [
        'src/app/(admin)/payroll/pay-period-prev',
        'src/app/(admin)/payroll/payment-method-management',
        'src/app/(admin)/employees/employee-loan-request/components',
        'src/app/(admin)/employees/employee-loan-request/hooks',
        'src/app/(admin)/employees/employee-loan-request/modals',
        'src/app/(admin)/employees/employee-loan-request/utils',
        'src/app/(admin)/employees/employee-salary-advance-request/components',
        'src/app/(admin)/employees/employee-salary-advance-request/hooks',
        'src/app/(admin)/employees/employee-salary-advance-request/modals',
        'src/app/(admin)/employees/employee-salary-advance-request/utils',
      ];
      for (const rel of retiredHrmPhase1Dirs) {
        expect(fs.existsSync(path.join(ROOT, rel)), `Legacy ${rel} must stay retired`).toBe(false);
      }

      // 2. Thin Server Component redirect stubs for superseded self-service routes
      const redirectStubs = [
        {
          file: 'src/app/(admin)/employees/employee-loan-request/page.jsx',
          target: '/loan/my-loans',
        },
        {
          file: 'src/app/(admin)/employees/employee-loan-request/[id]/page.jsx',
          target: '/loan/my-loans',
        },
        {
          file: 'src/app/(admin)/employees/employee-salary-advance-request/page.jsx',
          target: '/salary/my-advances',
        },
        {
          file: 'src/app/(admin)/employees/employee-salary-advance-request/[id]/page.jsx',
          target: '/salary/my-advances',
        },
      ];
      for (const { file, target } of redirectStubs) {
        const src = fs.readFileSync(path.join(ROOT, file), 'utf8');
        expect(src, `${file} must redirect to ${target}`).toContain(`redirect(`);
        expect(src, `${file} must point to ${target}`).toContain(target);
        expect(src, `${file} must have no legacy guards`).not.toMatch(
          /\b(PageAccessGuard|ModuleStateGuard|useFetchList|useCompanyFilter)\b/
        );
      }

      // 3. Arch B Payroll Core modules standardized on @/core + HRM http (never erpHttp)
      const hrmPhase1Modules = [
        'src/app/(admin)/payroll/payroll-signatory',
        'src/app/(admin)/payroll/payroll-approval',
        'src/app/(admin)/payroll/payroll-record-management',
      ];
      const forbiddenHrmPatterns = [
        { label: 'PageAccessGuard', regex: /\bPageAccessGuard\b/ },
        { label: 'ModuleStateGuard', regex: /\bModuleStateGuard\b/ },
        { label: 'CompanyFilter', regex: /\bCompanyFilter\b/ },
        { label: 'SearchableCheckboxList', regex: /\bSearchableCheckboxList\b/ },
        { label: 'useFetchList', regex: /\buseFetchList\b/ },
        { label: 'useCompanyFilter', regex: /\buseCompanyFilter\b/ },
        { label: 'useDependencyDropdowns', regex: /\buseDependencyDropdowns\b/ },
        { label: 'raw <Modal>', regex: /<Modal\b/ },
        { label: 'raw <Form.Select>', regex: /<Form\.Select\b/ },
        { label: 'raw fetch()', regex: /\bfetch\s*\(/ },
        { label: 'erpHttp in HRM module', regex: /\berpHttp\b/ },
        { label: 'react-hot-toast', regex: /\breact-hot-toast\b/ },
        { label: 'window.location.reload', regex: /window\.location\.reload/ },
        {
          label: 'UTC toISOString slice/split',
          regex: /new\s+Date\s*\(\s*\)\s*\.toISOString\s*\(\s*\)\s*\.(?:slice|split)/,
        },
      ];

      const hrmViolations = [];
      for (const modRel of hrmPhase1Modules) {
        const pageSrc = fs.readFileSync(path.join(ROOT, modRel, 'page.jsx'), 'utf8');
        expect(pageSrc, `${modRel}/page.jsx must use ModuleGuard, CrudListPage or CrudWorkspaceHub`).toMatch(
          /\b(ModuleGuard|CrudListPage|CrudWorkspaceHub)\b/
        );

        const modFiles = walkFiles(path.join(ROOT, modRel)).filter((f) =>
          /\.(js|jsx|ts|tsx)$/.test(f)
        );
        for (const file of modFiles) {
          const rel = path.relative(ROOT, file);
          const src = fs.readFileSync(file, 'utf8');
          for (const { label, regex } of forbiddenHrmPatterns) {
            if (regex.test(src)) {
              hrmViolations.push(`${rel}: contains forbidden legacy pattern ${label}`);
            }
          }
        }
      }
      expect(hrmViolations).toEqual([]);
    });

    it('locks HRM Phase 2 modules (payroll-run-management, payroll-groups, manual-attendance) onto @/core', () => {
      expect(typeof coreExports.dismissToast).toBe('function');

      const hrmPhase2Modules = [
        'src/app/(admin)/payroll/payroll-run-management',
        'src/app/(admin)/payroll/payroll-groups',
        'src/app/(admin)/attendance/manual-attendance',
      ];

      const forbiddenPhase2Patterns = [
        { label: 'PageAccessGuard', regex: /\bPageAccessGuard\b/ },
        { label: 'ModuleStateGuard', regex: /\bModuleStateGuard\b/ },
        { label: 'CompanyFilter', regex: /\bCompanyFilter\b/ },
        { label: 'SearchableCheckboxList', regex: /\bSearchableCheckboxList\b/ },
        { label: 'useFetchList', regex: /\buseFetchList\b/ },
        { label: 'useCompanyFilter', regex: /\buseCompanyFilter\b/ },
        { label: 'useDependencyDropdowns', regex: /\buseDependencyDropdowns\b/ },
        { label: 'raw <Modal>', regex: /<Modal\b/ },
        { label: 'raw <Form.Select>', regex: /<Form\.Select\b/ },
        { label: 'raw fetch()', regex: /\bfetch\s*\(/ },
        { label: 'react-hot-toast', regex: /\breact-hot-toast\b/ },
        { label: '@/legacy/', regex: /@\/legacy\// },
        { label: 'TextFormInput', regex: /\bTextFormInput\b/ },
        { label: 'TextAreaFormInput', regex: /\bTextAreaFormInput\b/ },
        { label: 'window.location.reload', regex: /window\.location\.reload/ },
        {
          label: 'UTC toISOString slice/split',
          regex: /new\s+Date\s*\(\s*\)\s*\.toISOString\s*\(\s*\)\s*\.(?:slice|split)/,
        },
      ];

      const violations = [];
      for (const modRel of hrmPhase2Modules) {
        const modFiles = walkFiles(path.join(ROOT, modRel)).filter((f) =>
          /\.(js|jsx|ts|tsx)$/.test(f)
        );
        expect(modFiles.length, `${modRel} must contain source files`).toBeGreaterThan(0);

        for (const file of modFiles) {
          const rel = path.relative(ROOT, file);
          const src = fs.readFileSync(file, 'utf8');
          for (const { label, regex } of forbiddenPhase2Patterns) {
            if (regex.test(src)) {
              violations.push(`${rel}: contains forbidden legacy pattern ${label}`);
            }
          }
        }
      }
      expect(violations).toEqual([]);
    });

    it('locks HRM Phase 3 modules (attendance-settings, payroll-settings, loan-calculator) onto @/core Arch F / Arch E', () => {
      const payrollSettingsPageSrc = fs.readFileSync(
        path.join(ROOT, 'src/app/(admin)/payroll/payroll-settings/page.jsx'),
        'utf8'
      );
      expect(payrollSettingsPageSrc).toMatch(/\bCrudConfigPage\b/);

      const retiredPayrollSettingsFiles = [
        'src/app/(admin)/payroll/payroll-settings/GeneralPayrollSettingsTab.jsx',
        'src/app/(admin)/payroll/payroll-settings/components/SettingsCard.jsx',
        'src/app/(admin)/payroll/payroll-settings/modals/CreatePayrollSettingsModal.jsx',
        'src/app/(admin)/payroll/payroll-settings/modals/EditPayrollSettingsModal.jsx',
        'src/app/(admin)/payroll/payroll-settings/modals/PayrollSettingsFormModal.jsx',
      ];
      for (const rel of retiredPayrollSettingsFiles) {
        expect(fs.existsSync(path.join(ROOT, rel)), `Superseded ${rel} must stay retired`).toBe(
          false
        );
      }

      const loanCalculatorPageSrc = fs.readFileSync(
        path.join(ROOT, 'src/app/(admin)/loan/loan-calculator/page.jsx'),
        'utf8'
      );
      expect(loanCalculatorPageSrc).toMatch(/\bCrudWorkspaceHub\b/);

      const attendanceToolbarSrc = fs.readFileSync(
        path.join(
          ROOT,
          'src/app/(admin)/attendance/attendance-settings/components/AttendanceSettingsToolbar.jsx'
        ),
        'utf8'
      );
      expect(attendanceToolbarSrc).toMatch(/\bGlobalDropdown\b/);

      const hrmPhase3Modules = [
        'src/app/(admin)/attendance/attendance-settings',
        'src/app/(admin)/payroll/payroll-settings',
        'src/app/(admin)/loan/loan-calculator',
      ];

      const forbiddenPhase3Patterns = [
        { label: 'PageAccessGuard', regex: /\bPageAccessGuard\b/ },
        { label: 'ModuleStateGuard', regex: /\bModuleStateGuard\b/ },
        { label: 'CompanyFilter', regex: /\bCompanyFilter\b/ },
        { label: 'SearchableCheckboxList', regex: /\bSearchableCheckboxList\b/ },
        { label: 'useFetchList', regex: /\buseFetchList\b/ },
        { label: 'useCompanyFilter', regex: /\buseCompanyFilter\b/ },
        { label: 'useDependencyDropdowns', regex: /\buseDependencyDropdowns\b/ },
        { label: 'useTabState', regex: /\buseTabState\b/ },
        { label: 'raw <Modal>', regex: /<Modal\b/ },
        { label: 'raw <Form.Select>', regex: /<Form\.Select\b/ },
        { label: 'raw fetch()', regex: /\bfetch\s*\(/ },
        { label: 'react-hot-toast', regex: /\breact-hot-toast\b/ },
        { label: '@/legacy/', regex: /@\/legacy\// },
        { label: 'TextFormInput', regex: /\bTextFormInput\b/ },
        { label: 'TextAreaFormInput', regex: /\bTextAreaFormInput\b/ },
        {
          label: 'UTC toISOString slice/split',
          regex: /new\s+Date\s*\(\s*\)\s*\.toISOString\s*\(\s*\)\s*\.(?:slice|split)/,
        },
      ];

      const violations = [];
      for (const modRel of hrmPhase3Modules) {
        const modFiles = walkFiles(path.join(ROOT, modRel)).filter((f) =>
          /\.(js|jsx|ts|tsx)$/.test(f)
        );
        expect(modFiles.length, `${modRel} must contain source files`).toBeGreaterThan(0);

        for (const file of modFiles) {
          const rel = path.relative(ROOT, file);
          const src = fs.readFileSync(file, 'utf8');
          for (const { label, regex } of forbiddenPhase3Patterns) {
            if (regex.test(src)) {
              violations.push(`${rel}: contains forbidden legacy pattern ${label}`);
            }
          }
        }
      }
      expect(violations).toEqual([]);
    });

    it('locks HRM Phase 4 modules (business-company, employees, mess-fooding-management, emergency-advance-payouts) onto @/core', () => {
      const companyFormSrc = fs.readFileSync(
        path.join(ROOT, 'src/app/(admin)/business-company/company/modals/CompanyFormModal.jsx'),
        'utf8'
      );
      expect(companyFormSrc).toMatch(/\bRHFMultiSelectDropdown\b/);

      const deptFormSrc = fs.readFileSync(
        path.join(
          ROOT,
          'src/app/(admin)/business-company/company-department/modals/CompanyDepartmentFormModal.jsx'
        ),
        'utf8'
      );
      expect(deptFormSrc).toMatch(/\bRHFMultiSelectDropdown\b/);

      const empExportSrc = fs.readFileSync(
        path.join(
          ROOT,
          'src/app/(admin)/employees/employee-list/modals/ExportEmployeeReportModal.jsx'
        ),
        'utf8'
      );
      expect(empExportSrc).toMatch(/\bUniversalMultiSelectDropdown\b/);
      expect(empExportSrc).toMatch(/\btodayDhaka\b/);

      const sharedBulkSrc = fs.readFileSync(
        path.join(ROOT, 'src/app/(admin)/employees/_shared/BulkCreateEmployeeComponentModal.jsx'),
        'utf8'
      );
      expect(sharedBulkSrc).toMatch(/\bGlobalDropdown\b/);
      expect(sharedBulkSrc).toMatch(/\bUniversalMultiSelectDropdown\b/);

      const hrmPhase4Modules = [
        'src/app/(admin)/business-company/company',
        'src/app/(admin)/business-company/company-department',
        'src/app/(admin)/business-company/designation',
        'src/app/(admin)/employees/employee-list',
        'src/app/(admin)/employees/[employeeId]',
        'src/app/(admin)/employees/_shared',
        'src/app/(admin)/mess-fooding/mess-fooding-management',
        'src/app/(admin)/salary/emergency-advance-payouts',
      ];

      const forbiddenPhase4Patterns = [
        { label: 'PageAccessGuard', regex: /\bPageAccessGuard\b/ },
        { label: 'ModuleStateGuard', regex: /\bModuleStateGuard\b/ },
        { label: 'CompanyFilter', regex: /\bCompanyFilter\b/ },
        { label: 'SearchableCheckboxList', regex: /\bSearchableCheckboxList\b/ },
        { label: 'useFetchList', regex: /\buseFetchList\b/ },
        { label: 'useCompanyFilter', regex: /\buseCompanyFilter\b/ },
        { label: 'useDependencyDropdowns', regex: /\buseDependencyDropdowns\b/ },
        { label: 'raw <Modal>', regex: /<Modal\b/ },
        { label: 'raw <Form.Select>', regex: /<Form\.Select\b/ },
        { label: 'raw fetch()', regex: /\bfetch\s*\(/ },
        { label: 'react-hot-toast', regex: /\breact-hot-toast\b/ },
        { label: '@/legacy/', regex: /@\/legacy\// },
        { label: 'TextFormInput', regex: /\bTextFormInput\b/ },
        { label: 'TextAreaFormInput', regex: /\bTextAreaFormInput\b/ },
        {
          label: 'UTC toISOString slice/split',
          regex: /new\s+Date\s*\(\s*\)\s*\.toISOString\s*\(\s*\)\s*\.(?:slice|split)/,
        },
      ];

      const violations = [];
      for (const modRel of hrmPhase4Modules) {
        const modFiles = walkFiles(path.join(ROOT, modRel)).filter((f) =>
          /\.(js|jsx|ts|tsx)$/.test(f)
        );
        expect(modFiles.length, `${modRel} must contain source files`).toBeGreaterThan(0);

        for (const file of modFiles) {
          const rel = path.relative(ROOT, file);
          const src = fs.readFileSync(file, 'utf8');
          for (const { label, regex } of forbiddenPhase4Patterns) {
            if (regex.test(src)) {
              violations.push(`${rel}: contains forbidden legacy pattern ${label}`);
            }
          }
        }
      }
      expect(violations).toEqual([]);
    });

    it('locks HRM Phase 5 Arch H modules (add-employee, generate-documents, bank-advice-templates) onto @/core', () => {
      const addEmpBasicStepSrc = fs.readFileSync(
        path.join(
          ROOT,
          'src/app/(admin)/employee-onboarding/add-employee/components/steps/BasicInfoStep.jsx'
        ),
        'utf8'
      );
      expect(addEmpBasicStepSrc).toMatch(/\bGlobalDropdown\b/);
      expect(addEmpBasicStepSrc).toMatch(/\bRHFTextInput\b/);
      expect(addEmpBasicStepSrc).toMatch(/\bRHFDatePicker\b/);

      const genDocsPageSrc = fs.readFileSync(
        path.join(ROOT, 'src/app/(admin)/core-hr/generate-documents/page.jsx'),
        'utf8'
      );
      expect(genDocsPageSrc).toMatch(/\bCrudWorkbenchPage\b/);

      const genDocsModalSrc = fs.readFileSync(
        path.join(
          ROOT,
          'src/app/(admin)/core-hr/generate-documents/modals/GenerateDocumentModal.jsx'
        ),
        'utf8'
      );
      expect(genDocsModalSrc).toMatch(/\bAppModal\b/);

      const bankAdviceTemplatesSrc = fs.readFileSync(
        path.join(ROOT, 'src/app/(admin)/payroll/bank-advice-templates/page.jsx'),
        'utf8'
      );
      expect(bankAdviceTemplatesSrc).toMatch(/\bCrudWorkbenchPage\b/);
      expect(bankAdviceTemplatesSrc).toMatch(/\bGlobalDropdown\b/);

      const hrmPhase5Modules = [
        'src/app/(admin)/employee-onboarding/add-employee',
        'src/app/(admin)/core-hr/generate-documents',
        'src/app/(admin)/payroll/bank-advice-templates',
      ];

      const forbiddenPhase5Patterns = [
        { label: 'PageAccessGuard', regex: /\bPageAccessGuard\b/ },
        { label: 'ModuleStateGuard', regex: /\bModuleStateGuard\b/ },
        { label: 'CompanyFilter', regex: /\bCompanyFilter\b/ },
        { label: 'SearchableCheckboxList', regex: /\bSearchableCheckboxList\b/ },
        { label: 'useFetchList', regex: /\buseFetchList\b/ },
        { label: 'useCompanyFilter', regex: /\buseCompanyFilter\b/ },
        { label: 'useDependencyDropdowns', regex: /\buseDependencyDropdowns\b/ },
        { label: 'useTabState', regex: /\buseTabState\b/ },
        { label: 'raw <Modal>', regex: /<Modal\b/ },
        { label: 'raw <Form.Select>', regex: /<Form\.Select\b/ },
        { label: 'raw fetch()', regex: /\bfetch\s*\(/ },
        { label: 'react-hot-toast', regex: /\breact-hot-toast\b/ },
        { label: '@/legacy/', regex: /@\/legacy\// },
        { label: 'TextFormInput', regex: /\bTextFormInput\b/ },
        { label: 'TextAreaFormInput', regex: /\bTextAreaFormInput\b/ },
        { label: 'window.location.reload', regex: /window\.location\.reload/ },
        {
          label: 'UTC toISOString slice/split',
          regex: /\.toISOString\s*\(\s*\)\s*\.(?:slice|split)/,
        },
      ];

      const violations = [];
      for (const modRel of hrmPhase5Modules) {
        const modFiles = walkFiles(path.join(ROOT, modRel)).filter((f) =>
          /\.(js|jsx|ts|tsx)$/.test(f)
        );
        expect(modFiles.length, `${modRel} must contain source files`).toBeGreaterThan(0);

        for (const file of modFiles) {
          const rel = path.relative(ROOT, file);
          const src = fs.readFileSync(file, 'utf8');
          for (const { label, regex } of forbiddenPhase5Patterns) {
            if (regex.test(src)) {
              violations.push(`${rel}: contains forbidden legacy pattern ${label}`);
            }
          }
        }
      }
      expect(violations).toEqual([]);
    });

    it('permanently forbids src/legacy/ directory and all retired legacy shim/guard/hook files', () => {
      const retiredPaths = [
        'src/legacy',
        'src/components/legacy',
        'src/components/form/rhf',
        'src/components/crud/CrudModal.jsx',
        'src/components/details/canonicalActions.js',
        'src/components/details/DetailsActionsRenderer.jsx',
        'src/components/details/DetailsCard.jsx',
        'src/components/details/DetailsHeader.jsx',
        'src/components/details/resolveAction.js',
        'src/components/ui/CompanyFilter.jsx',
        'src/components/form/SearchableCheckboxList.jsx',
        'src/components/form/TextFormInput.jsx',
        'src/components/form/TextAreaFormInput.jsx',
        'src/hooks/useCompanyFilter.js',
        'src/components/guards/PageAccessGuard.jsx',
        'src/components/guards/ModuleStateGuard.jsx',
        'src/hooks/useFetchList.js',
        'src/hooks/useDependencyDropdowns.js',
        'src/hooks/useModuleFilters.js',
        'src/hooks/useUrlParamSync.js',
        'src/hooks/useDetailsWorkflow.js',
        'src/hooks/useUnifiedUserSimple.js',
        'src/utils/dropdownConfigs.js',
        'src/utils/erpHttp.js',
        'src/utils/unifiedUserApi.js',
        'src/components/sales/salesApi.js',
      ];

      const stillPresent = retiredPaths.filter((rel) =>
        fs.existsSync(path.join(ROOT, rel))
      );
      expect(stillPresent).toEqual([]);
      expect(coreExports.RHFCompanyFilter).toBeUndefined();
    });

    it('forbids all retired legacy symbols across the entire src/ codebase (app, components, core, hooks, utils)', () => {
      const stripComments = (code) =>
        code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');

      const scanRoots = [
        path.join(ROOT, 'src', 'app'),
        path.join(ROOT, 'src', 'components'),
        path.join(ROOT, 'src', 'core'),
        path.join(ROOT, 'src', 'hooks'),
        path.join(ROOT, 'src', 'utils'),
      ];

      const retiredSymbols = [
        { label: '@/legacy/', regex: /@\/legacy\// },
        { label: '@/components/legacy/', regex: /@\/components\/legacy\// },
        { label: '@/components/form/rhf', regex: /@\/components\/form\/rhf\b/ },
        { label: '@/components/crud/CrudModal', regex: /@\/components\/crud\/CrudModal\b/ },
        { label: '@/components/details/DetailsCard', regex: /@\/components\/details\/DetailsCard\b/ },
        { label: '@/components/details/DetailsHeader', regex: /@\/components\/details\/DetailsHeader\b/ },
        { label: '@/components/details/DetailsActionsRenderer', regex: /@\/components\/details\/DetailsActionsRenderer\b/ },
        { label: '@/components/details/canonicalActions', regex: /@\/components\/details\/canonicalActions\b/ },
        { label: '@/components/details/resolveAction', regex: /@\/components\/details\/resolveAction\b/ },
        { label: 'CompanyFilter', regex: /\bCompanyFilter\b/ },
        { label: 'SearchableCheckboxList', regex: /\bSearchableCheckboxList\b/ },
        { label: 'TextFormInput', regex: /\bTextFormInput\b/ },
        { label: 'TextAreaFormInput', regex: /\bTextAreaFormInput\b/ },
        { label: 'RHFCompanyFilter', regex: /\bRHFCompanyFilter\b/ },
        { label: 'useCompanyFilter', regex: /\buseCompanyFilter\b/ },
        { label: 'PageAccessGuard', regex: /\bPageAccessGuard\b/ },
        { label: 'ModuleStateGuard', regex: /\bModuleStateGuard\b/ },
        { label: 'useFetchList', regex: /\buseFetchList\b/ },
        { label: 'useDependencyDropdowns', regex: /\buseDependencyDropdowns\b/ },
        { label: 'useModuleFilters', regex: /\buseModuleFilters\b/ },
        { label: 'useUrlParamSync', regex: /\buseUrlParamSync\b/ },
        { label: 'useDetailsWorkflow', regex: /\buseDetailsWorkflow\b/ },
        { label: 'useUnifiedUserSimple', regex: /\buseUnifiedUserSimple\b/ },
        { label: 'dropdownConfigs', regex: /\bdropdownConfigs\b/ },
        { label: '@/utils/erpHttp', regex: /@\/utils\/erpHttp\b/ },
        { label: '@/components/sales/salesApi', regex: /@\/components\/sales\/salesApi\b/ },
      ];

      const violations = [];
      for (const rootDir of scanRoots) {
        const files = walkFiles(rootDir).filter(
          (f) => /\.(js|jsx|ts|tsx)$/.test(f) && !/\.test\./.test(f)
        );
        for (const file of files) {
          const rel = path.relative(ROOT, file);
          const stripped = stripComments(fs.readFileSync(file, 'utf8'));
          for (const { label, regex } of retiredSymbols) {
            if (regex.test(stripped)) {
              violations.push(`${rel}: references retired legacy symbol ${label}`);
            }
          }
        }
      }
      expect(violations).toEqual([]);
    });

    it('locks 100% of all 13 HRM domains against every forbidden legacy pattern', () => {
      const hrmDomains = [
        'attendance',
        'business-company',
        'core-hr',
        'employees',
        'erp-signatory',
        'investment',
        'leave-management',
        'loan',
        'mess-fooding',
        'offboarding',
        'payroll',
        'salary',
        'salary-appraisal',
      ];

      const forbiddenFullHrmPatterns = [
        { label: 'PageAccessGuard', regex: /\bPageAccessGuard\b/ },
        { label: 'ModuleStateGuard', regex: /\bModuleStateGuard\b/ },
        { label: 'CompanyFilter', regex: /\bCompanyFilter\b/ },
        { label: 'SearchableCheckboxList', regex: /\bSearchableCheckboxList\b/ },
        { label: 'useFetchList', regex: /\buseFetchList\b/ },
        { label: 'useCompanyFilter', regex: /\buseCompanyFilter\b/ },
        { label: 'useDependencyDropdowns', regex: /\buseDependencyDropdowns\b/ },
        { label: 'useModuleFilters', regex: /\buseModuleFilters\b/ },
        { label: 'raw <Modal>', regex: /<Modal\b/ },
        { label: 'raw <Form.Select>', regex: /<Form\.Select\b/ },
        { label: 'raw fetch()', regex: /(?<![a-zA-Z0-9_$.])fetch\s*\(/ },
        { label: 'react-hot-toast', regex: /\breact-hot-toast\b/ },
        { label: '@/legacy/', regex: /@\/legacy\// },
        { label: 'TextFormInput', regex: /\bTextFormInput\b/ },
        { label: 'TextAreaFormInput', regex: /\bTextAreaFormInput\b/ },
        { label: 'RHFCompanyFilter', regex: /\bRHFCompanyFilter\b/ },
        { label: 'window.location.reload', regex: /window\.location\.reload/ },
        {
          label: 'UTC toISOString slice/split',
          regex: /new\s+Date\s*\(\s*\)\s*\.toISOString\s*\(\s*\)\s*\.(?:slice|split)/,
        },
      ];

      const violations = [];
      for (const domain of hrmDomains) {
        const domainDir = path.join(ADMIN_DIR, domain);
        const domainFiles = walkFiles(domainDir).filter(
          (f) => /\.(js|jsx|ts|tsx)$/.test(f) && !/\.test\./.test(f)
        );
        expect(domainFiles.length, `HRM domain ${domain} must contain source files`).toBeGreaterThan(0);

        for (const file of domainFiles) {
          const rel = path.relative(ROOT, file);
          const src = fs.readFileSync(file, 'utf8');
          for (const { label, regex } of forbiddenFullHrmPatterns) {
            if (regex.test(src)) {
              violations.push(`${rel}: contains forbidden legacy pattern ${label}`);
            }
          }
        }
      }
      expect(violations).toEqual([]);
    });
  });
});
