import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';

/**
 * Module Configuration: Salary Structures
 * Archetype A: Full Workflow / Lifecycle Module (with Dedicated Details Page).
 * Automatically inherits title, category, basePath, isHrm=true, permissions, and queryKey
 * from central FEATURES_REGISTRY.
 */
export const SALARY_STRUCTURE_CONFIG = defineModuleConfig(FEATURE_KEYS.SALARY_STRUCTURE, {
  modelName: 'Salary Structure',
  apiBasePath: '/api/service_payroll/salary-structures',
  filterKeys: ['salary_grade', 'salary_type', 'is_active'],
  search: null,
});

export default SALARY_STRUCTURE_CONFIG;
