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

import { COMPANY_DEPARTMENT_CONFIG } from './config/module.config';
import { companyDepartmentApi, departmentBulkApi } from './utils/companyDepartmentApi';
import { useCompanyDepartmentTableConfig } from './hooks/useCompanyDepartmentTableConfig';
import CreateCompanyDepartmentModal from './modals/CreateCompanyDepartmentModal';
import BulkCreateDepartmentModal from './modals/BulkCreateDepartmentModal';
import AssignEmployeeModal from './modals/AssignEmployeeModal';

/**
 * Company Department Management List Page
 */
export default function CompanyDepartmentManagementPage() {
  const router = useRouter();
  const crud = useCrudList(COMPANY_DEPARTMENT_CONFIG, companyDepartmentApi);
  const { columns } = useCompanyDepartmentTableConfig();

  const bulkCreateModal = useModal();
  const assignModal = useModal();
  const bulkAssignModal = useModal();
  const [submitting, setSubmitting] = useState(false);

  const handleBulkCreateDepartments = async (payload) => {
    setSubmitting(true);
    try {
      const res = await companyDepartmentApi.bulkCreate(payload);
      const count = Array.isArray(res) ? res.length : res?.created?.length || 'Multiple';
      showToast(`${count} department(s) created successfully.`, 'success');
      bulkCreateModal.hide();
      crud.refetch();
    } catch (err) {
      showToast(err.message || 'Failed to bulk create departments.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const navigateOrRefresh = (targetId) => {
    if (targetId) {
      const companyQuery = crud.company ? `?company_id=${crud.company}` : '';
      router.push(`${COMPANY_DEPARTMENT_CONFIG.basePath}/${targetId}${companyQuery}`);
    } else {
      crud.refetch();
    }
  };

  const handleAssignEmployee = async (payload) => {
    setSubmitting(true);
    try {
      const res = await companyDepartmentApi.assignEmployee(payload);
      showToast(res?.message || 'Employee assigned to department successfully.', 'success');
      assignModal.hide();
      navigateOrRefresh(payload?.department_id || res?.data?.department || res?.department_id);
    } catch (err) {
      showToast(err.message || 'Failed to assign employee.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBulkAssignEmployees = async (payload) => {
    setSubmitting(true);
    try {
      const res = await companyDepartmentApi.bulkAssignEmployees(payload);
      showToast(res?.message || 'Employees assigned to department successfully.', 'success');
      bulkAssignModal.hide();
      navigateOrRefresh(payload?.department_id || res?.data?.department || res?.department_id);
    } catch (err) {
      showToast(err.message || 'Failed to bulk assign employees.', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudListPage
      config={COMPANY_DEPARTMENT_CONFIG}
      crud={crud}
      columns={columns}
      tableTitle="Company Departments"
      titleIcon="solar:buildings-2-bold-duotone"
      emptyText="No company departments found."
      CreateModal={CreateCompanyDepartmentModal}
      createModalProps={{ defaultCompany: crud.company }}
      bulkUpload={{
        api: departmentBulkApi,
        title: 'Bulk Upload Departments',
        historyTitle: 'Department Bulk Upload History',
      }}
      extraActions={
        <>
          {crud.can.create && (
            <AppButton
              variant="outline-primary"
              size="sm"
              icon="solar:layers-plus-broken"
              onClick={bulkCreateModal.show}
              {...guideAnchor('company-department.bulk-create-button')}
            >
              Bulk Create Departments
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
                {...guideAnchor('company-department.bulk-assign-button')}
              >
                Bulk Assign Employees
              </AppButton>
            </>
          )}
        </>
      }
    >
      <BulkCreateDepartmentModal
        guideId="company-department.bulk-create"
        show={bulkCreateModal.open}
        onHide={bulkCreateModal.hide}
        onSubmit={handleBulkCreateDepartments}
        companies={crud.companies}
        preselectedCompany={crud.company}
        submitting={submitting}
      />

      <AssignEmployeeModal
        show={assignModal.open}
        onHide={assignModal.hide}
        onSubmit={handleAssignEmployee}
        departments={crud.records}
        companies={crud.companies}
        preselectedCompany={crud.company}
        submitting={submitting}
      />

      <BulkAssignEmployeesModal
        guideId="company-department.bulk-assign"
        show={bulkAssignModal.open}
        onHide={bulkAssignModal.hide}
        onSubmit={handleBulkAssignEmployees}
        targetType="department"
        targetOptions={crud.records}
        fetchUtils={companyDepartmentApi.getUtils}
        companies={crud.companies}
        preselectedCompany={crud.company}
        submitting={submitting}
      />
    </CrudListPage>
  );
}
