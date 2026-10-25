'use client';

import { useCrudList, CrudListPage } from '@/core';
import { MY_INVESTMENT_CONFIG } from './config/module.config';
import { employeeInvestmentRequestApi } from './utils/employeeInvestmentRequestApi';
import { useEmployeeInvestmentRequestTableConfig } from './hooks/useEmployeeInvestmentRequestTableConfig';
import CreateEmployeeInvestmentRequestModal from './modals/CreateEmployeeInvestmentRequestModal';
import EditEmployeeInvestmentRequestModal from './modals/EditEmployeeInvestmentRequestModal';

/**
 * My Investment Requests List Page
 *
 * Implemented with universal CrudListPage:
 * - Declarative RBAC permission guard & TanStack Query lifecycle
 * - Decoupled action toolbar with Create
 * - Dedicated collapsible CrudFilterPanel (self-service module without mandatory company filter enforcement)
 * - SmartTableSection with listActions from module.config.js
 * - Integrated CreateModal and EditModal
 */
export default function MyInvestmentRequestsPage() {
  const crud = useCrudList(MY_INVESTMENT_CONFIG, employeeInvestmentRequestApi, {
    requireCompany: false,
  });

  const { columns } = useEmployeeInvestmentRequestTableConfig({
    basePath: MY_INVESTMENT_CONFIG.basePath,
  });

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      CreateModal={CreateEmployeeInvestmentRequestModal}
      EditModal={EditEmployeeInvestmentRequestModal}
    />
  );
}
