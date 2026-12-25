'use client';

import { useCrudList, CrudListPage } from '@/core';
import { EMPLOYEE_INVESTMENT_CONFIG } from './config/module.config';
import { employeeInvestmentManagementApi } from './utils/employeeInvestmentManagementApi';
import { useEmployeeInvestmentManagementTableConfig } from './hooks/useEmployeeInvestmentManagementTableConfig';
import CreateEmployeeInvestmentManagementModal from './modals/CreateEmployeeInvestmentManagementModal';

/**
 * Employee Investment Management List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel with employee, fiscal year, and status dropdowns
 * - SmartTableSection with listActions from module.config.js
 * - Integrated CreateModal
 */
export default function EmployeeInvestmentManagementPage() {
  const crud = useCrudList(
    EMPLOYEE_INVESTMENT_CONFIG,
    employeeInvestmentManagementApi
  );

  const { columns } = useEmployeeInvestmentManagementTableConfig({
    basePath: EMPLOYEE_INVESTMENT_CONFIG.basePath,
  });

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      CreateModal={CreateEmployeeInvestmentManagementModal}
    />
  );
}
