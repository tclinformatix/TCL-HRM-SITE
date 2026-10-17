'use client';

import { useCrudList, CrudListPage } from '@/core';
import { TERMINATION_CONFIG } from './config/module.config';
import { terminationApi } from './utils/terminationApi';
import { useTerminationTableConfig } from './hooks/useTerminationTableConfig';
import CreateTerminationModal from './modals/CreateTerminationModal';

/**
 * Employee Termination Management List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel with company dropdown and filters
 * - SmartTableSection with listActions from module.config.js
 * - Integrated CreateModal
 */
export default function EmployeeTerminationManagementPage() {
  const crud = useCrudList(TERMINATION_CONFIG, terminationApi, {
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name || row?.employee_details?.name || 'Termination Record',
  });

  const { columns } = useTerminationTableConfig();

  return (
    <CrudListPage
      config={TERMINATION_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={(modalProps) => (
        <CreateTerminationModal
          {...modalProps}
          companies={crud.companies}
          preselectedCompany={crud.company}
          onSuccess={crud.refetch}
        />
      )}
      emptyText="No termination records found."
    />
  );
}
