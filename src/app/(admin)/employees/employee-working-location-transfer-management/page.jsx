'use client';

import React from 'react';
import { useCrudList, CrudListPage } from '@/core';

import { WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG } from './config/module.config';
import { workingLocationTransferManagementApi } from './utils/workingLocationTransferManagementApi';
import { useWorkingLocationTransferManagementTableConfig } from './hooks/useWorkingLocationTransferManagementTableConfig';
import CreateWorkingLocationTransferManagementModal from './modals/CreateWorkingLocationTransferManagementModal';

/**
 * Employee Working Location Transfer Management List Page
 */
export default function WorkingLocationTransferManagementPage() {
  const crud = useCrudList(
    WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG,
    workingLocationTransferManagementApi
  );
  const { columns } = useWorkingLocationTransferManagementTableConfig();

  return (
    <CrudListPage
      config={WORKING_LOCATION_TRANSFER_MANAGEMENT_CONFIG}
      crud={crud}
      columns={columns}
      tableTitle="Working Location Transfer Records"
      titleIcon="solar:routing-2-broken"
      emptyText="No location transfer records found."
      CreateModal={CreateWorkingLocationTransferManagementModal}
      createModalProps={{ defaultCompany: crud.company, companies: crud.companies }}
    />
  );
}
