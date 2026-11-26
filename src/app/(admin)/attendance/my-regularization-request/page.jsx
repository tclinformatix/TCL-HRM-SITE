'use client';

import React from 'react';
import { useCrudList, CrudListPage } from '@/core';
import { MY_REGULARIZATION_REQUEST_CONFIG } from './config/module.config';
import { myRegularizationRequestApi } from './utils/myRegularizationRequestApi';
import { useMyRegularizationRequestTableConfig } from './hooks/useMyRegularizationRequestTableConfig';
import CreateMyRegularizationRequestModal from './modals/CreateMyRegularizationRequestModal';

/**
 * My Regularization Request Listing Page (Archetype A).
 * Powered declaratively by useCrudList and CrudListPage.
 */
export default function MyRegularizationRequestPage() {
  const crud = useCrudList(MY_REGULARIZATION_REQUEST_CONFIG, myRegularizationRequestApi);
  const { columns } = useMyRegularizationRequestTableConfig({
    basePath: MY_REGULARIZATION_REQUEST_CONFIG.basePath,
    companyId: crud.company,
  });

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      CreateModal={CreateMyRegularizationRequestModal}
      createModalProps={{ preselectedCompany: crud.company }}
    />
  );
}
