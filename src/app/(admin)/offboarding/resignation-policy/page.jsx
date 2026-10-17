'use client';

import { useCrudList, CrudListPage } from '@/core';
import { RESIGNATION_POLICY_CONFIG } from './config/module.config';
import { resignationPolicyApi } from './utils/resignationPolicyApi';
import { useResignationPolicyTableConfig } from './hooks/useResignationPolicyTableConfig';
import CreateResignationPolicyModal from './modals/CreateResignationPolicyModal';
import EditResignationPolicyModal from './modals/EditResignationPolicyModal';

/**
 * Resignation Policy List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel with company dropdown and filters
 * - SmartTableSection with listActions from module.config.js
 * - Integrated CreateModal and EditModal
 */
export default function ResignationPolicyPage() {
  const crud = useCrudList(RESIGNATION_POLICY_CONFIG, resignationPolicyApi, {
    recordLabel: (row) => row?.notice_period_name || 'Resignation Policy',
  });

  const { columns } = useResignationPolicyTableConfig();

  return (
    <CrudListPage
      config={RESIGNATION_POLICY_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={(modalProps) => (
        <CreateResignationPolicyModal
          {...modalProps}
          companies={crud.companies}
          preselectedCompany={crud.company}
          onSuccess={crud.refetch}
        />
      )}
      EditModal={(modalProps) => (
        <EditResignationPolicyModal
          {...modalProps}
          companies={crud.companies}
          onSuccess={crud.refetch}
        />
      )}
      emptyText="No resignation policies found for the selected company."
    />
  );
}
