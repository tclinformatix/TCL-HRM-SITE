'use client';

import { useState } from 'react';
import { Col, Row } from 'react-bootstrap';

import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import { useModal } from '@/hooks/useModalView';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useCrudList from '@/hooks/useCrudList';

import { BONUS_TYPES_CONFIG } from './config/module.config';
import { bonusTypesApi } from './utils/bonusTypesApi';
import { useBonusTypesTableConfig } from './hooks/useBonusTypesTableConfig';
import CreateBonusTypeModal from './modals/CreateBonusTypeModal';
import EditBonusTypeModal from './modals/EditBonusTypeModal';
import BonusTypeDetailsModal from './modals/BonusTypeDetailsModal';

export default function BonusTypesPage() {
  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(BONUS_TYPES_CONFIG);

  // 2. Universal CRUD List Engine (handles company, URL filters, pagination, TanStack Query)
  const crud = useCrudList(BONUS_TYPES_CONFIG, bonusTypesApi);

  // 3. Modals & Actions
  const createModal = useModal();
  const editModal = useModal();
  const detailsModal = useModal();
  const [selectedRecord, setSelectedRecord] = useState(null);

  const handleOpenDetails = (row) => {
    setSelectedRecord(row);
    detailsModal.show();
  };

  const handleOpenEdit = (row) => {
    setSelectedRecord(row);
    editModal.show();
  };

  const recordActions = useRecordActions({
    modelName: BONUS_TYPES_CONFIG.modelName,
    basePath: BONUS_TYPES_CONFIG.basePath,
    selectedCompany: crud.company,
    deleteApiFn: bonusTypesApi.delete,
    historyApiFn: bonusTypesApi.getHistory,
    modelHistoryApiFn: bonusTypesApi.getModelHistory,
    recordLabel: (row) => row?.bonus_name || `Bonus #${row?.id}`,
    onDeleteSuccess: crud.refetch,
  });

  const { columns, actions } = useBonusTypesTableConfig({
    can,
    onView: handleOpenDetails,
    onEdit: handleOpenEdit,
    onHistory: recordActions.recordHistoryModal.show,
    onDelete: recordActions.deleteConfirmModal.show,
  });

  return (
    <ModuleGuard
      config={BONUS_TYPES_CONFIG}
      can={can}
      loading={permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={BONUS_TYPES_CONFIG.title} />

      <Row>
        <Col xl={12}>
          {/* Declarative Filter Bar (Auto-renders company, calculation_type, is_taxable, is_recurring, is_active) */}
          <CrudFilterBar
            {...crud.filterProps}
            canCreate={can.create}
            canAuditViewModel={can.auditViewModel}
            onCreateClick={createModal.show}
            onOpenHistory={recordActions.modelHistoryModal.show}
          />

          {/* Smart Table with in-modal details preview (isNavigation={false}) */}
          <SmartTableSection
            title="Bonus Types"
            titleIcon="solar:gift-broken"
            columns={columns}
            actions={actions}
            can={can}
            isNavigation={false}
            onRowClick={handleOpenDetails}
            rowClassName="entity-list-row cursor-pointer"
            emptyText="No bonus types found."
            {...crud.tableProps}
          />
        </Col>
      </Row>

      {/* Modals */}
      <CreateBonusTypeModal
        show={createModal.open}
        onHide={createModal.hide}
        companies={crud.companies}
        preselectedCompany={crud.company}
        onSuccess={crud.refetch}
      />

      <EditBonusTypeModal
        show={editModal.open}
        onHide={() => {
          editModal.hide();
          setSelectedRecord(null);
        }}
        record={selectedRecord}
        onSuccess={crud.refetch}
      />

      {/* Declarative Quick-View Details Modal */}
      <BonusTypeDetailsModal
        show={detailsModal.open}
        onHide={() => {
          detailsModal.hide();
          setSelectedRecord(null);
        }}
        record={selectedRecord}
      />

      {/* Global Action Modals (Delete Confirm, Record History & Model History) */}
      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
}