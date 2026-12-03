'use client';

import React from 'react';
import { useCrudList, CrudListPage } from '@/core';

import { COMPANY_LOCATION_CONFIG } from './config/module.config';
import { companyLocationApi } from './utils/companyLocationApi';
import { useCompanyLocationTableConfig } from './hooks/useCompanyLocationTableConfig';
import CreateCompanyLocationModal from './modals/CreateCompanyLocationModal';

/**
 * Company Locations Management List Page
 */
export default function CompanyLocationManagementPage() {
  const crud = useCrudList(COMPANY_LOCATION_CONFIG, companyLocationApi);
  const { columns } = useCompanyLocationTableConfig();

  return (
    <CrudListPage
      config={COMPANY_LOCATION_CONFIG}
      crud={crud}
      columns={columns}
      tableTitle="Company Locations"
      titleIcon="solar:map-point-bold-duotone"
      emptyText="No company locations found for this company."
      CreateModal={CreateCompanyLocationModal}
      createModalProps={{ defaultCompany: crud.company }}
    />
  );
}
