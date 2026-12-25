'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  useCrudList,
  CrudListPage,
  useModal,
  AppButton,
  showToast,
  guideAnchor,
} from '@/core';
import BulkAssignEmployeesModal from '@/components/modals/BulkAssignEmployeesModal';

import { COMPANY_DESIGNATION_CONFIG } from './config/module.config';
import { companyDesignationApi, designationBulkApi } from './utils/companyDesignationApi';
import { useCompanyDesignationTableConfig } from './hooks/useCompanyDesignationTableConfig';
import CreateCompanyDesignationModal from './modals/CreateCompanyDesignationModal';
import BulkCreateDesignationModal from './modals/BulkCreateDesignationModal';
import AssignEmployeeModal from './modals/AssignEmployeeModal';

/**
 * Company Designation Management List Page
 */
export default function CompanyDesignationManagementPage() {
  const router = useRouter();
  const crud = useCrudList(COMPANY_DESIGNATION_CONFIG, companyDesignationApi);
  const { columns } = useCompanyDesignationTableConfig();

  const bulkCreateModal = useModal();
  const assignModal = useModal();
  const bulkAssignModal = useModal();
  const [submitting, setSubmitting] = useState(false);

  const navigateOrRefresh = (targetId) => {
    if (targetId) {
      const companyQuery = crud.company ? `?company_id=${crud.company}` : '';
      router.push(`${COMPANY_DESIGNATION_CONFIG.basePath}/${targetId}${companyQuery}`);
    } else {
      crud.refetch();
    }
  };

  const handleBulkCreateDesignations = async (payload) => {
    setSubmitting(true);
    try {
      const res = await companyDesignationApi.bulkCreate(payload);
      const count = Array.isArray(res) ? res.length : res?.created?.length || 'Multiple';
      showToast(`${count} designation(s) created successfully.`, 'success');
      bulkCreateModal.hide();
      crud.refetch();
    } catch (err) {
      showToast(err.message || 'Failed to bulk create designations.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAssignEmployee = async (payload) => {
    setSubmitting(true);
    try {
      const res = await companyDesignationApi.assignEmployee(payload);
      showToast(res?.message || 'Employee assigned to designation successfully.', 'success');
      assignModal.hide();
      navigateOrRefresh(payload?.designation_id || res?.data?.designation || res?.designation_id);
    } catch (err) {
      showToast(err.message || 'Failed to assign employee.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkAssignEmployees = async (payload) => {
    setSubmitting(true);
    try {
      const res = await companyDesignationApi.bulkAssignEmployees(payload);
      showToast(res?.message || 'Employees assigned to designation successfully.', 'success');
      bulkAssignModal.hide();
      navigateOrRefresh(payload?.designation_id || res?.data?.designation || res?.designation_id);
    } catch (err) {
      showToast(err.message || 'Failed to bulk assign employees.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudListPage
      config={COMPANY_DESIGNATION_CONFIG}
      crud={crud}
      columns={columns}
      tableTitle="Company Designations"
      titleIcon="solar:user-id-bold-duotone"
      emptyText="No company designations found."
      CreateModal={CreateCompanyDesignationModal}
      createModalProps={{ defaultCompany: crud.company }}
      bulkUpload={{
        api: designationBulkApi,
        title: 'Bulk Upload Designations',
        historyTitle: 'Designation Bulk Upload History',
      }}
      extraActions={
        <>
          {crud.can.create && (
            <AppButton
              variant="outline-primary"
              size="sm"
              icon="solar:layers-plus-broken"
              onClick={bulkCreateModal.show}
              {...guideAnchor('designation.bulk-create-button')}
            >
              Bulk Create Designations
            </AppButton>
          )}
          {crud.can.assign && (
            <>
              <AppButton
                variant="outline-secondary"
                size="sm"
                icon="solar:user-plus-broken"
                onClick={assignModal.show}
              >
                Assign Employee
              </AppButton>
              <AppButton
                variant="outline-info"
                size="sm"
                icon="solar:users-group-two-rounded-broken"
                onClick={bulkAssignModal.show}
                {...guideAnchor('designation.bulk-assign-button')}
              >
                Bulk Assign Employees
              </AppButton>
            </>
          )}
        </>
      }
    >
      <BulkCreateDesignationModal
        guideId="designation.bulk-create"
        show={bulkCreateModal.open}
        onHide={bulkCreateModal.hide}
        onSubmit={handleBulkCreateDesignations}
        companies={crud.companies}
        preselectedCompany={crud.company}
        submitting={submitting}
      />

      <AssignEmployeeModal
        guideId="designation.assign"
        show={assignModal.open}
        onHide={assignModal.hide}
        onSubmit={handleAssignEmployee}
        designations={crud.records}
        companies={crud.companies}
        preselectedCompany={crud.company}
        submitting={submitting}
      />

      <BulkAssignEmployeesModal
        guideId="designation.bulk-assign"
        show={bulkAssignModal.open}
        onHide={bulkAssignModal.hide}
        onSubmit={handleBulkAssignEmployees}
        targetType="designation"
        targetOptions={crud.records}
        fetchUtils={companyDesignationApi.getUtils}
        companies={crud.companies}
        preselectedCompany={crud.company}
        submitting={submitting}
      />
    </CrudListPage>
  );
}
