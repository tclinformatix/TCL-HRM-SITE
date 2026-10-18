'use client';

import React, { useState } from 'react';
import { useCrudList, CrudListPage, useModal } from '@/core';

import { SALARY_ALLOWANCE_CONFIG } from './config/module.config';
import { salaryAllowanceApi } from './utils/salaryAllowanceApi';
import { useSalaryAllowanceTableConfig } from './hooks/useSalaryAllowanceTableConfig';
import CreateSalaryAllowanceModal from './modals/CreateSalaryAllowanceModal';
import EditSalaryAllowanceModal from './modals/EditSalaryAllowanceModal';
import SalaryAllowanceDetailsModal from './modals/SalaryAllowanceDetailsModal';

/**
 * Salary Allowance Types List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel with calculation type, taxable, mandatory, and status filters
 * - SmartTableSection with in-modal details preview
 * - Integrated CreateModal, EditModal, and DetailsModal
 */
export default function SalaryAllowancesPage() {
  const crud = useCrudList(SALARY_ALLOWANCE_CONFIG, salaryAllowanceApi, {
    recordLabel: (row) => row?.allowance_name || 'Salary Allowance Type',
  });

  const detailsModal = useModal();
  const [selectedRecord, setSelectedRecord] = useState(null);

  const handleOpenDetails = (row) => {
    setSelectedRecord(row);
    detailsModal.show();
  };

  const { columns, actions } = useSalaryAllowanceTableConfig();

  return (
    <CrudListPage
      config={SALARY_ALLOWANCE_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      isNavigation={false}
      onView={handleOpenDetails}
      onRowClick={handleOpenDetails}
      titleIcon="solar:wallet-money-broken"
      emptyText="No salary allowance types found."
      CreateModal={(modalProps) => (
        <CreateSalaryAllowanceModal
          {...modalProps}
          companies={crud.companies}
          preselectedCompany={crud.company}
          onSuccess={crud.refetch}
        />
      )}
      EditModal={(modalProps) => (
        <EditSalaryAllowanceModal
          {...modalProps}
          onSuccess={crud.refetch}
        />
      )}
    >
      {/* Declarative Quick-View Details Modal */}
      <SalaryAllowanceDetailsModal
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