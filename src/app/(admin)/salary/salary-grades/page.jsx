'use client';

import React, { useState } from 'react';
import { useCrudList, CrudListPage, useModal } from '@/core';

import { SALARY_GRADE_CONFIG } from './config/module.config';
import { salaryGradeApi } from './utils/salaryGradeApi';
import { useSalaryGradeTableConfig } from './hooks/useSalaryGradeTableConfig';
import CreateSalaryGradeModal from './modals/CreateSalaryGradeModal';
import EditSalaryGradeModal from './modals/EditSalaryGradeModal';
import CloneSalaryGradeModal from './modals/CloneSalaryGradeModal';
import SalaryGradeDetailsModal from './modals/SalaryGradeDetailsModal';
import { SalaryGradeFilterField } from './components/SalaryGradeExtraFilters';

/**
 * Salary Grades List Page
 *
 * Implemented with universal CrudListPage (Archetype B: In-Modal Master Data):
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel with company and active status filters
 * - Numeric range extra filters (Min / Max Salary) via debounced SalaryGradeExtraFilters
 * - SmartTableSection with in-modal details preview and clone actions
 * - Integrated CreateModal, EditModal, CloneModal, and DetailsModal
 */
export default function SalaryGradesPage() {
  const crud = useCrudList(SALARY_GRADE_CONFIG, salaryGradeApi, {
    extraFilterKeys: ['min_salary', 'max_salary'],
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

  const { columns } = useSalaryGradeTableConfig();

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      isNavigation={false}
      onView={handleOpenDetails}
      onClone={handleOpenClone}
      onRowClick={handleOpenDetails}
      extraFilters={
        <>
          <SalaryGradeFilterField
            key="min_salary"
            label="Min Salary"
            placeholder="Min Salary (≥ ৳)"
            filterKey="min_salary"
            value={crud.filterValues.min_salary}
            onFilterChange={crud.handleFilterChange}
            anchor="salary-grade.filters.min_salary"
          />
          <SalaryGradeFilterField
            key="max_salary"
            label="Max Salary"
            placeholder="Max Salary (≤ ৳)"
            filterKey="max_salary"
            value={crud.filterValues.max_salary}
            onFilterChange={crud.handleFilterChange}
            anchor="salary-grade.filters.max_salary"
          />
        </>
      }
      CreateModal={CreateSalaryGradeModal}
      EditModal={EditSalaryGradeModal}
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