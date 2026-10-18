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
 * Salary Deduction Types List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel with category, calculation_type, is_mandatory, is_active
 * - SmartTableSection with in-modal details preview
 * - Integrated CreateModal, EditModal, and DetailsModal
 */
export default function SalaryDeductionTypesPage() {
  const crud = useCrudList(SALARY_DEDUCTION_CONFIG, salaryDeductionApi, {
    recordLabel: (row) => row?.deduction_name || 'Salary Deduction Type',
  });

  const detailsModal = useModal();
  const [selectedRecord, setSelectedRecord] = useState(null);

  const handleOpenDetails = (row) => {
    setSelectedRecord(row);
    detailsModal.show();
  };

  const { columns, actions } = useSalaryDeductionTableConfig();

  return (
    <CrudListPage
      config={SALARY_DEDUCTION_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      isNavigation={false}
      onView={handleOpenDetails}
      onRowClick={handleOpenDetails}
      titleIcon="solar:card-recive-broken"
      emptyText="No salary deduction types found."
      CreateModal={(modalProps) => (
        <CreateSalaryDeductionModal
          {...modalProps}
          companies={crud.companies}
          preselectedCompany={crud.company}
          onSuccess={crud.refetch}
        />
      )}
      EditModal={(modalProps) => (
        <EditSalaryDeductionModal
          {...modalProps}
          onSuccess={crud.refetch}
        />
      )}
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