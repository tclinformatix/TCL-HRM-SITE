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
 * Implemented with universal CrudListPage (Archetype B: In-Modal Master Data):
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create & Model History
 * - Dedicated collapsible CrudFilterPanel with calculation type, taxable, mandatory, and status filters
 * - SmartTableSection with in-modal details preview
 * - Autonomous CreateModal & EditModal integrated via component references
 */
export default function SalaryAllowancesPage() {
  const crud = useCrudList(SALARY_ALLOWANCE_CONFIG, salaryAllowanceApi);

  const detailsModal = useModal();
  const [selectedRecord, setSelectedRecord] = useState(null);

  const handleOpenDetails = (row) => {
    setSelectedRecord(row);
    detailsModal.show();
  };

  const { columns, actions } = useSalaryAllowanceTableConfig();

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      actions={actions}
      isNavigation={false}
      onView={handleOpenDetails}
      onRowClick={handleOpenDetails}
      CreateModal={CreateSalaryAllowanceModal}
      EditModal={EditSalaryAllowanceModal}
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