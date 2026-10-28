'use client';

import React from 'react';
import { useCrudList, CrudListPage } from '@/core';
import { LEAVE_POLICY_CONFIG } from './config/module.config';
import { leavePolicyApi } from './utils/leavePolicyApi';
import { useLeavePolicyTableConfig } from './hooks/useLeavePolicyTableConfig';
import CreateLeavePolicyModal from './modals/CreateLeavePolicyModal';

/**
 * Leave Policy Listing Page Container
 * Modern declarative listing page powered by useCrudList and CrudListPage.
 */
export default function LeavePolicyPage() {
  const crud = useCrudList(LEAVE_POLICY_CONFIG, leavePolicyApi);
  const { columns } = useLeavePolicyTableConfig({ basePath: LEAVE_POLICY_CONFIG.basePath });

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      CreateModal={CreateLeavePolicyModal}
    />
  );
}
