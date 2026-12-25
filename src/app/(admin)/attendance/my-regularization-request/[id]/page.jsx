'use client';

import React from 'react';
import { CrudDetailsPage } from '@/core';
import { MY_REGULARIZATION_REQUEST_CONFIG } from '../config/module.config';
import { myRegularizationRequestDetailConfig } from '../config/detail.config';
import { myRegularizationRequestApi } from '../utils/myRegularizationRequestApi';
import EditMyRegularizationRequestModal from '../modals/EditMyRegularizationRequestModal';

/**
 * My Regularization Request Details Page (Archetype A).
 * Powered declaratively by CrudDetailsPage with HRM Signatory Workflow support.
 */
export default function MyRegularizationRequestDetailsPage() {
  return (
    <CrudDetailsPage
      config={MY_REGULARIZATION_REQUEST_CONFIG}
      detailConfig={myRegularizationRequestDetailConfig}
      api={myRegularizationRequestApi}
      EditModal={EditMyRegularizationRequestModal}
    />
  );
}
