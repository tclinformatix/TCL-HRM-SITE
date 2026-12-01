import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, CLONE, HISTORY, DELETE } = LIST_ACTIONS;

/**
 * Module Configuration: Salary Structures
 * Archetype A: Full Workflow / Lifecycle Module (with Dedicated Details Page).
 * Automatically inherits title, category, basePath, isHrm=true, permissions, and queryKey
 * from central FEATURES_REGISTRY.
 */
export const SALARY_STRUCTURE_CONFIG = defineModuleConfig(FEATURE_KEYS.SALARY_STRUCTURE, {
  modelName: 'Salary Structure',
  apiBasePath: '/api/service_payroll/salary-structures',
  hasDetailsPage: true,
  headerActions: [CREATE, MODEL_HISTORY],
  listActions: [VIEW, CLONE, HISTORY, DELETE],
  detailsActions: [
    {
      key: 'breakdown',
      label: 'Salary Breakdown',
      icon: 'solar:calculator-minimalistic-broken',
      variant: 'outline-primary',
      placement: 'primary',
      permission: 'view',
    },
    {
      key: 'edit',
      label: 'Edit Structure',
      icon: 'solar:pen-2-broken',
      variant: 'warning',
      placement: 'dropdown',
      permission: 'update',
    },
    {
      key: 'validate',
      label: 'Validate Structure',
      icon: 'solar:shield-check-broken',
      variant: 'info',
      placement: 'dropdown',
      permission: 'view',
    },
    {
      key: 'compare',
      label: 'Compare Structure',
      icon: 'solar:scale-broken',
      variant: 'primary',
      placement: 'dropdown',
      permission: 'view',
    },
    {
      key: 'clone',
      label: 'Clone Structure',
      icon: 'solar:copy-broken',
      variant: 'warning',
      placement: 'dropdown',
      permission: 'create',
    },
    {
      key: 'delete',
      label: 'Delete Structure',
      icon: 'solar:trash-bin-trash-broken',
      variant: 'danger',
      placement: 'dropdown',
      permission: 'delete',
      statusFallback: () => true,
    },
    {
      key: 'history',
      label: 'Record Audit History',
      icon: 'solar:history-broken',
      variant: 'secondary',
      placement: 'dropdown',
      permission: 'audit-view',
    },
  ],
  filterKeys: ['salary_grade', 'salary_type', 'is_active'],
  recordLabel: 'structure_name',
  emptyText: 'No salary structures found.',
  defaultCollapsedFilters: true,
  search: null,
  guideId: 'salary-structures',
});

export default SALARY_STRUCTURE_CONFIG;
