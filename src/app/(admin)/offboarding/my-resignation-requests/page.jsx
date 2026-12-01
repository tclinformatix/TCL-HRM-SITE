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
 * - Self-service module (`requireCompany: false` declared in module.config.js)
 * - Dedicated collapsible CrudFilterPanel & SmartTableSection
 */
export default function MyResignationRequestsPage() {
  const crud = useCrudList(MY_RESIGNATION_CONFIG, myResignationRequestApi);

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
