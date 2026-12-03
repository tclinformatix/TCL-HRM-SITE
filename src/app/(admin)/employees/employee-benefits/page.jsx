'use client';

import React, { useMemo, useState } from 'react';
import { useCrudList, CrudListPage, useModal, AppButton, showToast, guideAnchor } from '@/core';

import { EMPLOYEE_BENEFITS_CONFIG } from './config/module.config';
import { employeeBenefitApi, employeeBenefitBulkApi } from './utils/employeeBenefitApi';
import { useEmployeeBenefitTableConfig } from './hooks/useEmployeeBenefitTableConfig';
import CreateEmployeeBenefitModal from './modals/CreateEmployeeBenefitModal';
import BulkCreateEmployeeBenefitModal from './modals/BulkCreateEmployeeBenefitModal';

/**
 * Employee Benefits Management List Page
 */
export default function EmployeeBenefitsPage() {
  const crud = useCrudList(EMPLOYEE_BENEFITS_CONFIG, employeeBenefitApi);
  const { columns } = useEmployeeBenefitTableConfig();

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
      const res = await employeeBenefitApi.bulkCreate(payload);
      const count = res?.created_count || payload?.allowances?.length || 0;
      showToast(
        `Successfully created ${count} employee benefit${count === 1 ? '' : 's'}.`,
        'success'
      );
      bulkCreateModal.hide();
      crud.refetch();
    } catch (err) {
      showToast(err.message || 'Failed to bulk create employee benefits.', 'danger');
    } finally {
      setBulkSubmitting(false);
    }
  };

  return (
    <CrudListPage
      config={EMPLOYEE_BENEFITS_CONFIG}
      crud={wrappedCrud}
      columns={columns}
      tableTitle="Employee Benefits"
      titleIcon="solar:gift-broken"
      emptyText="No employee benefits found."
      CreateModal={CreateEmployeeBenefitModal}
      createModalProps={{ defaultCompany: crud.company, companies: crud.companies }}
      bulkUpload={{
        api: employeeBenefitBulkApi,
        title: 'Bulk Upload Employee Benefits',
        historyTitle: 'Employee Benefit Bulk Upload History',
      }}
      extraActions={
        crud.can?.create ? (
          <AppButton
            variant="soft-primary"
            size="sm"
            icon="solar:users-group-two-rounded-broken"
            onClick={bulkCreateModal.show}
            disabled={!crud.company}
            {...guideAnchor('employee-allowances.bulk-assign-button')}
          >
            Bulk Assign
          </AppButton>
        ) : null
      }
    >
      <BulkCreateEmployeeBenefitModal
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
