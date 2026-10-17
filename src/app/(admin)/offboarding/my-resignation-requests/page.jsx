'use client';

import { useCrudList, CrudListPage } from '@/core';
import useCurrentEmployee from '@/hooks/useCurrentEmployee';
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
  const { companyId } = useCurrentEmployee();

  const crud = useCrudList(MY_RESIGNATION_CONFIG, myResignationRequestApi, {
    requireCompany: false,
    recordLabel: (row) =>
      row?.resignation_reason_display || 'Resignation Request',
  });

  const { columns } = useMyResignationRequestTableConfig();

  return (
    <CrudListPage
      config={MY_RESIGNATION_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={(modalProps) => (
        <CreateMyResignationRequestModal
          {...modalProps}
          companyId={companyId}
        />
      )}
      emptyText="No resignation requests found."
    />
  );
}
