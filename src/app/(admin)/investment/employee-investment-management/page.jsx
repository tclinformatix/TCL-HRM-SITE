'use client';

import { useCrudList, CrudListPage } from '@/core';
import { EMPLOYEE_INVESTMENT_CONFIG } from './config/module.config';
import { employeeInvestmentManagementApi } from './utils/employeeInvestmentManagementApi';
import { useEmployeeInvestmentManagementTableConfig } from './hooks/useEmployeeInvestmentManagementTableConfig';
import CreateEmployeeInvestmentManagementModal from './modals/CreateEmployeeInvestmentManagementModal';
import EditEmployeeInvestmentManagementModal from './modals/EditEmployeeInvestmentManagementModal';

/**
 * Employee Investment Management List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel with company, employee, fiscal year, and status dropdowns
 * - SmartTableSection with listActions from module.config.js
 * - Integrated CreateModal and EditModal
 */
export default function EmployeeInvestmentManagementPage() {
  const crud = useCrudList(
    EMPLOYEE_INVESTMENT_CONFIG,
    employeeInvestmentManagementApi,
    {
      recordLabel: (row) =>
        row?.employee_details?.employee_full_name
          ? `${row.employee_details.employee_full_name} (${row.investment_type_display || row.investment_type || 'Investment'})`
          : 'Employee Investment',
    }
  );

  const { columns } = useEmployeeInvestmentManagementTableConfig();

  return (
    <CrudListPage
      config={EMPLOYEE_INVESTMENT_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={(modalProps) => (
        <CreateEmployeeInvestmentManagementModal
          {...modalProps}
          companies={crud.companies}
          preselectedCompany={crud.company}
          onSuccess={crud.refetch}
        />
      )}
      EditModal={(modalProps) => (
        <EditEmployeeInvestmentManagementModal
          {...modalProps}
          onSuccess={crud.refetch}
        />
      )}
      emptyText="No investment declarations found."
    />
  );
}
