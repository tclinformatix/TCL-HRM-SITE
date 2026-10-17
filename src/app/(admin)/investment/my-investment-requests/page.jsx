'use client';

import { useCrudList, CrudListPage } from '@/core';
import useCurrentEmployee from '@/hooks/useCurrentEmployee';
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
  const { companyId } = useCurrentEmployee();

  const crud = useCrudList(MY_INVESTMENT_CONFIG, employeeInvestmentRequestApi, {
    requireCompany: false,
    recordLabel: (row) => row?.investment_type_display || 'Investment Request',
  });

  const { columns } = useEmployeeInvestmentRequestTableConfig();

  return (
    <CrudListPage
      config={MY_INVESTMENT_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={(modalProps) => (
        <CreateEmployeeInvestmentRequestModal
          {...modalProps}
          companyId={companyId}
          onSuccess={crud.refetch}
        />
      )}
      EditModal={(modalProps) => (
        <EditEmployeeInvestmentRequestModal
          {...modalProps}
          companyId={companyId}
          onSuccess={crud.refetch}
        />
      )}
      emptyText="No investment requests found."
    />
  );
}
