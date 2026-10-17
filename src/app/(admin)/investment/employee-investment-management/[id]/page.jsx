'use client';

import { CrudDetailsPage } from '@/core';
import { EMPLOYEE_INVESTMENT_CONFIG } from '../config/module.config';
import { EMPLOYEE_INVESTMENT_DETAIL_CONFIG } from '../config/detail.config';
import { employeeInvestmentManagementApi } from '../utils/employeeInvestmentManagementApi';
import EditEmployeeInvestmentManagementModal from '../modals/EditEmployeeInvestmentManagementModal';

/**
 * Employee Investment Management Details Page
 *
 * Implemented with universal CrudDetailsPage:
 * - DetailsStateGuard with declarative RBAC permissions and loading/error states
 * - DetailsHeader with decoupled, auto-partitioned primary and dropdown actions
 * - Declarative DetailsGrid rendering config-driven sections schema
 * - Built-in signatory approval tracking auto-rendered via DetailsHeader
 * - Fully managed EditModal lifecycle (open state, submission spinner, toast, refetch)
 * - ModuleActionModals for Record history and Model history
 */
export default function EmployeeInvestmentManagementDetailsPage() {
  return (
    <CrudDetailsPage
      config={EMPLOYEE_INVESTMENT_CONFIG}
      detailConfig={EMPLOYEE_INVESTMENT_DETAIL_CONFIG}
      api={employeeInvestmentManagementApi}
      EditModal={EditEmployeeInvestmentManagementModal}
    />
  );
}
