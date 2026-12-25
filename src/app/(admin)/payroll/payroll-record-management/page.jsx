'use client';

import React from 'react';
import { CrudWorkspaceHub } from '@/core';
import { PAYROLL_RECORD_MANAGEMENT_CONFIG } from './config/module.config';
import { COMPANY_SCOPED_PARAMS, PAYROLL_RECORD_TABS } from './config/tabs.config';
import { payrollRecordApi } from './utils/payrollRecordApi';

const COMPANY_SCOPE = {
  utilsApi: payrollRecordApi.getUtils,
  autoSelectFirst: true,
  clearParamsOnChange: COMPANY_SCOPED_PARAMS,
};

/**
 * Payroll Records (Arch E workspace hub): calculated payroll by pay period, by run, or for
 * one employee. Read-only; corrections are made in Payroll Run Management.
 */
export default function PayrollRecordManagementPage() {
  return (
    <CrudWorkspaceHub
      config={PAYROLL_RECORD_MANAGEMENT_CONFIG}
      tabs={PAYROLL_RECORD_TABS}
      tabKey="tab"
      defaultTab="period"
      preserveParams={['company', 'company_id']}
      companyScope={COMPANY_SCOPE}
      cardWrapper={false}
      bodyClassName="pt-3"
    />
  );
}
