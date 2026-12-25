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

    it('only includes bulk-upload format permissions when module.config.js explicitly opts in', () => {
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

      const withHeaderBulk = defineModuleConfig(FEATURE_KEYS.WORKSHIFTS, {
        headerActions: ['create', 'bulk_upload'],
      });

      expect(withHeaderBulk.listPermissions).toContain('bulk-upload-excel');
      expect(withHeaderBulk.listPermissions).toContain('bulk-upload-csv');
      expect(withHeaderBulk.listPermissions).toContain('bulk-upload-json');
      expect(withHeaderBulk.listPermissions).not.toContain('bulk_upload');

      // Umbrella string bulkUpload checks ONLY that exact permission (not 3 format tokens)
      const withUmbrellaBulk = defineModuleConfig(FEATURE_KEYS.MANUAL_ATTENDANCE, {
        headerActions: ['modelHistory'],
        listActions: ['edit', 'history'],
        bulkUpload: 'bulk-upload',
      });

      expect(withUmbrellaBulk.listPermissions).toContain('bulk-upload');
      expect(withUmbrellaBulk.listPermissions).not.toContain('bulk-upload-excel');
      expect(withUmbrellaBulk.listPermissions).not.toContain('bulk-upload-csv');
      expect(withUmbrellaBulk.listPermissions).not.toContain('bulk-upload-json');

      // Registry bulk-upload does NOT silently inject bulk-upload-* if module.config.js omitted bulkUpload
      const withoutModuleBulkOptIn = defineModuleConfig(FEATURE_KEYS.MANUAL_ATTENDANCE, {
        headerActions: ['modelHistory'],
        listActions: ['edit', 'history'],
      });

      expect(withoutModuleBulkOptIn.listPermissions).not.toContain('bulk-upload-excel');
      expect(withoutModuleBulkOptIn.listPermissions).not.toContain('bulk-upload-csv');
      expect(withoutModuleBulkOptIn.listPermissions).not.toContain('bulk-upload-json');
    });

    it('treats module.config.js as the single source of truth without silently stripping actions absent from FEATURES_REGISTRY', () => {
      const customScoped = defineModuleConfig(FEATURE_KEYS.LOAN_MANAGEMENT, {
        headerActions: ['create', 'modelHistory'],
        listActions: ['view', 'history'],
        extraPermissions: ['disburse', 'custom_list_action'],
        detailsActions: [
          { key: 'breakdown', permission: 'view' },
          { key: 'edit', permission: 'update' },
          { key: 'ui_only', permission: null },
        ],
        detailsExtraPermissions: ['disburse', 'export'],
      });

      expect(customScoped.listPermissions).toEqual([
        'view',
        'create',
        'audit-view-model',
        'audit-view',
        'disburse',
        'custom_list_action',
      ]);

      // Must read act.permission before act.key, skip permission: null, and preserve 'export' even if not in registry
      expect(customScoped.detailsPermissions).toEqual([
        'view',
        'update',
        'disburse',
        'export',
      ]);
      expect(customScoped.detailsPermissions).not.toContain('breakdown');
      expect(customScoped.detailsPermissions).not.toContain('ui_only');
    });
  });

  describe('Real Module Configs Single-Source-of-Truth Verification', () => {
    it('verifies fixed module configs expose exact required list and details permissions', async () => {
      const [
        { MANUAL_ATTENDANCE_CONFIG },
        { OVERTIME_RECORD_CONFIG },
        { BONUS_RECORD_CONFIG },
        { LEAVE_BALANCE_CONFIG },
        { LOAN_MANAGEMENT_CONFIG },
        { SALARY_ADVANCE_MANAGEMENT_CONFIG },
        { MY_LOANS_CONFIG },
        { MY_ADVANCES_CONFIG },
        { SALARY_STRUCTURE_CONFIG },
        { MESS_FOODING_MANAGEMENT_CONFIG },
        { COMPANY_GROUP_CONFIG },
      ] = await Promise.all([
        import('@/app/(admin)/attendance/manual-attendance/config/module.config'),
        import('@/app/(admin)/attendance/overtime-record/config/module.config'),
        import('@/app/(admin)/salary/bonus-records/config/module.config'),
        import('@/app/(admin)/leave-management/leave-balance/config/module.config'),
        import('@/app/(admin)/loan/loan-management/config/module.config'),
        import('@/app/(admin)/salary/salary-advance-management/config/module.config'),
        import('@/app/(admin)/loan/my-loans/config/module.config'),
        import('@/app/(admin)/salary/my-advances/config/module.config'),
        import('@/app/(admin)/salary/salary-structures/config/module.config'),
        import('@/app/(admin)/mess-fooding/mess-fooding-management/config/module.config'),
        import('@/app/(admin)/business-company/company-group/config/module.config'),
      ]);

      // Manual Attendance explicitly opts into umbrella 'bulk-upload' + inline 'create'
      expect(MANUAL_ATTENDANCE_CONFIG.listPermissions).toEqual(
        expect.arrayContaining(['view', 'audit-view-model', 'update', 'audit-view', 'create', 'bulk-upload'])
      );
      expect(MANUAL_ATTENDANCE_CONFIG.listPermissions).not.toContain('bulk-upload-excel');

      // Overtime Record details includes approve for Approve/Reject buttons
      expect(OVERTIME_RECORD_CONFIG.detailsPermissions).toEqual(
        expect.arrayContaining(['view', 'update', 'delete', 'audit-view', 'approve'])
      );

      // Bonus Records list includes bulk upload + bulk approve/reject
      expect(BONUS_RECORD_CONFIG.listPermissions).toEqual(
        expect.arrayContaining(['view', 'create', 'audit-view-model', 'audit-view', 'approve', 'reject', 'bulk-upload-excel', 'bulk-upload-csv', 'bulk-upload-json'])
      );

      // Leave Balance list includes update for Bulk Carry Forward
      expect(LEAVE_BALANCE_CONFIG.listPermissions).toContain('update');

      // Loan Management includes disburse on list, and disburse + export on details
      expect(LOAN_MANAGEMENT_CONFIG.listPermissions).toContain('disburse');
      expect(LOAN_MANAGEMENT_CONFIG.detailsPermissions).toEqual(
        expect.arrayContaining(['view', 'update', 'delete', 'audit-view', 'disburse', 'export'])
      );

      // Salary Advance Management has full list & details permissions
      expect(SALARY_ADVANCE_MANAGEMENT_CONFIG.listPermissions).toEqual(
        expect.arrayContaining(['view', 'create', 'export', 'audit-view-model', 'delete', 'audit-view', 'disburse'])
      );
      expect(SALARY_ADVANCE_MANAGEMENT_CONFIG.detailsPermissions).toEqual(
        expect.arrayContaining(['view', 'update', 'submit', 'approve', 'reject', 'delete', 'audit-view', 'disburse'])
      );

      // My Loans & My Advances include submit on both list and details
      expect(MY_LOANS_CONFIG.listPermissions).toEqual(
        expect.arrayContaining(['view', 'create', 'update', 'delete', 'submit'])
      );
      expect(MY_LOANS_CONFIG.detailsPermissions).toEqual(
        expect.arrayContaining(['view', 'update', 'submit', 'delete'])
      );
      expect(MY_ADVANCES_CONFIG.listPermissions).toEqual(
        expect.arrayContaining(['view', 'create', 'update', 'delete', 'submit'])
      );
      expect(MY_ADVANCES_CONFIG.detailsPermissions).toEqual(
        expect.arrayContaining(['view', 'update', 'submit', 'delete'])
      );

      // Salary Structures resolves custom action objects via permission (not UI keys)
      expect(SALARY_STRUCTURE_CONFIG.detailsPermissions).toEqual([
        'view',
        'update',
        'create',
        'delete',
        'audit-view',
      ]);

      // Mess Fooding Management list only checks list + bulk submit/finalize (not update/delete/export)
      expect(MESS_FOODING_MANAGEMENT_CONFIG.listPermissions).toEqual([
        'view',
        'create',
        'audit-view-model',
        'audit-view',
        'submit',
        'finalize',
      ]);

      // Company Group explicitly declares detailsPermissions
      expect(COMPANY_GROUP_CONFIG.detailsPermissions).toEqual([
        'view',
        'update',
        'delete',
        'audit-view',
      ]);
    });

    it('verifies all Business & Company module configs expose exact scoped list and details permissions', async () => {
      const [
        { COMPANY_CONFIG },
        { COMPANY_LOCATION_CONFIG },
        { COMPANY_DEPARTMENT_TYPE_CONFIG },
        { COMPANY_DEPARTMENT_CONFIG },
        { COMPANY_DESIGNATION_CONFIG },
        { EMPLOYEE_ID_SETTINGS_CONFIG },
        { COMPANY_RELATIONSHIP_CONFIG },
      ] = await Promise.all([
        import('@/app/(admin)/business-company/company/config/module.config'),
        import('@/app/(admin)/business-company/company-location/config/module.config'),
        import('@/app/(admin)/business-company/company-department-type/config/module.config'),
        import('@/app/(admin)/business-company/company-department/config/module.config'),
        import('@/app/(admin)/business-company/designation/config/module.config'),
        import('@/app/(admin)/business-company/employee-id-settings/config/module.config'),
        import('@/app/(admin)/business-company/company-relationship/config/module.config'),
      ]);

      expect(COMPANY_CONFIG.listPermissions).toEqual(['view', 'create', 'audit-view-model', 'audit-view']);
      expect(COMPANY_CONFIG.detailsPermissions).toEqual(['view', 'update', 'audit-view']);
      expect(COMPANY_CONFIG.requireCompany).toBe(false);

      expect(COMPANY_LOCATION_CONFIG.listPermissions).toEqual(['view', 'create', 'audit-view-model', 'audit-view']);
      expect(COMPANY_LOCATION_CONFIG.detailsPermissions).toEqual(['view', 'update', 'delete', 'audit-view']);

      expect(COMPANY_DEPARTMENT_TYPE_CONFIG.listPermissions).toEqual(['view', 'create', 'audit-view-model', 'update', 'audit-view', 'delete']);

      expect(COMPANY_DEPARTMENT_CONFIG.listPermissions).toEqual([
        'view',
        'create',
        'audit-view-model',
        'audit-view',
        'assign',
        'bulk-upload-excel',
        'bulk-upload-csv',
        'bulk-upload-json',
      ]);
      expect(COMPANY_DEPARTMENT_CONFIG.detailsPermissions).toEqual(['view', 'update', 'delete', 'audit-view', 'assign']);

      expect(COMPANY_DESIGNATION_CONFIG.listPermissions).toEqual([
        'view',
        'create',
        'audit-view-model',
        'audit-view',
        'assign',
        'bulk-upload-excel',
        'bulk-upload-csv',
        'bulk-upload-json',
      ]);
      expect(COMPANY_DESIGNATION_CONFIG.detailsPermissions).toEqual(['view', 'update', 'delete', 'audit-view', 'assign']);

      expect(EMPLOYEE_ID_SETTINGS_CONFIG.listPermissions).toEqual([
        'view',
        'create',
        'audit-view-model',
        'audit-view',
        'preview',
        'generate',
        'analysis',
      ]);
      expect(EMPLOYEE_ID_SETTINGS_CONFIG.detailsPermissions).toEqual([
        'view',
        'update',
        'delete',
        'audit-view',
        'preview',
        'generate',
        'analysis',
      ]);

      expect(COMPANY_RELATIONSHIP_CONFIG.listPermissions).toEqual([
        'view',
        'create',
        'audit-view-model',
        'update',
        'audit-view',
      ]);
      expect(COMPANY_RELATIONSHIP_CONFIG.detailsPermissions).toEqual(['view', 'update', 'delete', 'audit-view']);
    });

    it('verifies all 5 offboarding module configs expose exact scoped list and details permissions', async () => {
      const [
        { RESIGNATION_CONFIG },
        { MY_RESIGNATION_CONFIG },
        { TERMINATION_CONFIG },
        { RESIGNATION_POLICY_CONFIG },
        { TERMINATION_POLICY_CONFIG },
      ] = await Promise.all([
        import('@/app/(admin)/offboarding/employee-resignation-management/config/module.config'),
        import('@/app/(admin)/offboarding/my-resignation-requests/config/module.config'),
        import('@/app/(admin)/offboarding/employee-termination-management/config/module.config'),
        import('@/app/(admin)/offboarding/resignation-policy/config/module.config'),
        import('@/app/(admin)/offboarding/termination-policy/config/module.config'),
      ]);

      expect(RESIGNATION_CONFIG.listPermissions).toEqual(['view', 'create', 'audit-view-model', 'audit-view']);
      expect(RESIGNATION_CONFIG.detailsPermissions).toEqual(['view', 'update', 'submit', 'cancel', 'audit-view']);

      expect(MY_RESIGNATION_CONFIG.listPermissions).toEqual(['view', 'create']);
      expect(MY_RESIGNATION_CONFIG.detailsPermissions).toEqual(['view', 'update', 'submit', 'cancel']);
      expect(MY_RESIGNATION_CONFIG.requireCompany).toBe(false);

      expect(TERMINATION_CONFIG.listPermissions).toEqual(['view', 'create', 'audit-view-model', 'audit-view']);
      expect(TERMINATION_CONFIG.detailsPermissions).toEqual(['view', 'update', 'submit', 'cancel', 'audit-view']);

      expect(RESIGNATION_POLICY_CONFIG.listPermissions).toEqual(['view', 'create', 'audit-view-model', 'audit-view']);
      expect(RESIGNATION_POLICY_CONFIG.detailsPermissions).toEqual(['view', 'update', 'delete', 'audit-view']);

      expect(TERMINATION_POLICY_CONFIG.listPermissions).toEqual(['view', 'create', 'audit-view-model', 'audit-view']);
      expect(TERMINATION_POLICY_CONFIG.detailsPermissions).toEqual(['view', 'update', 'delete', 'audit-view']);
    });
  });
});

