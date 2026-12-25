'use client';

import { CrudDetailsPage } from '@/core';
import { MY_INVESTMENT_CONFIG } from '../config/module.config';
import { MY_INVESTMENT_DETAIL_CONFIG } from '../config/detail.config';
import { employeeInvestmentRequestApi } from '../utils/employeeInvestmentRequestApi';
import EditEmployeeInvestmentRequestModal from '../modals/EditEmployeeInvestmentRequestModal';

/**
 * My Investment Requests Details Page
 *
 * Implemented with universal CrudDetailsPage:
 * - DetailsStateGuard with declarative RBAC permissions and loading/error states
 * - DetailsHeader with decoupled, auto-partitioned primary and dropdown actions
 * - Declarative DetailsGrid rendering config-driven sections schema
 * - Built-in workflow action handlers (edit, submit, cancel)
 * - Fully managed EditModal lifecycle (open state, submission spinner, toast, refetch)
 * - ModuleActionModals for Record history
 */
export default function MyInvestmentRequestDetailsPage() {
  return (
    <CrudDetailsPage
      config={MY_INVESTMENT_CONFIG}
      detailConfig={MY_INVESTMENT_DETAIL_CONFIG}
      api={employeeInvestmentRequestApi}
      EditModal={EditEmployeeInvestmentRequestModal}
    />
  );
}
