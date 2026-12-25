'use client';

import React from 'react';
import { CrudDetailsPage } from '@/core';

import { EMPLOYEE_DEDUCTIONS_CONFIG } from '../config/module.config';
import { EMPLOYEE_DEDUCTION_DETAIL_CONFIG } from '../config/detail.config';
import { employeeDeductionApi } from '../utils/employeeDeductionApi';
import EditEmployeeDeductionModal from '../modals/EditEmployeeDeductionModal';

/**
 * Employee Deduction Details Page
 */
export default function EmployeeDeductionDetailsPage() {
  return (
    <CrudDetailsPage
      config={EMPLOYEE_DEDUCTIONS_CONFIG}
      detailConfig={EMPLOYEE_DEDUCTION_DETAIL_CONFIG}
      api={employeeDeductionApi}
      EditModal={EditEmployeeDeductionModal}
    />
  );
}
