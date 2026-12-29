import { HEADER_ACTIONS, LIST_ACTIONS, DETAILS_ACTIONS, defineModuleConfig, FEATURE_KEYS } from '@/core';

const { CREATE, MODEL_HISTORY } = HEADER_ACTIONS;
const { VIEW, HISTORY } = LIST_ACTIONS;
const { EDIT: DETAIL_EDIT, DELETE: DETAIL_DELETE, HISTORY: DETAIL_HISTORY } = DETAILS_ACTIONS;

/**
 * Module Configuration: Employee Salary Structures
 */
export const EMPLOYEE_SALARY_STRUCTURES_CONFIG = defineModuleConfig(
  FEATURE_KEYS.EMPLOYEE_SALARY_STRUCTURES,
  {
    modelName: 'Employee Salary Structure',
    apiBasePath: '/api/service_payroll/employee-salary-structures',
    basePath: '/employees/employee-salary-structures',
    requireCompany: true,
    hasDetailsPage: true,
    defaultPageSize: 20,
    headerActions: [CREATE, MODEL_HISTORY],
    listActions: [VIEW, HISTORY],
    detailsActions: [DETAIL_EDIT, DETAIL_DELETE, DETAIL_HISTORY],
    filterKeys: ['employee', 'salary_structure_id', 'is_active'],
    defaultCollapsedFilters: true,
    guideId: 'employee-salary-structures',
    detailGuideId: 'employee-salary-structures/detail',
    guideFilterAliases: {
      company: 'employee-salary-structures.filter.company',
      employee: 'employee-salary-structures.filter.employee',
      salary_structure_id: 'employee-salary-structures.filter.salary_structure',
      is_active: 'employee-salary-structures.filter.status',
    },
    recordLabel: (row) => {
      const empName =
        row?.employee_full_name || row?.employee_details?.employee_full_name || row?.employee;
      const structName =
        row?.structure_name || row?.salary_structure_details?.structure_name || 'Salary Structure';
      return empName ? `${empName} (${structName})` : 'Employee Salary Structure';
    },
    search: {
      param: 'search',
      placeholder: 'Search by employee ID, name, structure name...',
    },
    deleteSuccessMessage: 'Sent for approval. The assignment stays until it is approved.',
    emptyText: 'No employee salary structure assignments found.',
  }
);

export default EMPLOYEE_SALARY_STRUCTURES_CONFIG;
