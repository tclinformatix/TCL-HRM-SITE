import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { EDIT, DELETE, HISTORY } = LIST_ACTIONS;

/**
 * Module Configuration: General Payroll Settings
 */
export const PAYROLL_SETTINGS_CONFIG = defineModuleConfig(FEATURE_KEYS.PAYROLL_SETTINGS, {
  modelName: 'Payroll Settings',
  title: 'Payroll Settings',
  createLabel: 'Configure Payroll Settings',
  apiBasePath: '/api/service_payroll/payroll-settings',
  basePath: '/payroll/payroll-settings',
  requireCompany: true,
  hasDetailsPage: false,
  headerActions: [CREATE, MODEL_HISTORY],
  listActions: [EDIT, DELETE, HISTORY],
  guideId: 'payroll-settings',
  recordLabel: (row) => row?.company_name || 'Payroll Settings',
});

/**
 * Module Configuration: Attendance Pay Rules (nested under `payroll-settings`)
 */
export const ATTENDANCE_PAY_RULES_CONFIG = defineModuleConfig(FEATURE_KEYS.PAYROLL_SETTINGS, {
  modelName: 'Attendance Pay Rule',
  title: 'Attendance Pay Rules',
  createLabel: 'Create Rule',
  apiBasePath: '/api/service_payroll/payroll-settings/attendance-rules',
  basePath: '/payroll/payroll-settings',
  queryKey: 'attendance-pay-rules',
  requireCompany: true,
  hasDetailsPage: false,
  defaultPageSize: 20,
  headerActions: [CREATE, MODEL_HISTORY],
  listActions: [EDIT, DELETE, HISTORY],
  filterKeys: ['status', 'is_active'],
  defaultCollapsedFilters: false,
  guideId: 'payroll-settings-attendance-rules',
  recordLabel: (row) =>
    row ? `${row.status_display || row.status} — ${row.scope_label || 'Company-wide'}` : 'Attendance Pay Rule',
  search: {
    param: 'search',
    placeholder: 'Search by status, scope, or rule type...',
  },
  emptyText: 'No attendance pay rules for this company yet.',
});

export default PAYROLL_SETTINGS_CONFIG;
