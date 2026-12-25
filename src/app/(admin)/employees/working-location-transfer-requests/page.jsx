'use client';

import React from 'react';
import { useCrudList, CrudListPage } from '@/core';

import { WORKING_LOCATION_TRANSFER_REQUEST_CONFIG } from './config/module.config';
import { workingLocationTransferRequestApi } from './utils/workingLocationTransferRequestApi';
import { useWorkingLocationTransferRequestTableConfig } from './hooks/useWorkingLocationTransferRequestTableConfig';
import CreateWorkingLocationTransferRequestModal from './modals/CreateWorkingLocationTransferRequestModal';

/**
 * My Working Location Transfer Requests List Page (Self-Service)
 */
export default function WorkingLocationTransferRequestsPage() {
  const crud = useCrudList(
    WORKING_LOCATION_TRANSFER_REQUEST_CONFIG,
    workingLocationTransferRequestApi
  );
  const { columns } = useWorkingLocationTransferRequestTableConfig();

  return (
    <CrudListPage
      config={WORKING_LOCATION_TRANSFER_REQUEST_CONFIG}
      crud={crud}
      columns={columns}
      tableTitle="My Working Location Transfer Requests"
      titleIcon="solar:map-point-wave-broken"
      emptyText="No working location transfer requests found."
      CreateModal={CreateWorkingLocationTransferRequestModal}
    />
  );
}
