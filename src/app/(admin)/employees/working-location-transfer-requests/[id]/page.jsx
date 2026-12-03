'use client';

import React from 'react';
import { CrudDetailsPage } from '@/core';

import { WORKING_LOCATION_TRANSFER_REQUEST_CONFIG } from '../config/module.config';
import { WORKING_LOCATION_TRANSFER_REQUEST_DETAIL_CONFIG } from '../config/detail.config';
import { workingLocationTransferRequestApi } from '../utils/workingLocationTransferRequestApi';
import EditWorkingLocationTransferRequestModal from '../modals/EditWorkingLocationTransferRequestModal';

/**
 * My Working Location Transfer Request Details Page
 */
export default function WorkingLocationTransferRequestDetailsPage() {
  return (
    <CrudDetailsPage
      config={WORKING_LOCATION_TRANSFER_REQUEST_CONFIG}
      detailConfig={WORKING_LOCATION_TRANSFER_REQUEST_DETAIL_CONFIG}
      api={workingLocationTransferRequestApi}
      EditModal={EditWorkingLocationTransferRequestModal}
    />
  );
}
