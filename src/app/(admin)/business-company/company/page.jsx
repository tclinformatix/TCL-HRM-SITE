'use client';

import React from 'react';
import { useCrudList, CrudListPage } from '@/core';

import { COMPANY_CONFIG } from './config/module.config';
import { companyApi } from './utils/companyApi';
import { useCompanyTableConfig } from './hooks/useCompanyTableConfig';
import CreateCompanyModal from './modals/CreateCompanyModal';

/**
 * Company Management List Page
 */
export default function CompanyManagementPage() {
  const crud = useCrudList(COMPANY_CONFIG, companyApi);
  const { columns } = useCompanyTableConfig();

  return (
    <CrudListPage
      config={COMPANY_CONFIG}
      crud={crud}
      columns={columns}
      tableTitle="Registered Companies"
      titleIcon="solar:buildings-bold-duotone"
      emptyText="No registered companies found."
      CreateModal={CreateCompanyModal}
    />
  );
}
