'use client';

import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';

import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import { useModal } from '@/hooks/useModalView';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useCrudList from '@/hooks/useCrudList';

import { RESIGNATION_CONFIG } from './config/module.config';
import { resignationApi } from './utils/resignationApi';
import { useResignationTableConfig } from './hooks/useResignationTableConfig';
import CreateResignationModal from './modals/CreateResignationModal';

export default function ResignationManagementPage() {
  const router = useRouter();

  // 1. Declarative RBAC Permissions
  const { loading: permissionsLoading, can } = useFeaturePermissions(RESIGNATION_CONFIG);

  // 2. Universal CRUD List Engine (handles company, URL filters, pagination, TanStack Query)
  const crud = useCrudList(RESIGNATION_CONFIG, resignationApi);

  // 3. Modals & Actions
  const createModal = useModal();
  const recordActions = useRecordActions({
    modelName: RESIGNATION_CONFIG.modelName,
    basePath: RESIGNATION_CONFIG.basePath,
    selectedCompany: crud.company,
    historyApiFn: resignationApi.getHistory,
    modelHistoryApiFn: resignationApi.getModelHistory,
    recordLabel: (row) =>
      row?.employee_details?.employee_full_name || row?.employee_details?.name || 'Resignation Request',
  });

  const { columns, actions } = useResignationTableConfig({
    can,
    onView: recordActions.handleView,
    onHistory: recordActions.recordHistoryModal.show,
  });

  return (
    <ModuleGuard
      config={RESIGNATION_CONFIG}
      can={can}
      loading={permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={RESIGNATION_CONFIG.title} />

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

          {/* Smart Table with flicker-free TanStack Query data */}
          <SmartTableSection
            title="Resignation Requests"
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
      <CreateResignationModal
        show={createModal.open}
        onHide={createModal.hide}
        companies={crud.companies}
        preselectedCompany={crud.company}
        onSuccess={(res) => {
          if (res?.id) {
            router.push(`${RESIGNATION_CONFIG.basePath}/${res.id}`);
          }
        }}
      />

      {/* Global Action Modals (Record History & Model History) */}
      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
}
