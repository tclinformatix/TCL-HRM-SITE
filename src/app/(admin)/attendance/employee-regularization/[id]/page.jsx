'use client';

import React from 'react';
import { CrudDetailsPage } from '@/core';
import { EMPLOYEE_REGULARIZATION_CONFIG } from '../config/module.config';
import { employeeRegularizationDetailConfig } from '../config/detail.config';
import { employeeRegularizationApi } from '../utils/employeeRegularizationApi';
import EditEmployeeRegularizationModal from '../modals/EditEmployeeRegularizationModal';

/**
 * Employee Regularization Details Page (Archetype A).
 * Powered declaratively by CrudDetailsPage with HRM Signatory Workflow support.
 */
export default function EmployeeRegularizationDetailsPage() {
  return (
    <CrudDetailsPage
      config={EMPLOYEE_REGULARIZATION_CONFIG}
      detailConfig={employeeRegularizationDetailConfig}
      api={employeeRegularizationApi}
      EditModal={EditEmployeeRegularizationModal}
    />
  );
}
