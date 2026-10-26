'use client';

import { useCrudList, CrudListPage } from '@/core';
import { TERMINATION_POLICY_CONFIG } from './config/module.config';
import { terminationPolicyApi } from './utils/terminationPolicyApi';
import { useTerminationPolicyTableConfig } from './hooks/useTerminationPolicyTableConfig';
import CreateTerminationPolicyModal from './modals/CreateTerminationPolicyModal';

/**
 * Termination Policy List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel with company dropdown and filters
 * - SmartTableSection with listActions from module.config.js
 * - Integrated CreateModal (EditModal handled on dedicated [id] details page)
 */
export default function TerminationPolicyPage() {
  const crud = useCrudList(TERMINATION_POLICY_CONFIG, terminationPolicyApi);
  const { columns } = useTerminationPolicyTableConfig({ basePath: TERMINATION_POLICY_CONFIG.basePath });

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      CreateModal={CreateTerminationPolicyModal}
    />
  );
}

