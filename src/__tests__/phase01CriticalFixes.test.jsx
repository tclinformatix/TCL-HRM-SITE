import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import * as coreExports from '@/core';

const ROOT = process.cwd();
const readSrc = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

describe('Phase 0.1 — Critical Live Bug, Crash & RBAC Regression Suite', () => {
  describe('1. Planning & Forecasting RBAC Bypasses Restored', () => {
    it('enforces RBAC via CrudWorkspaceHub and removes hardcoded TEMP can bypass in resources/page.jsx', () => {
      const src = readSrc('src/app/(admin)/planning-forecasting/resources/page.jsx');
      expect(src).not.toMatch(/TEMP[:\s(].*(permission|design review)/i);
      expect(src).not.toMatch(/const\s+can\s*=\s*\{\s*view:\s*true/);
      expect(src).toMatch(/\b(CrudWorkspaceHub|PageAccessGuard|ModuleGuard)\b/);
      expect(src).toMatch(/(FEATURE_KEYS\.RESOURCE_PLANNING|['"]resource-planning['"])/);
    });

    it('enforces RBAC on pf-reports and removes TEMP bypass in analytics/page.jsx', () => {
      const src = readSrc('src/app/(admin)/planning-forecasting/analytics/page.jsx');
      expect(src).not.toMatch(/TEMP[:\s(].*(permission|design review|PageAccessGuard)/i);
      expect(src).toMatch(/\b(CrudWorkspaceHub|PageAccessGuard|ModuleGuard)\b/);
      expect(src).toMatch(/(FEATURE_KEYS\.PF_REPORTS|['"]pf-reports['"])/);
    });

    it('does not pass hardcoded all-true can override to AllocationTab in projects/[code]/page.jsx', () => {
      const src = readSrc('src/app/(admin)/planning-forecasting/projects/[code]/page.jsx');
      expect(src).not.toMatch(
        /<AllocationTab[^>]*can=\{\{\s*view:\s*true,\s*create:\s*true,\s*update:\s*true,\s*delete:\s*true\s*\}\}/
      );
    });
  });

  describe('2. Asset Management Runtime Crashes & Prop Mismatches Fixed', () => {
    const assetRequestFiles = [
      'src/app/(admin)/asset-management/all-asset-requests/page.jsx',
      'src/app/(admin)/asset-management/all-asset-requests/[id]/page.jsx',
      'src/app/(admin)/asset-management/my-asset-requests/[id]/page.jsx',
    ];

    it('only imports valid existing exports from @/core in asset request pages', () => {
      for (const rel of assetRequestFiles) {
        const src = readSrc(rel);
        const coreImportMatch = src.match(/import\s*\{([^}]+)\}\s*from\s*['"]@\/core['"]/);
        expect(coreImportMatch, `Missing @/core import in ${rel}`).toBeTruthy();
        const names = coreImportMatch[1]
          .split(',')
          .map((s) => s.trim().split(/\s+as\s+/)[0].trim())
          .filter(Boolean);
        for (const name of names) {
          expect(coreExports[name], `${rel} imports non-existent @/core export "${name}"`).toBeDefined();
        }
      }
    });

    it('calls crud.refetch() instead of non-existent crud.refresh() in all-asset-requests/page.jsx', () => {
      const src = readSrc('src/app/(admin)/asset-management/all-asset-requests/page.jsx');
      expect(src).not.toMatch(/crud\.refresh\s*\(/);
      expect(src).toMatch(/crud\.refetch\s*\(/);
    });

    it('passes valid ActionConfirmModal props (actionName, submitting) in all-asset-requests/[id]/page.jsx', () => {
      const src = readSrc('src/app/(admin)/asset-management/all-asset-requests/[id]/page.jsx');
      const modalBlock = src.match(/<ActionConfirmModal[\s\S]*?\/>/)?.[0] || '';
      expect(modalBlock).toBeTruthy();
      expect(modalBlock).not.toMatch(/\bconfirmLabel=/);
      expect(modalBlock).not.toMatch(/\bloading=/);
      expect(modalBlock).toMatch(/\bactionName=/);
      expect(modalBlock).toMatch(/\bsubmitting=/);
    });

    it('passes reqId (not ownerId) to assetSubCategoryApi.getFieldRequirementHistory in asset-sub-category/[id]/page.jsx', () => {
      const src = readSrc('src/app/(admin)/asset-management/asset-sub-category/[id]/page.jsx');
      expect(src).not.toMatch(/getFieldRequirementHistory\(\s*ownerId\s*,\s*reqId\s*\)/);
      expect(src).toMatch(/getFieldRequirementHistory\(\s*reqId\s*\)/);
    });
  });

  describe('3. Four Broken <GlobalDropdown> Company Pickers Fixed', () => {
    const coreCompanyPickerEngines = [
      'src/core/components/config/CrudConfigPage.jsx',
      'src/core/components/workspace/CrudWorkspaceHub.jsx',
      'src/core/components/workbench/CrudWorkbenchPage.jsx',
    ];

    it.each(coreCompanyPickerEngines)('uses valid GlobalDropdown props (type="company" and options={companies}) in %s', (rel) => {
      const src = readSrc(rel);
      const blocks = src.match(/<GlobalDropdown[\s\S]*?\/>/g) || [];
      expect(blocks.length).toBeGreaterThan(0);
      for (const block of blocks) {
        expect(block).not.toMatch(/\bdropdownKey=/);
        expect(block).not.toMatch(/\bstaticOptions=/);
        expect(block).not.toMatch(/\bcompanies=/);
        expect(block).toMatch(/\btype=["']company["']/);
        expect(block).toMatch(/\boptions=\{companies\}/);
      }
    });

    it('routes collections, receivables, revenue, and procurement-accounting-config through @/core company-scoped engines', () => {
      expect(readSrc('src/app/(admin)/sales-management/collections/page.jsx')).toMatch(/\bCrudWorkbenchPage\b/);
      expect(readSrc('src/app/(admin)/sales-management/receivables/page.jsx')).toMatch(/\bCrudWorkspaceHub\b/);
      expect(readSrc('src/app/(admin)/sales-management/revenue/page.jsx')).toMatch(/\bCrudWorkspaceHub\b/);
      expect(
        readSrc('src/app/(admin)/procurement-management/procurement-accounting-config/page.jsx')
      ).toMatch(/\bCrudConfigPage\b/);
    });
  });

  describe('4. Payroll Accounting Config Silent Data-Loss Bug Fixed', () => {
    it('loads and preserves every field declared by payroll-accounting-config form.config.js including loan/advance/interest accounts', async () => {
      const formSrc = readSrc(
        'src/app/(admin)/accounting/payroll-accounting-config/config/form.config.js'
      );
      const renderedKeys = Array.from(formSrc.matchAll(/\bf\(\s*['"]([a-z0-9_]+)['"]/g)).map(
        (m) => m[1]
      );
      expect(renderedKeys).toContain('employee_loan_receivable');
      expect(renderedKeys).toContain('employee_advance');
      expect(renderedKeys).toContain('loan_interest_income');

      const formMod = await import(
        '@/app/(admin)/accounting/payroll-accounting-config/config/form.config'
      );
      expect(typeof formMod.buildInitialPayrollFormData).toBe('function');

      const savedRecord = Object.fromEntries(
        renderedKeys.map((k, idx) => [k, `acc-${idx + 1}`])
      );
      const initialized = formMod.buildInitialPayrollFormData(savedRecord);

      for (const key of renderedKeys) {
        expect(initialized[key], `Missing rendered field "${key}" in buildInitialPayrollFormData`).toBe(
          savedRecord[key]
        );
      }
      // Must NOT fabricate phantom unrendered fields onto payload
      expect(initialized).not.toHaveProperty('loan_receivable');
      expect(initialized).not.toHaveProperty('advance_receivable');
    });
  });

  describe('5. Seven Broken Create/Edit Modals Fixed', () => {
    it('BoqModal, BudgetingModal, and BoqItemModal derive edit mode from record presence and support autonomous RHFCompanyField', () => {
      const projectModals = [
        'src/app/(admin)/project-management/boq-management/modals/BoqModal.jsx',
        'src/app/(admin)/project-management/budget-management/modals/BudgetingModal.jsx',
        'src/app/(admin)/project-management/boq-management/boq-items/modals/BoqItemModal.jsx',
      ];
      for (const rel of projectModals) {
        const src = readSrc(rel);
        expect(src, `${rel} must derive isEdit from record as well as mode`).toMatch(
          /isEdit\s*=\s*mode\s*===\s*['"]edit['"]\s*\|\|\s*Boolean\(/
        );
        expect(src, `${rel} must use RHFCompanyField when company prop is absent`).toMatch(
          /<RHFCompanyField\b/
        );
      }
    });

    it('Inventory Create forms resolve company autonomously via RHFCompanyField / declarative type: company', () => {
      const invFormConfigs = [
        'src/app/(admin)/inventory-management/item-sub-category/config/form.config.js',
        'src/app/(admin)/inventory-management/warehouse-management/config/form.config.js',
      ];
      for (const rel of invFormConfigs) {
        const src = readSrc(rel);
        expect(src, `${rel} must declare type: 'company' for CrudFormModal autonomous resolution`).toMatch(
          /name:\s*['"]company['"][\s\S]*?type:\s*['"]company['"]/
        );
      }

      const invModals = [
        'src/app/(admin)/inventory-management/batch/modals/CreateBatchModal.jsx',
        'src/app/(admin)/inventory-management/serial/modals/CreateSerialModal.jsx',
      ];
      for (const rel of invModals) {
        const src = readSrc(rel);
        expect(src, `${rel} must use RHFCompanyField for autonomous company resolution`).toMatch(
          /<RHFCompanyField\b/
        );
      }
    });
  });

  describe('6. Fifteen Broken applyServerErrors Calls Fixed', () => {
    const pmSwappedFiles = [
      'src/app/(admin)/project-management/boq-management/page.jsx',
      'src/app/(admin)/project-management/boq-management/boq-items/page.jsx',
      'src/app/(admin)/project-management/boq-management/boq-items/[boqHeaderId]/components/BoqItemsSection.jsx',
      'src/app/(admin)/project-management/budget-management/page.jsx',
      'src/app/(admin)/project-management/budget-management/budget-items/page.jsx',
      'src/app/(admin)/project-management/budget-management/budget-items/[budgetHeaderId]/components/BudgetItemsSection.jsx',
    ];

    it.each(pmSwappedFiles)('never swaps applyServerErrors args and uses handleFormError/CrudModal/applyServerErrors safely in %s', (rel) => {
      const src = readSrc(rel);
      expect(src).not.toMatch(/applyServerErrors\(\s*(?:form|context\.form|meta\.form)\s*,\s*err\s*\)/);
      const usesSafeHandler =
        /applyServerErrors\(\s*err\s*,\s*(?:form|context\.form|meta\.form)\??\.setError\s*\)/.test(src) ||
        /\bhandleFormError\s*\(/.test(src) ||
        /\b(CrudListPage|CrudTreeListPage|CrudModal)\b/.test(src);
      expect(usesSafeHandler).toBe(true);
    });

    const invSilentFiles = [
      'src/app/(admin)/inventory-management/gl-reconciliation/components/PreviewTab.jsx',
      'src/app/(admin)/inventory-management/gl-reconciliation/components/RouteLineModal.jsx',
      'src/app/(admin)/inventory-management/stock-adjustment/components/LineItemsTable.jsx',
      'src/app/(admin)/inventory-management/stock-adjustment/components/PhysicalCountCreateModal.jsx',
      'src/app/(admin)/inventory-management/stock-adjustment/components/StockAdjustmentCreateModal.jsx',
      'src/app/(admin)/inventory-management/stock-transfer/page.jsx',
      'src/app/(admin)/inventory-management/stock-transfer/components/LineItemsTable.jsx',
      'src/app/(admin)/inventory-management/stock-transfer/components/StockTransferCreateModal.jsx',
    ];

    it.each(invSilentFiles)('never swallows non-field errors silently in %s', (rel) => {
      const src = readSrc(rel);
      expect(src).not.toMatch(/applyServerErrors\(\s*err\s*,\s*form\??\.setError\s*,\s*['"`]/);
      const usesSafeFallback =
        /if\s*\(\s*!applyServerErrors\(\s*err\s*,\s*form\??\.setError\s*\)\s*\)/.test(src) ||
        /\bhandleFormError\s*\(/.test(src) ||
        /\b(CrudListPage|CrudModal|CrudDocumentLinesSection)\b/.test(src);
      expect(usesSafeFallback).toBe(true);
    });
  });

  describe('7. Pre-Existing Purchase Order Broken Relative Imports Fixed', () => {
    it('resolves PoAdjustmentsEditor and PurchaseOrderTermsCard from ../components in EditPurchaseOrderModal.jsx', () => {
      const src = readSrc(
        'src/app/(admin)/procurement-management/purchase-order/modals/EditPurchaseOrderModal.jsx'
      );
      expect(src).toMatch(/from\s+['"]\.\.\/components\/PoAdjustmentsEditor['"]/);
      expect(src).toMatch(/from\s+['"]\.\.\/components\/PurchaseOrderTermsCard['"]/);
    });
  });

  describe('8. Universal @/core Import Integrity Across All Admin Modules', () => {
    const walkJsFiles = (dir, out = []) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          if (entry.name === '__tests__' || entry.name === 'node_modules') continue;
          walkJsFiles(full, out);
        } else if (/\.(js|jsx|ts|tsx)$/.test(entry.name)) {
          out.push(full);
        }
      }
      return out;
    };

    it('imports unwrapUtilsList from accountingApiUtils (not @/core) in StatementDetailModal.jsx', () => {
      const src = readSrc(
        'src/app/(admin)/accounting/bank-reconciliation/modals/StatementDetailModal.jsx'
      );
      expect(src).toMatch(/unwrapUtilsList[\s\S]*from\s+['"]\.\.\/\.\.\/_shared\/accountingApiUtils['"]/);
      expect(src).not.toMatch(/import\s*\{[^}]*\bunwrapUtilsList\b[^}]*\}\s*from\s*['"]@\/core['"]/);
    });

    it('uses showToast or declarative CrudDetailsPage instead of non-existent useToast in all 7 Inventory detail pages', () => {
      const inventoryDetailPages = [
        'src/app/(admin)/inventory-management/manage-meterials-received/[id]/page.jsx',
        'src/app/(admin)/inventory-management/material-issue/[id]/page.jsx',
        'src/app/(admin)/inventory-management/opening-stock/[id]/page.jsx',
        'src/app/(admin)/inventory-management/physical-count/[id]/page.jsx',
        'src/app/(admin)/inventory-management/qc-inspection/[id]/page.jsx',
        'src/app/(admin)/inventory-management/stock-adjustment/[id]/page.jsx',
        'src/app/(admin)/inventory-management/stock-transfer/[id]/page.jsx',
      ];
      for (const rel of inventoryDetailPages) {
        const src = readSrc(rel);
        expect(src, `${rel} must not import non-existent useToast`).not.toMatch(/\buseToast\b/);
        expect(src, `${rel} must use showToast or CrudDetailsPage`).toMatch(/\b(showToast|CrudDetailsPage)\b/);
      }
    });

    it('ensures every named import from @/core across src/app/(admin) resolves to a real export', () => {
      const files = walkJsFiles(path.join(ROOT, 'src', 'app', '(admin)'));
      expect(files.length).toBeGreaterThan(100);

      const missing = [];
      const importRegex = /import\s*\{([^}]*)\}\s*from\s*['"]@\/core['"]/g;

      for (const file of files) {
        const src = fs.readFileSync(file, 'utf8');
        let match;
        while ((match = importRegex.exec(src)) !== null) {
          const cleaned = match[1]
            .replace(/\/\*[\s\S]*?\*\//g, '')
            .replace(/\/\/.*$/gm, '');
          const names = cleaned
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
            .map((s) => s.replace(/^type\s+/, '').split(/\s+as\s+/)[0].trim())
            .filter(Boolean);

          for (const name of names) {
            if (coreExports[name] === undefined) {
              missing.push(`${path.relative(ROOT, file)} -> ${name}`);
            }
          }
        }
      }

      expect(missing, `Missing @/core exports:\n${missing.join('\n')}`).toEqual([]);
    });

    it('uses @/core zodResolver instead of @hookform/resolvers/zod across all src/app/(admin) files', () => {
      const files = walkJsFiles(path.join(ROOT, 'src', 'app', '(admin)'));
      const legacyResolverFiles = files
        .filter((file) => fs.readFileSync(file, 'utf8').includes('@hookform/resolvers/zod'))
        .map((file) => path.relative(ROOT, file));

      expect(
        legacyResolverFiles,
        `Files still using @hookform/resolvers/zod (crashes on Zod v4):\n${legacyResolverFiles.join('\n')}`
      ).toEqual([]);
    });

    it('syncs company in useCompanySolver without triggering premature form-wide validation on mount', () => {
      const src = readSrc('src/core/hooks/useCompanySolver.js');
      expect(src).toMatch(
        /setValue\(\s*name\s*,\s*companyId\s*,\s*\{\s*shouldValidate:\s*false\s*,\s*shouldDirty:\s*false\s*\}\s*\)/
      );
    });

    it('never leaks HRM integer employeeCompanyId into ERP asset request/return modals', () => {
      const erpSelfServiceModals = [
        'src/app/(admin)/asset-management/my-asset-requests/modals/AssetRequestModal.jsx',
        'src/app/(admin)/asset-management/my-asset-return-requests/modals/AssetReturnRequestModal.jsx',
      ];
      for (const rel of erpSelfServiceModals) {
        const src = readSrc(rel);
        expect(src, `${rel} must not use HRM employeeCompanyId`).not.toMatch(/\bemployeeCompanyId\b/);
      }
    });
  });
});
