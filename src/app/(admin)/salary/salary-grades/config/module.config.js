import { defineModuleConfig, FEATURE_KEYS } from '@/config/featuresRegistry';
import { HEADER_ACTIONS, LIST_ACTIONS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, EDIT, CLONE, HISTORY, DELETE } = LIST_ACTIONS;

/**
 * Module Configuration: Salary Grades
 * Single source of truth for module metadata, API routes, query keys, and filter definitions.
 */
export const SALARY_GRADE_CONFIG = defineModuleConfig(
  FEATURE_KEYS.SALARY_GRADE,
  {
    modelName: 'Salary Grade',
    apiBasePath: '/api/service_payroll/salary-grades',
    hasDetailsPage: false,
    recordLabel: 'grade_name',
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, EDIT, CLONE, HISTORY, DELETE],
    filterKeys: ['is_active'],
    defaultCollapsedFilters: true,
    search: {
      param: 'search',
      placeholder: 'Search by grade name or grade code...',
    },
    emptyText: 'No salary grades found.',
    guideId: 'salary-grade',
  }
);

export default SALARY_GRADE_CONFIG;
