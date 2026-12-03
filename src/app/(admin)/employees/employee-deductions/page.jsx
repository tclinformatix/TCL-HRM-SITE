'use client';

import React, { useMemo, useState } from 'react';
import { useCrudList, CrudListPage, useModal, AppButton, showToast, guideAnchor } from '@/core';

import { EMPLOYEE_DEDUCTIONS_CONFIG } from './config/module.config';
import { employeeDeductionApi, employeeDeductionBulkApi } from './utils/employeeDeductionApi';
import { useEmployeeDeductionTableConfig } from './hooks/useEmployeeDeductionTableConfig';
import CreateEmployeeDeductionModal from './modals/CreateEmployeeDeductionModal';
import BulkCreateEmployeeDeductionModal from './modals/BulkCreateEmployeeDeductionModal';

/**
 * Employee Deductions Management List Page
 */
export default function EmployeeDeductionsPage() {
  const crud = useCrudList(EMPLOYEE_DEDUCTIONS_CONFIG, employeeDeductionApi);
  const { columns } = useEmployeeDeductionTableConfig();

  const bulkCreateModal = useModal();
  const [bulkSubmitting, setBulkSubmitting] = useState(false);

  // Preserve legacy umbrella `bulk_upload` token alongside per-format tokens
  const wrappedCrud = useMemo(() => {
    const can = crud.can || {};
    const bulkCan = {
      ...can,
      bulkUploadExcel: Boolean(can.bulkUploadExcel || can.bulk_upload),
      bulkUploadCsv: Boolean(can.bulkUploadCsv || can.bulk_upload),
      bulkUploadJson: Boolean(can.bulkUploadJson || can.bulk_upload),
    };
    return { ...crud, can: bulkCan };
  }, [crud]);

  const handleBulkCreate = async (payload) => {
    setBulkSubmitting(true);
    try {
      const res = await employeeDeductionApi.bulkCreate(payload);
      const count = res?.created_count || payload?.deductions?.length || 0;
      showToast(
        `Successfully created ${count} employee deduction${count === 1 ? '' : 's'}.`,
        'success'
      );
      bulkCreateModal.hide();
      crud.refetch();
    } catch (err) {
      showToast(err.message || 'Failed to bulk create employee deductions.', 'danger');
    } finally {
      setBulkSubmitting(false);
    }
  };

  return (
    <CrudListPage
      config={EMPLOYEE_DEDUCTIONS_CONFIG}
      crud={wrappedCrud}
      columns={columns}
      tableTitle="Employee Deductions"
      titleIcon="solar:hand-money-broken"
      emptyText="No employee deductions found."
      CreateModal={CreateEmployeeDeductionModal}
      createModalProps={{ defaultCompany: crud.company, companies: crud.companies }}
      bulkUpload={{
        api: employeeDeductionBulkApi,
        title: 'Bulk Upload Employee Deductions',
        historyTitle: 'Employee Deduction Bulk Upload History',
      }}
      extraActions={
        crud.can?.create ? (
          <AppButton
            variant="soft-primary"
            size="sm"
            icon="solar:users-group-two-rounded-broken"
            onClick={bulkCreateModal.show}
            disabled={!crud.company}
            {...guideAnchor('employee-deductions.bulk-assign-button')}
          >
            Bulk Assign
          </AppButton>
        ) : null
      }
    >
      <BulkCreateEmployeeDeductionModal
        show={bulkCreateModal.open}
        onHide={bulkCreateModal.hide}
        onSubmit={handleBulkCreate}
        companies={crud.companies}
        preselectedCompany={crud.company}
        submitting={bulkSubmitting}
      />
    </CrudListPage>
  );
}
