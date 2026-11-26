import { describe, it, expect } from 'vitest';
import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { AUTOMATED_SALARY_APPRAISAL_CONFIG } from '@/app/(admin)/salary-appraisal/automated-salary-appraisal/config/module.config';
import { COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG } from '@/app/(admin)/salary-appraisal/company-salary-appraisal-settings/config/module.config';

describe('Module Config RBAC Scoping (listPermissions & detailsPermissions)', () => {
  describe('Automated Salary Appraisal', () => {
    it('constructs listPermissions strictly scoped to list and header actions, excluding approve and reject', () => {
      const { listPermissions } = AUTOMATED_SALARY_APPRAISAL_CONFIG;

      // Must include list actions and header actions
      expect(listPermissions).toContain('view');
      expect(listPermissions).toContain('audit-view-model');
      expect(listPermissions).toContain('audit-view');

      // CRITICAL: Must NEVER check workflow-only details actions on the listing page
      expect(listPermissions).not.toContain('approve');
      expect(listPermissions).not.toContain('reject');
      expect(listPermissions).not.toContain('create');
      expect(listPermissions).not.toContain('delete');
    });

    it('constructs detailsPermissions strictly scoped to details actions, excluding header/create actions', () => {
      const { detailsPermissions } = AUTOMATED_SALARY_APPRAISAL_CONFIG;

      // Must include details-specific actions
      expect(detailsPermissions).toContain('view');
      expect(detailsPermissions).toContain('approve');
      expect(detailsPermissions).toContain('reject');
      expect(detailsPermissions).toContain('delete');
      expect(detailsPermissions).toContain('audit-view');

      // Must NOT include list-only actions
      expect(detailsPermissions).not.toContain('create');
      expect(detailsPermissions).not.toContain('audit-view-model');
    });
  });

  describe('Company Salary Appraisal Settings', () => {
    it('scopes listPermissions for settings module including create, modelHistory, view, and history', () => {
      const { listPermissions } = COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG;

      expect(listPermissions).toContain('view');
      expect(listPermissions).toContain('create');
      expect(listPermissions).toContain('audit-view-model');
      expect(listPermissions).toContain('audit-view');
      expect(listPermissions).not.toContain('update');
      expect(listPermissions).not.toContain('delete');
    });

    it('scopes detailsPermissions for settings module to edit, delete, and history', () => {
      const { detailsPermissions } = COMPANY_SALARY_APPRAISAL_SETTINGS_CONFIG;

      expect(detailsPermissions).toContain('view');
      expect(detailsPermissions).toContain('update');
      expect(detailsPermissions).toContain('delete');
      expect(detailsPermissions).toContain('audit-view');
      expect(detailsPermissions).not.toContain('create');
      expect(detailsPermissions).not.toContain('audit-view-model');
    });
  });

  describe('Employee Salary Increment Management', () => {
    it('scopes listPermissions to create, modelHistory, view, and history', async () => {
      const { EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG } = await import(
        '@/app/(admin)/salary-appraisal/employee-salary-increment-management/config/module.config'
      );
      const { listPermissions } = EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG;

      expect(listPermissions).toContain('view');
      expect(listPermissions).toContain('create');
      expect(listPermissions).toContain('audit-view-model');
      expect(listPermissions).toContain('audit-view');
      expect(listPermissions).not.toContain('update');
      expect(listPermissions).not.toContain('submit');
      expect(listPermissions).not.toContain('cancel');
    });

    it('scopes detailsPermissions to edit, submit, cancel, and history', async () => {
      const { EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG } = await import(
        '@/app/(admin)/salary-appraisal/employee-salary-increment-management/config/module.config'
      );
      const { detailsPermissions } = EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG;

      expect(detailsPermissions).toContain('view');
      expect(detailsPermissions).toContain('update');
      expect(detailsPermissions).toContain('submit');
      expect(detailsPermissions).toContain('cancel');
      expect(detailsPermissions).toContain('audit-view');
      expect(detailsPermissions).not.toContain('create');
      expect(detailsPermissions).not.toContain('audit-view-model');
    });
  });

  describe('Explicit overrides & fallbacks in defineModuleConfig', () => {
    it('honors explicit listPermissions and detailsPermissions arrays passed in config', () => {
      const customConfig = defineModuleConfig(FEATURE_KEYS.AUTOMATED_SALARY_APPRAISAL, {
        listPermissions: ['view', 'create'],
        detailsPermissions: ['view', 'approve'],
      });

      expect(customConfig.listPermissions).toEqual(['view', 'create']);
      expect(customConfig.detailsPermissions).toEqual(['view', 'approve']);
    });

    it('filters out workflow-only actions on list page when neither headerActions nor listActions are provided', () => {
      const legacyConfig = defineModuleConfig(FEATURE_KEYS.AUTOMATED_SALARY_APPRAISAL, {
        // No headerActions or listActions provided
      });

      expect(legacyConfig.listPermissions).toContain('view');
      expect(legacyConfig.listPermissions).toContain('create');
      expect(legacyConfig.listPermissions).toContain('update');
      expect(legacyConfig.listPermissions).toContain('delete');
      expect(legacyConfig.listPermissions).not.toContain('approve');
      expect(legacyConfig.listPermissions).not.toContain('reject');
    });

    it('strictly maps export to export (PDF) and excel_export to excel_export without aliases or import', () => {
      const exportConfig = defineModuleConfig(FEATURE_KEYS.HR_SALARY_APPRAISAL, {
        headerActions: ['export', 'excel_export'],
      });

      expect(exportConfig.listPermissions).toContain('export');
      expect(exportConfig.listPermissions).toContain('excel_export');
      expect(exportConfig.listPermissions).not.toContain('import');
      expect(exportConfig.listPermissions).not.toContain('exportPdf');
      expect(exportConfig.listPermissions).not.toContain('exportExcel');
    });

    it('supports extraPermissions array to declaratively include additional required permissions', () => {
      const configWithExtra = defineModuleConfig(FEATURE_KEYS.EMPLOYEE_LEAVE_MANAGEMENT, {
        headerActions: ['create', 'modelHistory'],
        listActions: ['view', 'history'],
        extraPermissions: ['export', 'approve', 'reject'],
      });

      expect(configWithExtra.listPermissions).toContain('view');
      expect(configWithExtra.listPermissions).toContain('create');
      expect(configWithExtra.listPermissions).toContain('audit-view-model');
      expect(configWithExtra.listPermissions).toContain('audit-view');
      expect(configWithExtra.listPermissions).toContain('export');
      expect(configWithExtra.listPermissions).toContain('approve');
      expect(configWithExtra.listPermissions).toContain('reject');
    });

    it('maps export_summary and action objects to export permission token', () => {
      const configWithSummary = defineModuleConfig(FEATURE_KEYS.EMPLOYEE_LEAVE_MANAGEMENT, {
        headerActions: ['create', 'export_summary', 'modelHistory'],
      });

      expect(configWithSummary.listPermissions).toContain('export');
    });

    it('only includes bulk-upload format permissions when the module explicitly specifies bulk upload', () => {
      const withoutBulk = defineModuleConfig(FEATURE_KEYS.WORKSHIFTS, {
        headerActions: ['create', 'modelHistory'],
        listActions: ['view', 'delete', 'history'],
      });

      expect(withoutBulk.listPermissions).not.toContain('bulk-upload-excel');
      expect(withoutBulk.listPermissions).not.toContain('bulk-upload-csv');
      expect(withoutBulk.listPermissions).not.toContain('bulk-upload-json');

      const withBulkConfig = defineModuleConfig(FEATURE_KEYS.WORKSHIFTS, {
        headerActions: ['create', 'modelHistory'],
        bulkUpload: true,
      });

      expect(withBulkConfig.listPermissions).toContain('bulk-upload-excel');
      expect(withBulkConfig.listPermissions).toContain('bulk-upload-csv');
      expect(withBulkConfig.listPermissions).toContain('bulk-upload-json');

      const withRegistryBulk = defineModuleConfig(FEATURE_KEYS.MANUAL_ATTENDANCE, {
        headerActions: ['modelHistory'],
        listActions: ['edit', 'history'],
      });

      expect(withRegistryBulk.listPermissions).toContain('bulk-upload-excel');
      expect(withRegistryBulk.listPermissions).toContain('bulk-upload-csv');
      expect(withRegistryBulk.listPermissions).toContain('bulk-upload-json');
    });
  });
});

