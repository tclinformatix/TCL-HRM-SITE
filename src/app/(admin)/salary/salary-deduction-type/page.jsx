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

import { SALARY_DEDUCTION_CONFIG } from './config/module.config';
import { salaryDeductionApi } from './utils/salaryDeductionApi';
import { useSalaryDeductionTableConfig } from './hooks/useSalaryDeductionTableConfig';
import CreateSalaryDeductionModal from './modals/CreateSalaryDeductionModal';
import EditSalaryDeductionModal from './modals/EditSalaryDeductionModal';
import SalaryDeductionDetailsModal from './modals/SalaryDeductionDetailsModal';

export default function SalaryDeductionTypesPage() {
  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(SALARY_DEDUCTION_CONFIG);

  // 2. Universal CRUD List Engine (handles company, URL filters, pagination, TanStack Query)
  const crud = useCrudList(SALARY_DEDUCTION_CONFIG, salaryDeductionApi);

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
    modelName: SALARY_DEDUCTION_CONFIG.modelName,
    basePath: SALARY_DEDUCTION_CONFIG.basePath,
    selectedCompany: crud.company,
    deleteApiFn: salaryDeductionApi.delete,
    historyApiFn: salaryDeductionApi.getHistory,
    modelHistoryApiFn: salaryDeductionApi.getModelHistory,
    recordLabel: (row) => row?.deduction_name || `Deduction #${row?.id}`,
    onDeleteSuccess: crud.refetch,
  });

  const { columns, actions } = useSalaryDeductionTableConfig({
    can,
    onView: handleOpenDetails,
    onEdit: handleOpenEdit,
    onHistory: recordActions.recordHistoryModal.show,
    onDelete: recordActions.deleteConfirmModal.show,
  });

  return (
    <ModuleGuard
      config={SALARY_DEDUCTION_CONFIG}
      can={can}
      loading={permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={SALARY_DEDUCTION_CONFIG.title} />

      <Row>
        <Col xl={12}>
          {/* Declarative Filter Bar (Auto-renders company, category, calculation_type, is_mandatory, is_active) */}
          <CrudFilterBar
            {...crud.filterProps}
            canCreate={can.create}
            canAuditViewModel={can.auditViewModel}
            onCreateClick={createModal.show}
            onOpenHistory={recordActions.modelHistoryModal.show}
          />

          {/* Smart Table with in-modal details preview (isNavigation={false}) */}
          <SmartTableSection
            title="Salary Deduction Types"
            titleIcon="solar:card-recive-broken"
            columns={columns}
            actions={actions}
            can={can}
            isNavigation={false}
            onRowClick={handleOpenDetails}
            rowClassName="entity-list-row cursor-pointer"
            emptyText="No salary deduction types found."
            {...crud.tableProps}
          />
        </Col>
      </Row>

      {/* Modals */}
      <CreateSalaryDeductionModal
        show={createModal.open}
        onHide={createModal.hide}
        companies={crud.companies}
        preselectedCompany={crud.company}
        onSuccess={crud.refetch}
      />

      <EditSalaryDeductionModal
        show={editModal.open}
        onHide={() => {
          editModal.hide();
          setSelectedRecord(null);
        }}
        record={selectedRecord}
        onSuccess={crud.refetch}
      />

      {/* Declarative Quick-View Details Modal */}
      <SalaryDeductionDetailsModal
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