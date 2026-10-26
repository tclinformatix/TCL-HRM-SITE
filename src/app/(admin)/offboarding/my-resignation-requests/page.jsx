'use client';

import { useCrudList, CrudListPage } from '@/core';
import { MY_RESIGNATION_CONFIG } from './config/module.config';
import { myResignationRequestApi } from './utils/myResignationRequestApi';
import { useMyResignationRequestTableConfig } from './hooks/useMyResignationRequestTableConfig';
import CreateMyResignationRequestModal from './modals/CreateMyResignationRequestModal';

/**
 * My Resignation Requests List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel
 * - Self-service module without mandatory company filter enforcement
 */
export default function MyResignationRequestsPage() {
  const crud = useCrudList(MY_RESIGNATION_CONFIG, myResignationRequestApi, {
    requireCompany: false,
  });

  const { columns } = useMyResignationRequestTableConfig({
    basePath: MY_RESIGNATION_CONFIG.basePath,
  });

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      CreateModal={CreateMyResignationRequestModal}
    />
  );
}
