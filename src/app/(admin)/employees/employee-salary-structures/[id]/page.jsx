'use client';

import React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { CrudDetailsPage } from '@/core';

import PendingChangesNotice from '@/app/(admin)/employee-onboarding/_shared/PendingChangesNotice';
import { EMPLOYEE_SALARY_STRUCTURES_CONFIG } from '../config/module.config';
import { EMPLOYEE_SALARY_STRUCTURE_DETAIL_CONFIG } from '../config/detail.config';
import { employeeSalaryStructureApi } from '../utils/employeeSalaryStructureApi';
import EditEmployeeSalaryStructureModal from '../modals/EditEmployeeSalaryStructureModal';

/**
 * Employee Salary Structure Assignment Details Page
 */
export default function EmployeeSalaryStructureDetailsPage() {
  const queryClient = useQueryClient();
  return (
    <CrudDetailsPage
      config={EMPLOYEE_SALARY_STRUCTURES_CONFIG}
      detailConfig={EMPLOYEE_SALARY_STRUCTURE_DETAIL_CONFIG}
      api={employeeSalaryStructureApi}
      EditModal={EditEmployeeSalaryStructureModal}
      onUpdateSuccess={() =>
        queryClient.invalidateQueries({ queryKey: ['employee-pending-changes'] })
      }
      beforeSections={({ record }) => (
        <PendingChangesNotice employeeId={record?.employee} section="salary_structure" />
      )}
    />
  );
}
