'use client';

import { useCrudList, CrudListPage } from '@/core';
import { EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG } from './config/module.config';
import { employeeSalaryIncrementRequestApi } from './utils/employeeSalaryIncrementRequestApi';
import { useEmployeeSalaryIncrementRequestTableConfig } from './hooks/useEmployeeSalaryIncrementRequestTableConfig';
import CreateSalaryIncrementRequestModal from './modals/CreateSalaryIncrementRequestModal';

/**
 * My Salary Increment Requests List Page
 *
 * Implemented with universal CrudListPage:
 * - Fully declarative RBAC permission guard & TanStack Query lifecycle
 * - Employee self-service view (requireCompany: false)
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel
 * - SmartTableSection with listActions from module.config.js
 */
export default function EmployeeSalaryIncrementRequestPage() {
  const crud = useCrudList(
    EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG,
    employeeSalaryIncrementRequestApi,
    {
      requireCompany: false,
      recordLabel: (row) =>
        row?.employee_details?.employee_full_name || 'Salary Increment Request',
    }
  );

  const { columns } = useEmployeeSalaryIncrementRequestTableConfig();

  return (
    <CrudListPage
      config={EMPLOYEE_SALARY_INCREMENT_REQUEST_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={CreateSalaryIncrementRequestModal}
      createLabel="New Increment Request"
      emptyText="No salary increment requests found."
    />
  );
}
