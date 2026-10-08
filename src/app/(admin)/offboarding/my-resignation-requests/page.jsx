'use client';

import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';

import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import { useModal } from '@/hooks/useModalView';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useCrudList from '@/hooks/useCrudList';

import { MY_RESIGNATION_CONFIG } from './config/module.config';
import { myResignationRequestApi } from './utils/myResignationRequestApi';
import { useMyResignationRequestTableConfig } from './hooks/useMyResignationRequestTableConfig';
import CreateMyResignationRequestModal from './modals/CreateMyResignationRequestModal';

export default function MyResignationRequestsPage() {
  const router = useRouter();

  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(MY_RESIGNATION_CONFIG);

  // 2. Static Utils for User Company Context
  const { data: staticUtils } = useQuery({
    queryKey: [MY_RESIGNATION_CONFIG.queryKey, 'utils', 'static'],
    queryFn: () => myResignationRequestApi.getUtils({ static: 'true' }),
    staleTime: 5 * 60 * 1000,
  });

  const companyId = staticUtils?.company_id || staticUtils?.companies?.[0]?.id || '';

  // 3. Universal CRUD List Engine (Self-service module: requireCompany: false)
  const crud = useCrudList(MY_RESIGNATION_CONFIG, myResignationRequestApi, {
    requireCompany: false,
  });

  // 4. Modals & Actions
  const createModal = useModal();
  const recordActions = useRecordActions({
    modelName: MY_RESIGNATION_CONFIG.modelName,
    basePath: MY_RESIGNATION_CONFIG.basePath,
    historyApiFn: myResignationRequestApi.getHistory,
    modelHistoryApiFn: myResignationRequestApi.getModelHistory,
    recordLabel: (row) =>
      row?.resignation_reason_display || 'Resignation Request',
  });

  const { columns, actions } = useMyResignationRequestTableConfig({
    can,
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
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
            onOpenHistory={recordActions.modelHistoryModal.show}
          />

          {/* Smart Table with TanStack Query caching */}
          <SmartTableSection
            title="My Resignation Requests"
            titleIcon="solar:user-cross-broken"
            columns={columns}
            actions={actions}
            can={can}
            onRowClick={recordActions.handleView}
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
      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
}
