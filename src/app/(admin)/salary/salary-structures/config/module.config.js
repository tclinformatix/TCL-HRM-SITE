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
  filterKeys: ['salary_grade', 'salary_type', 'is_active'],
  recordLabel: 'structure_name',
  emptyText: 'No salary structures found.',
  defaultCollapsedFilters: true,
  search: null,
});

export default SALARY_STRUCTURE_CONFIG;
