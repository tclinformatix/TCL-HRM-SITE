'use client';

import React, { useMemo } from 'react';
import PageTitle from '@/components/ui/PageTitle';
import {
  ModuleGuard,
  useCompanySolver,
  useFeaturePermissions,
} from '@/core';

import { ADD_EMPLOYEE_CONFIG } from './config/module.config';
import { employeeApi } from '../employee-list/utils/employeeApi';
import AddEmployee from './components/AddEmployee';

/**
 * Add Employee Onboarding Page
 *
 * Uses `@/core` `ModuleGuard`, `useFeaturePermissions`, and `useCompanySolver`
 * to wrap the 11-step employee creation wizard.
 */
export default function AddEmployeePage() {
  const { loading: permissionsLoading, can } = useFeaturePermissions(
    ADD_EMPLOYEE_CONFIG,
    ['view', 'create']
  );

  const {
    companies,
    companyId: company,
    loading: companyLoading,
  } = useCompanySolver({
    utilsApi: employeeApi.getUtils,
    autoSelectSingle: true,
    syncUrl: false,
  });

  const uiPermissions = useMemo(() => {
    const canView = Boolean(can.view);
    const canCreate = Boolean(can.create);
    return {
      canView,
      canCreate,
      isReadOnly: !canCreate,
    };
  }, [can]);

  return (
    <ModuleGuard
      config={ADD_EMPLOYEE_CONFIG}
      can={can}
      loading={permissionsLoading || companyLoading}
    >
      <div className="position-relative">
        <PageTitle title={ADD_EMPLOYEE_CONFIG.title} subName="Employee Management" />
        <AddEmployee
          companies={companies}
          company={company}
          uiPermissions={uiPermissions}
        />
      </div>
    </ModuleGuard>
  );
}
