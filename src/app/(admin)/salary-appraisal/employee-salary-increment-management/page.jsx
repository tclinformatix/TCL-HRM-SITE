'use client';

import { useCrudList, CrudListPage } from '@/core';
import { EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG } from './config/module.config';
import { salaryIncrementManagementApi } from './utils/salaryIncrementManagementApi';
import { useSalaryIncrementManagementTableConfig } from './hooks/useSalaryIncrementManagementTableConfig';
import CreateSalaryIncrementModal from './modals/CreateSalaryIncrementModal';

/**
 * Employee Salary Increment Management List Page
 *
 * Implemented with universal CrudListPage:
 * - Fully declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel
 * - SmartTableSection with listActions from module.config.js
 */
export default function EmployeeSalaryIncrementManagementPage() {
  const crud = useCrudList(
    EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG,
    salaryIncrementManagementApi
  );

  const { columns } = useSalaryIncrementManagementTableConfig();

  return (
    <CrudListPage
      config={EMPLOYEE_SALARY_INCREMENT_MANAGEMENT_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={(modalProps) => (
        <CreateSalaryIncrementModal
          {...modalProps}
          companies={crud.companies}
          preselectedCompany={crud.company}
        />
      )}
      emptyText="No salary increment requests found."
    />
  );
}
