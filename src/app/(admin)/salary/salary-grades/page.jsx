'use client';

import { useState, useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';

import ModuleGuard from '@/components/guards/ModuleGuard';
import PageTitle from '@/components/ui/PageTitle';
import SmartTableSection from '@/components/table/SmartTableSection';
import CrudFilterBar from '@/components/crud/CrudFilterBar';
import { useModal } from '@/hooks/useModalView';
import { useFeaturePermissions } from '@/context/PermissionsStore';
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions';
import useCrudList from '@/hooks/useCrudList';

import { SALARY_GRADE_CONFIG } from './config/module.config';
import { salaryGradeApi } from './utils/salaryGradeApi';
import { useSalaryGradeTableConfig } from './hooks/useSalaryGradeTableConfig';
import CreateSalaryGradeModal from './modals/CreateSalaryGradeModal';
import EditSalaryGradeModal from './modals/EditSalaryGradeModal';
import CloneSalaryGradeModal from './modals/CloneSalaryGradeModal';
import SalaryGradeDetailsModal from './modals/SalaryGradeDetailsModal';

export default function SalaryGradesPage() {
  // 1. Declarative RBAC Permissions (Single Source of Truth)
  const { loading: permissionsLoading, can } = useFeaturePermissions(SALARY_GRADE_CONFIG);

  // 2. Universal CRUD List Engine (handles company, URL filters, pagination, TanStack Query)
  const crud = useCrudList(SALARY_GRADE_CONFIG, salaryGradeApi, {
    extraFilterKeys: ['min_salary', 'max_salary'],
  });

  // 3. Modals & Actions
  const createModal = useModal();
  const editModal = useModal();
  const cloneModal = useModal();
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

  const handleOpenClone = (row) => {
    setSelectedRecord(row);
    cloneModal.show();
  };

  const recordActions = useRecordActions({
    modelName: SALARY_GRADE_CONFIG.modelName,
    basePath: SALARY_GRADE_CONFIG.basePath,
    selectedCompany: crud.company,
    deleteApiFn: salaryGradeApi.delete,
    historyApiFn: salaryGradeApi.getHistory,
    modelHistoryApiFn: salaryGradeApi.getModelHistory,
    recordLabel: (row) => row?.grade_name || `Salary Grade #${row?.id}`,
    onDeleteSuccess: crud.refetch,
  });

  const { columns, actions } = useSalaryGradeTableConfig({
    can,
    onView: handleOpenDetails,
    onEdit: handleOpenEdit,
    onClone: handleOpenClone,
    onHistory: recordActions.recordHistoryModal.show,
    onDelete: recordActions.deleteConfirmModal.show,
  });

  // 4. Debounced inputs for custom numeric filters (Min / Max Salary)
  const [minSalaryInput, setMinSalaryInput] = useState(crud.filterValues.min_salary || '');
  const [maxSalaryInput, setMaxSalaryInput] = useState(crud.filterValues.max_salary || '');

  useEffect(() => {
    setMinSalaryInput(crud.filterValues.min_salary || '');
  }, [crud.filterValues.min_salary]);

  useEffect(() => {
    setMaxSalaryInput(crud.filterValues.max_salary || '');
  }, [crud.filterValues.max_salary]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (minSalaryInput !== (crud.filterValues.min_salary || '')) {
        crud.handleFilterChange('min_salary', minSalaryInput);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [minSalaryInput, crud.filterValues.min_salary, crud.handleFilterChange]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (maxSalaryInput !== (crud.filterValues.max_salary || '')) {
        crud.handleFilterChange('max_salary', maxSalaryInput);
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [maxSalaryInput, crud.filterValues.max_salary, crud.handleFilterChange]);

  const extraFilters = (
    <>
      <Col xs={12} xl={3} lg={3} md={6}>
        <div className="d-flex flex-column">
          <label className="form-label fs-13 fw-semibold">Min Salary</label>
          <input
            type="number"
            className="form-control"
            placeholder="Min Salary (≥ ৳)"
            value={minSalaryInput}
            onChange={(e) => setMinSalaryInput(e.target.value)}
          />
        </div>
      </Col>
      <Col xs={12} xl={3} lg={3} md={6}>
        <div className="d-flex flex-column">
          <label className="form-label fs-13 fw-semibold">Max Salary</label>
          <input
            type="number"
            className="form-control"
            placeholder="Max Salary (≤ ৳)"
            value={maxSalaryInput}
            onChange={(e) => setMaxSalaryInput(e.target.value)}
          />
        </div>
      </Col>
    </>
  );

  return (
    <ModuleGuard
      config={SALARY_GRADE_CONFIG}
      can={can}
      loading={permissionsLoading || crud.companyLoading}
      apiError={crud.apiError}
    >
      <PageTitle title={SALARY_GRADE_CONFIG.title} />

      <Row>
        <Col xl={12}>
          {/* Declarative Filter Bar */}
          <CrudFilterBar
            {...crud.filterProps}
            extraFilters={extraFilters}
            canCreate={can.create}
            canAuditViewModel={can.auditViewModel}
            onCreateClick={createModal.show}
            onOpenHistory={recordActions.modelHistoryModal.show}
          />

          {/* Smart Table with in-modal details preview (isNavigation={false}) */}
          <SmartTableSection
            title="Salary Grades"
            titleIcon="solar:card-broken"
            columns={columns}
            actions={actions}
            can={can}
            isNavigation={false}
            onRowClick={handleOpenDetails}
            rowClassName="entity-list-row cursor-pointer"
            emptyText="No salary grades found."
            {...crud.tableProps}
          />
        </Col>
      </Row>

      {/* Modals */}
      <CreateSalaryGradeModal
        show={createModal.open}
        onHide={createModal.hide}
        companies={crud.companies}
        preselectedCompany={crud.company}
        onSuccess={crud.refetch}
      />

      <EditSalaryGradeModal
        show={editModal.open}
        onHide={() => {
          editModal.hide();
          setSelectedRecord(null);
        }}
        record={selectedRecord}
        onSuccess={crud.refetch}
      />

      <CloneSalaryGradeModal
        show={cloneModal.open}
        onHide={() => {
          cloneModal.hide();
          setSelectedRecord(null);
        }}
        record={selectedRecord}
        onSuccess={crud.refetch}
      />

      {/* Declarative Quick-View Details Modal */}
      <SalaryGradeDetailsModal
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