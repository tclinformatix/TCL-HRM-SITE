'use client';

import { useCrudList, CrudListPage } from '@/core';
import { RESIGNATION_CONFIG } from './config/module.config';
import { resignationApi } from './utils/resignationApi';
import { useResignationTableConfig } from './hooks/useResignationTableConfig';
import CreateResignationModal from './modals/CreateResignationModal';

/**
 * Employee Resignation Management List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel with company dropdown and filters
 * - SmartTableSection with listActions from module.config.js
 */
export default function ResignationManagementPage() {
  const crud = useCrudList(RESIGNATION_CONFIG, resignationApi, {
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name || row?.employee_details?.name || 'Resignation Request',
  });

  const { columns } = useResignationTableConfig();

  return (
    <CrudListPage
      config={RESIGNATION_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={(modalProps) => (
        <CreateResignationModal
          {...modalProps}
          companies={crud.companies}
          preselectedCompany={crud.company}
        />
      )}
      emptyText="No resignation requests found."
    />
  );
}
