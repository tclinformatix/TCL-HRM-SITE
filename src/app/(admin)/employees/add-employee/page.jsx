'use client';

import React, { useMemo } from 'react';
import { CrudWorkbenchPage } from '@/core';

import { ADD_EMPLOYEE_CONFIG } from './config/module.config';
import { employeeApi } from '../employee-list/utils/employeeApi';
import AddEmployee from './components/AddEmployee';

const ADD_EMPLOYEE_FEATURES = {
  [ADD_EMPLOYEE_CONFIG.featureName]: ['view', 'create'],
};

const ADD_EMPLOYEE_COMPANY_SCOPE = {
  utilsApi: employeeApi.getUtils,
  autoSelectSingle: true,
  syncUrl: false,
  showSelector: false,
};

function AddEmployeeWorkbench({ companies, companyId, can }) {
  const uiPermissions = useMemo(() => {
    const canView = Boolean(can?.view);
    const canCreate = Boolean(can?.create);
    return {
      canView,
      canCreate,
      isReadOnly: !canCreate,
    };
  }, [can]);

  return (
    <AddEmployee
      companies={companies}
      company={companyId}
      uiPermissions={uiPermissions}
    />
  );
}

/**
 * Add Employee Onboarding Page
 *
 * Arch H workbench wrapper supplying permission guards and auto-selected company scope.
 */
export default function AddEmployeePage() {
  return (
    <CrudWorkbenchPage
      config={ADD_EMPLOYEE_CONFIG}
      features={ADD_EMPLOYEE_FEATURES}
      companyScope={ADD_EMPLOYEE_COMPANY_SCOPE}
      filterContainer={false}
      className="position-relative"
    >
      {({ companies, companyId, can }) => (
        <AddEmployeeWorkbench companies={companies} companyId={companyId} can={can} />
      )}
    </CrudWorkbenchPage>
  );
}
