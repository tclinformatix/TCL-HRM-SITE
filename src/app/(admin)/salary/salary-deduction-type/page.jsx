'use client';

import React, { useState } from 'react';
import { useCrudList, CrudListPage, useModal } from '@/core';

import { SALARY_DEDUCTION_CONFIG } from './config/module.config';
import { salaryDeductionApi } from './utils/salaryDeductionApi';
import { useSalaryDeductionTableConfig } from './hooks/useSalaryDeductionTableConfig';
import CreateSalaryDeductionModal from './modals/CreateSalaryDeductionModal';
import EditSalaryDeductionModal from './modals/EditSalaryDeductionModal';
import SalaryDeductionDetailsModal from './modals/SalaryDeductionDetailsModal';

/**
 * Salary Deduction Types List Page (Archetype B: Master Data / Config)
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel driven by filterKeys in module.config
 * - Modal-only quick-view via isNavigation={false}
 * - Autonomous CreateModal, EditModal, and DetailsModal
 */
export default function SalaryDeductionTypesPage() {
  const crud = useCrudList(SALARY_DEDUCTION_CONFIG, salaryDeductionApi);

  const detailsModal = useModal();
  const [selectedRecord, setSelectedRecord] = useState(null);

  const handleOpenDetails = (row) => {
    setSelectedRecord(row);
    detailsModal.show();
  };

  const { columns } = useSalaryDeductionTableConfig();

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      isNavigation={false}
      onView={handleOpenDetails}
      onRowClick={handleOpenDetails}
      CreateModal={CreateSalaryDeductionModal}
      EditModal={EditSalaryDeductionModal}
    >
      {/* Declarative Quick-View Details Modal */}
      <SalaryDeductionDetailsModal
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