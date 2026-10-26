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
import SalaryGradeExtraFilters from './components/SalaryGradeExtraFilters';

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

  const { columns, actions } = useSalaryGradeTableConfig();

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      actions={actions}
      isNavigation={false}
      onView={handleOpenDetails}
      onClone={handleOpenClone}
      onRowClick={handleOpenDetails}
      extraFilters={
        <SalaryGradeExtraFilters
          filterValues={crud.filterValues}
          onFilterChange={crud.handleFilterChange}
        />
      }
      CreateModal={(modalProps) => (
        <CreateSalaryGradeModal
          {...modalProps}
          companyId={crud.company}
          onSuccess={crud.refetch}
        />
      )}
      EditModal={(modalProps) => (
        <EditSalaryGradeModal
          {...modalProps}
          onSuccess={crud.refetch}
        />
      )}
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