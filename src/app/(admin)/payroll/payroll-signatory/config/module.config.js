import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE } = HEADER_ACTIONS;
const { VIEW, EDIT, DELETE } = LIST_ACTIONS;

export const PAYROLL_SIGNATORY_CONFIG = defineModuleConfig(FEATURE_KEYS.PAYROLL_SIGNATORY, {
  modelName: 'Payroll Signatory Layer',
  title: 'Payroll Signatory',
  subName: 'Payroll',
  apiBasePath: '/api/service_payroll/payroll-signatory-layers',
  hasDetailsPage: false,
  headerActions: [CREATE],
  listActions: [VIEW, EDIT, DELETE],
  actions: ['view', 'create', 'update', 'delete'],
  search: {
    param: 'search',
    placeholder: 'Search by company, layer, or employee...',
  },
});

export default PAYROLL_SIGNATORY_CONFIG;
