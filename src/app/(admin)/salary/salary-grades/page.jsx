'use client';

import React, { useState, useEffect } from 'react';
import { Col } from 'react-bootstrap';
import { useCrudList, CrudListPage, useModal } from '@/core';

import { SALARY_GRADE_CONFIG } from './config/module.config';
import { salaryGradeApi } from './utils/salaryGradeApi';
import { useSalaryGradeTableConfig } from './hooks/useSalaryGradeTableConfig';
import CreateSalaryGradeModal from './modals/CreateSalaryGradeModal';
import EditSalaryGradeModal from './modals/EditSalaryGradeModal';
import CloneSalaryGradeModal from './modals/CloneSalaryGradeModal';
import SalaryGradeDetailsModal from './modals/SalaryGradeDetailsModal';

/**
 * Salary Grades List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel with company and active status filters
 * - Numeric range extra filters (Min / Max Salary) with debounced input
 * - SmartTableSection with in-modal details preview and clone actions
 * - Integrated CreateModal, EditModal, CloneModal, and DetailsModal
 */
export default function SalaryGradesPage() {
  const crud = useCrudList(SALARY_GRADE_CONFIG, salaryGradeApi, {
    extraFilterKeys: ['min_salary', 'max_salary'],
    recordLabel: (row) => row?.grade_name || 'Salary Grade',
  });

  const detailsModal = useModal();
  const cloneModal = useModal();
  const [selectedRecord, setSelectedRecord] = useState(null);

  const handleOpenDetails = (row) => {
    setSelectedRecord(row);
    detailsModal.show();
  };

  const handleOpenClone = (row) => {
    setSelectedRecord(row);
    cloneModal.show();
  };

  const { columns, actions } = useSalaryGradeTableConfig();

  // Debounced inputs for custom numeric filters (Min / Max Salary)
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
    <CrudListPage
      config={SALARY_GRADE_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      isNavigation={false}
      onView={handleOpenDetails}
      onClone={handleOpenClone}
      onRowClick={handleOpenDetails}
      extraFilters={extraFilters}
      CreateModal={(modalProps) => (
        <CreateSalaryGradeModal
          {...modalProps}
          companies={crud.companies}
          preselectedCompany={crud.company}
          onSuccess={crud.refetch}
        />
      )}
      EditModal={(modalProps) => (
        <EditSalaryGradeModal
          {...modalProps}
          onSuccess={crud.refetch}
        />
      )}
      emptyText="No salary grades found."
    >
      {/* Clone Confirmation Modal */}
      <CloneSalaryGradeModal
        show={cloneModal.open}
        onHide={() => {
          cloneModal.hide();
          setSelectedRecord(null);
        }}
        record={selectedRecord}
        onSuccess={crud.refetch}
      />

      {/* Details Preview Modal */}
      <SalaryGradeDetailsModal
        show={detailsModal.open}
        onHide={() => {
          detailsModal.hide();
          setSelectedRecord(null);
        }}
        record={selectedRecord}
      />
    </CrudListPage>
  );
}