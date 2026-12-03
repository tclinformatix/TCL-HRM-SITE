'use client';

import React from 'react';
import { CrudDetailsPage } from '@/core';

import { EMPLOYEE_SALARY_STRUCTURES_CONFIG } from '../config/module.config';
import { EMPLOYEE_SALARY_STRUCTURE_DETAIL_CONFIG } from '../config/detail.config';
import { employeeSalaryStructureApi } from '../utils/employeeSalaryStructureApi';
import EditEmployeeSalaryStructureModal from '../modals/EditEmployeeSalaryStructureModal';

/**
 * Employee Salary Structure Assignment Details Page
 */
export default function EmployeeSalaryStructureDetailsPage() {
  return (
    <CrudDetailsPage
      config={EMPLOYEE_SALARY_STRUCTURES_CONFIG}
      detailConfig={EMPLOYEE_SALARY_STRUCTURE_DETAIL_CONFIG}
      api={employeeSalaryStructureApi}
      EditModal={EditEmployeeSalaryStructureModal}
    />
  );
}
