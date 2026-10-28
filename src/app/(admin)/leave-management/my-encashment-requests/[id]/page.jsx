'use client';

import React from 'react';
import { CrudDetailsPage } from '@/core';
import { MY_ENCASHMENT_REQUESTS_CONFIG } from '../config/module.config';
import { myEncashmentRequestDetailConfig } from '../config/detail.config';
import { employeeEncashmentApi } from '../utils/employeeEncashmentApi';
import EditEncashmentRequestModal from '../modals/EditEncashmentRequestModal';

/**
 * Encashment Request Details Page Container (Archetype A)
 * Declarative details view driven by CrudDetailsPage and myEncashmentRequestDetailConfig.
 */
export default function EncashmentRequestDetailsPage() {
  return (
    <CrudDetailsPage
      config={MY_ENCASHMENT_REQUESTS_CONFIG}
      detailConfig={myEncashmentRequestDetailConfig}
      api={employeeEncashmentApi}
      EditModal={EditEncashmentRequestModal}
    />
  );
}
