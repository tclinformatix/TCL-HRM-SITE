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
  const crud = useCrudList(RESIGNATION_CONFIG, resignationApi);
  const { columns } = useResignationTableConfig({ basePath: RESIGNATION_CONFIG.basePath });

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      CreateModal={CreateResignationModal}
    />
  );
}
