'use client';

import React from 'react';
import { useCrudList, CrudListPage } from '@/core';
import { EMPLOYEE_REGULARIZATION_CONFIG } from './config/module.config';
import { employeeRegularizationApi } from './utils/employeeRegularizationApi';
import { useEmployeeRegularizationTableConfig } from './hooks/useEmployeeRegularizationTableConfig';

/**
 * Employee Regularization Listing Page (Archetype A).
 * Powered declaratively by useCrudList and CrudListPage.
 */
export default function EmployeeRegularizationPage() {
  const crud = useCrudList(EMPLOYEE_REGULARIZATION_CONFIG, employeeRegularizationApi);
  const { columns } = useEmployeeRegularizationTableConfig({
    basePath: EMPLOYEE_REGULARIZATION_CONFIG.basePath,
    companyId: crud.company,
  });

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
    />
  );
}
