'use client';

import { useCrudList, CrudListPage } from '@/core';
import { TERMINATION_POLICY_CONFIG } from './config/module.config';
import { terminationPolicyApi } from './utils/terminationPolicyApi';
import { useTerminationPolicyTableConfig } from './hooks/useTerminationPolicyTableConfig';
import CreateTerminationPolicyModal from './modals/CreateTerminationPolicyModal';
import EditTerminationPolicyModal from './modals/EditTerminationPolicyModal';

/**
 * Termination Policy List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel with company dropdown and filters
 * - SmartTableSection with listActions from module.config.js
 * - Integrated CreateModal and EditModal
 */
export default function TerminationPolicyPage() {
  const crud = useCrudList(TERMINATION_POLICY_CONFIG, terminationPolicyApi, {
    recordLabel: (row) => row?.notice_period_name || 'Termination Policy',
  });

  const { columns } = useTerminationPolicyTableConfig();

  return (
    <CrudListPage
      config={TERMINATION_POLICY_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={(modalProps) => (
        <CreateTerminationPolicyModal
          {...modalProps}
          companies={crud.companies}
          preselectedCompany={crud.company}
          onSuccess={crud.refetch}
        />
      )}
      EditModal={(modalProps) => (
        <EditTerminationPolicyModal
          {...modalProps}
          companies={crud.companies}
          onSuccess={crud.refetch}
        />
      )}
      emptyText="No termination policies found for the selected company."
    />
  );
}
