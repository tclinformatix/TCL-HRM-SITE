'use client';

import React, { useState } from 'react';
import { CrudListPage, useCrudList, useModal } from '@/core';

import { PAYROLL_GROUP_CONFIG } from './config/module.config';
import { payrollGroupApi } from './utils/payrollGroupApi';
import { usePayrollGroupTableConfig } from './hooks/usePayrollGroupTableConfig';
import PayrollGroupFormModal from './modals/PayrollGroupFormModal';

/**
 * Payroll Groups Management Page
 */
export default function PayrollGroupsPage() {
  const crud = useCrudList(PAYROLL_GROUP_CONFIG, payrollGroupApi);
  const { columns } = usePayrollGroupTableConfig();

  const formModal = useModal();
  const [editingRecord, setEditingRecord] = useState(null);

  const openCreate = () => {
    setEditingRecord(null);
    formModal.show();
  };

  const openEdit = (row) => {
    setEditingRecord(row);
    formModal.show();
  };

  const closeModal = () => {
    formModal.hide();
    setEditingRecord(null);
  };

  return (
    <CrudListPage
      config={PAYROLL_GROUP_CONFIG}
      crud={crud}
      columns={columns}
      tableTitle="Payroll Groups"
      titleIcon="solar:users-group-rounded-broken"
      emptyText={PAYROLL_GROUP_CONFIG.emptyText}
      isNavigation={false}
      onCreateClick={openCreate}
      onEdit={openEdit}
      onRowClick={crud.can?.update ? openEdit : undefined}
      tableProps={{
        rowClassName: crud.can?.update ? 'entity-list-row cursor-pointer' : 'entity-list-row',
      }}
    >
      <PayrollGroupFormModal
        show={formModal.open}
        onHide={closeModal}
        onSaved={() => {
          closeModal();
          crud.refetch();
        }}
        record={editingRecord}
        companies={crud.companies}
        preselectedCompany={crud.company}
      />
    </CrudListPage>
  );
}
