'use client';

import { useCrudList, CrudListPage } from '@/core';
import { RESIGNATION_POLICY_CONFIG } from './config/module.config';
import { resignationPolicyApi } from './utils/resignationPolicyApi';
import { useResignationPolicyTableConfig } from './hooks/useResignationPolicyTableConfig';
import CreateResignationPolicyModal from './modals/CreateResignationPolicyModal';

/**
 * Resignation Policy List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel with company dropdown and filters
 * - SmartTableSection with listActions from module.config.js
 * - Integrated CreateModal (EditModal handled on dedicated [id] details page)
 */
export default function ResignationPolicyPage() {
  const crud = useCrudList(RESIGNATION_POLICY_CONFIG, resignationPolicyApi);
  const { columns } = useResignationPolicyTableConfig({ basePath: RESIGNATION_POLICY_CONFIG.basePath });

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      CreateModal={CreateResignationPolicyModal}
    />
  );
}
