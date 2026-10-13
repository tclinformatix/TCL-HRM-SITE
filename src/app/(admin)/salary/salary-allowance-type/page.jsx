'use client';

import { useState } from 'react';
import { Col, Row } from 'react-bootstrap';

import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import { useModal } from '@/hooks/useModalView';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import { ModuleActionModals } from '@/hooks/useRecordActions';
import useCrudList from '@/hooks/useCrudList';

import { SALARY_ALLOWANCE_CONFIG } from './config/module.config';
import { salaryAllowanceApi } from './utils/salaryAllowanceApi';
import { useSalaryAllowanceTableConfig } from './hooks/useSalaryAllowanceTableConfig';
import CreateSalaryAllowanceModal from './modals/CreateSalaryAllowanceModal';
import EditSalaryAllowanceModal from './modals/EditSalaryAllowanceModal';
import SalaryAllowanceDetailsModal from './modals/SalaryAllowanceDetailsModal';

export default function SalaryAllowancesPage() {
  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(SALARY_ALLOWANCE_CONFIG);

  // 2. Universal CRUD List Engine (handles company, URL filters, pagination, TanStack Query, record actions)
  const crud = useCrudList(SALARY_ALLOWANCE_CONFIG, salaryAllowanceApi, {
    recordLabel: (row) => row?.allowance_name || 'Allowance Type',
  });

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

  const { columns, actions } = useSalaryAllowanceTableConfig({
    can,
    onView: handleOpenDetails,
    onEdit: handleOpenEdit,
    onHistory: crud.onRowHistory,
    onDelete: crud.onDelete,
  });

  return (
    <ModuleGuard
      config={SALARY_ALLOWANCE_CONFIG}
      can={can}
      loading={permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={SALARY_ALLOWANCE_CONFIG.title} />

      <Row>
        <Col xl={12}>
          {/* Declarative Filter Bar (Auto-renders company, calculation_type, is_taxable, is_mandatory, is_active) */}
          <CrudFilterBar
            {...crud.filterProps}
            canCreate={can.create}
            canAuditViewModel={can.auditViewModel}
            onCreateClick={createModal.show}
          />

          {/* Smart Table with in-modal details preview (isNavigation={false}) */}
          <SmartTableSection
            title="Salary Allowance Types"
            titleIcon="solar:wallet-money-broken"
            columns={columns}
            actions={actions}
            can={can}
            isNavigation={false}
            onRowClick={handleOpenDetails}
            rowClassName="entity-list-row cursor-pointer"
            emptyText="No salary allowance types found."
            {...crud.tableProps}
          />
        </Col>
      </Row>

      {/* Modals */}
      <CreateSalaryAllowanceModal
        show={createModal.open}
        onHide={createModal.hide}
        companies={crud.companies}
        preselectedCompany={crud.company}
        onSuccess={crud.refetch}
      />

      <EditSalaryAllowanceModal
        show={editModal.open}
        onHide={() => {
          editModal.hide();
          setSelectedRecord(null);
        }}
        record={selectedRecord}
        onSuccess={crud.refetch}
      />

      {/* Declarative Quick-View Details Modal */}
      <SalaryAllowanceDetailsModal
        show={detailsModal.open}
        onHide={() => {
          detailsModal.hide();
          setSelectedRecord(null);
        }}
        record={selectedRecord}
      />

      {/* Global Action Modals (Delete Confirm, Record History & Model History) */}
      <ModuleActionModals recordActions={crud.recordActions} />
    </ModuleGuard>
  );
}