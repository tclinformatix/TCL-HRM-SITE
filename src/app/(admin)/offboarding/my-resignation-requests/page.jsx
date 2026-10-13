'use client';

import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';

import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import { useModal } from '@/hooks/useModalView';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import useCurrentEmployee from '@/hooks/useCurrentEmployee';
import { ModuleActionModals } from '@/hooks/useRecordActions';
import useCrudList from '@/hooks/useCrudList';

import { MY_RESIGNATION_CONFIG } from './config/module.config';
import { myResignationRequestApi } from './utils/myResignationRequestApi';
import { useMyResignationRequestTableConfig } from './hooks/useMyResignationRequestTableConfig';
import CreateMyResignationRequestModal from './modals/CreateMyResignationRequestModal';

export default function MyResignationRequestsPage() {
  const router = useRouter();

  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(MY_RESIGNATION_CONFIG);

  // 2. Authenticated Employee Profile & Company Context
  const { companyId } = useCurrentEmployee();

  // 3. Universal CRUD List Engine (Self-service module: requireCompany: false)
  const crud = useCrudList(MY_RESIGNATION_CONFIG, myResignationRequestApi, {
    requireCompany: false,
    recordLabel: (row) =>
      row?.resignation_reason_display || 'Resignation Request',
  });

  // 4. Modals & Actions
  const createModal = useModal();

  const { columns, actions } = useMyResignationRequestTableConfig({
    can,
    onView: crud.handleView,
    onHistory: crud.onRowHistory,
  });

  return (
    <ModuleGuard
      config={MY_RESIGNATION_CONFIG}
      can={can}
      loading={permissionsLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={MY_RESIGNATION_CONFIG.title} />

      <Row>
        <Col xl={12}>
          {/* Declarative Filter Bar */}
          <CrudFilterBar
            {...crud.filterProps}
            canCreate={can.create}
            canAuditViewModel={can.auditViewModel}
            onCreateClick={createModal.show}
          />

          {/* Smart Table with TanStack Query caching */}
          <SmartTableSection
            title="My Resignation Requests"
            titleIcon="solar:user-cross-broken"
            columns={columns}
            actions={actions}
            can={can}
            onRowClick={crud.handleView}
            rowClassName="entity-list-row cursor-pointer"
            emptyText="No resignation requests found."
            {...crud.tableProps}
          />
        </Col>
      </Row>

      {/* Create Resignation Modal */}
      <CreateMyResignationRequestModal
        show={createModal.open}
        onHide={createModal.hide}
        companyId={companyId}
        onSuccess={(res) => {
          if (res?.id) {
            router.push(`${MY_RESIGNATION_CONFIG.basePath}/${res.id}`);
          }
        }}
      />

      {/* Global Action Modals (Record History & Model History) */}
      <ModuleActionModals recordActions={crud.recordActions} />
    </ModuleGuard>
  );
}
