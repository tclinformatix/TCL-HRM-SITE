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

import { TERMINATION_POLICY_CONFIG } from './config/module.config';
import { terminationPolicyApi } from './utils/terminationPolicyApi';
import { useTerminationPolicyTableConfig } from './hooks/useTerminationPolicyTableConfig';
import CreateTerminationPolicyModal from './modals/CreateTerminationPolicyModal';
import EditTerminationPolicyModal from './modals/EditTerminationPolicyModal';

export default function TerminationPolicyPage() {
  const router = useRouter();

  // 1. Declarative RBAC Permissions
  const { loading: permissionsLoading, can } = useFeaturePermissions(TERMINATION_POLICY_CONFIG);

  // 2. Universal CRUD List Engine (handles company, URL sync, pagination, TanStack Query)
  const crud = useCrudList(TERMINATION_POLICY_CONFIG, terminationPolicyApi);

  // 3. Modals & Actions
  const createModal = useModal();
  const editModal = useModal();
  const [selectedRecord, setSelectedRecord] = useState(null);

  const recordActions = useRecordActions({
    modelName: TERMINATION_POLICY_CONFIG.modelName,
    basePath: TERMINATION_POLICY_CONFIG.basePath,
    selectedCompany: crud.company,
    urlCompanyKey: 'company_id',
    deleteApiFn: terminationPolicyApi.delete,
    historyApiFn: terminationPolicyApi.getHistory,
    modelHistoryApiFn: terminationPolicyApi.getModelHistory,
    recordLabel: (row) => row?.notice_period_name || `#${row?.id}`,
    onDeleteSuccess: () => crud.refetch(),
  });

  const { columns, actions } = useTerminationPolicyTableConfig({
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
      config={TERMINATION_POLICY_CONFIG}
      can={can}
      loading={permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={TERMINATION_POLICY_CONFIG.title} />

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
            title="Termination Policies"
            titleIcon="solar:shield-check-broken"
            columns={columns}
            actions={actions}
            can={can}
            onRowClick={recordActions.handleView}
            rowClassName="entity-list-row cursor-pointer"
            emptyText="No termination policies found for the selected company."
            {...crud.tableProps}
          />
        </Col>
      </Row>

      {/* Create Policy Modal */}
      <CreateTerminationPolicyModal
        show={createModal.open}
        onHide={createModal.hide}
        companies={crud.companies}
        preselectedCompany={crud.company}
        onSuccess={crud.refetch}
      />

      {/* Edit Policy Modal */}
      <EditTerminationPolicyModal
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
