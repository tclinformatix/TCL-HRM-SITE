import { defineModuleConfig, FEATURE_KEYS } from '@/core';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE } = HEADER_ACTIONS;
const { VIEW, EDIT, DELETE } = LIST_ACTIONS;

export const PAYROLL_SIGNATORY_CONFIG = defineModuleConfig(FEATURE_KEYS.PAYROLL_SIGNATORY, {
  queryKey: 'payroll-signatory',
  modelName: 'Payroll Signatory Layer',
  title: 'Payroll Signatory',
  subName: 'Payroll',
  apiBasePath: '/api/service_payroll/payroll-signatory-layers',
  hasDetailsPage: false,
  isNavigation: false,
  bulkUpload: false,
  requireCompany: false,
  defaultPageSize: 10,
  defaultCollapsedFilters: false,
  createLabel: 'Add Signatory Layer',
  headerActions: [CREATE],
  listActions: [VIEW, EDIT, DELETE],
  actions: ['view', 'create', 'update', 'delete'],
  listPermissions: ['view', 'create', 'update', 'delete'],
  search: {
    param: 'search',
    placeholder: 'Search by company, layer, or employee...',
  },
});

export default PAYROLL_SIGNATORY_CONFIG;
