'use client';

import { useState } from 'react';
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

import { RESIGNATION_POLICY_CONFIG } from './config/module.config';
import { resignationPolicyApi } from './utils/resignationPolicyApi';
import { useResignationPolicyTableConfig } from './hooks/useResignationPolicyTableConfig';
import CreateResignationPolicyModal from './modals/CreateResignationPolicyModal';
import EditResignationPolicyModal from './modals/EditResignationPolicyModal';

export default function ResignationPolicyPage() {
  const router = useRouter();

  // 1. Declarative RBAC Permissions
  const { loading: permissionsLoading, can } = useFeaturePermissions(RESIGNATION_POLICY_CONFIG);

  // 2. Universal CRUD List Engine (handles company, URL sync, pagination, TanStack Query)
  const crud = useCrudList(RESIGNATION_POLICY_CONFIG, resignationPolicyApi);

  // 3. Modals & Actions
  const createModal = useModal();
  const editModal = useModal();
  const [selectedRecord, setSelectedRecord] = useState(null);

  const recordActions = useRecordActions({
    modelName: RESIGNATION_POLICY_CONFIG.modelName,
    basePath: RESIGNATION_POLICY_CONFIG.basePath,
    selectedCompany: crud.company,
    urlCompanyKey: 'company_id',
    deleteApiFn: resignationPolicyApi.delete,
    historyApiFn: resignationPolicyApi.getHistory,
    modelHistoryApiFn: resignationPolicyApi.getModelHistory,
    recordLabel: (row) => row?.notice_period_name || `#${row?.id}`,
    onDeleteSuccess: () => crud.refetch(),
  });

  const { columns, actions } = useResignationPolicyTableConfig({
    can,
    onView: recordActions.handleView,
    onEdit: (row) => {
      setSelectedRecord(row);
      editModal.show();
    },
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  });

  return (
    <ModuleGuard
      config={RESIGNATION_POLICY_CONFIG}
      can={can}
      loading={permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={RESIGNATION_POLICY_CONFIG.title} />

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
            title="Resignation Policies"
            titleIcon="solar:document-text-broken"
            columns={columns}
            actions={actions}
            can={can}
            onRowClick={recordActions.handleView}
            rowClassName="entity-list-row cursor-pointer"
            emptyText="No resignation policies found for the selected company."
            {...crud.tableProps}
          />
        </Col>
      </Row>

      {/* Create Policy Modal */}
      <CreateResignationPolicyModal
        show={createModal.open}
        onHide={createModal.hide}
        companies={crud.companies}
        preselectedCompany={crud.company}
        onSuccess={crud.refetch}
      />

      {/* Edit Policy Modal */}
      <EditResignationPolicyModal
        show={editModal.open}
        onHide={editModal.hide}
        record={selectedRecord}
        companies={crud.companies}
        onSuccess={crud.refetch}
      />

      {/* Global Action Modals (Delete Confirm, Record History & Model History) */}
      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
}
