'use client';

import React from 'react';
import { CrudListPage, applyServerErrors, showToast, useCrudList } from '@/core';

import { EMPLOYEE_SALARY_STRUCTURES_CONFIG } from './config/module.config';
import { employeeSalaryStructureApi } from './utils/employeeSalaryStructureApi';
import { useEmployeeSalaryStructureTableConfig } from './hooks/useEmployeeSalaryStructureTableConfig';
import { SENT_FOR_APPROVAL } from '@/app/(admin)/employee-onboarding/onboarding-requests/utils/onboardingRequestApi';
import CreateEmployeeSalaryStructureModal from './modals/CreateEmployeeSalaryStructureModal';

/**
 * Employee Salary Structures Management List Page
 */
export default function EmployeeSalaryStructuresPage() {
  const crud = useCrudList(EMPLOYEE_SALARY_STRUCTURES_CONFIG, employeeSalaryStructureApi);
  const { columns } = useEmployeeSalaryStructureTableConfig();

  // The assignment only exists once approved, so there is no details page to open yet.
  const handleCreate = async (payload, { createModal, setSubmitting, form }) => {
    setSubmitting(true);
    try {
      const response = await employeeSalaryStructureApi.create(payload);
      showToast(response?.message || SENT_FOR_APPROVAL, 'success');
      createModal.hide();
    } catch (error) {
      if (!(form?.setError && applyServerErrors(error, form.setError))) {
        showToast(error?.message || 'Failed to submit the assignment.', 'danger');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudListPage
      config={EMPLOYEE_SALARY_STRUCTURES_CONFIG}
      crud={crud}
      columns={columns}
      tableTitle="Salary Structure Assignments"
      titleIcon="solar:wallet-money-broken"
      emptyText="No employee salary structure assignments found."
      onCreateSubmit={handleCreate}
      CreateModal={CreateEmployeeSalaryStructureModal}
      createModalProps={{ defaultCompany: crud.company, companies: crud.companies }}
    />
  );
}
