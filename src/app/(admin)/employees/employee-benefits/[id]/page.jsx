'use client';

import React from 'react';
import { CrudDetailsPage } from '@/core';

import { EMPLOYEE_BENEFITS_CONFIG } from '../config/module.config';
import { EMPLOYEE_BENEFIT_DETAIL_CONFIG } from '../config/detail.config';
import { employeeBenefitApi } from '../utils/employeeBenefitApi';
import EditEmployeeBenefitModal from '../modals/EditEmployeeBenefitModal';

/**
 * Employee Benefit Details Page
 */
export default function EmployeeBenefitDetailsPage() {
  return (
    <CrudDetailsPage
      config={EMPLOYEE_BENEFITS_CONFIG}
      detailConfig={EMPLOYEE_BENEFIT_DETAIL_CONFIG}
      api={employeeBenefitApi}
      EditModal={EditEmployeeBenefitModal}
    />
  );
}
