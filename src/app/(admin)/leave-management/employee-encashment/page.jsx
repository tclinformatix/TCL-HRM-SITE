'use client';

import React from 'react';
import { useCrudList, CrudListPage } from '@/core';
import { HR_ENCASHMENT_CONFIG } from './config/module.config';
import { hrEncashmentApi } from './utils/hrEncashmentApi';
import { useHREncashmentTableConfig } from './hooks/useHREncashmentTableConfig';
import CreateHREncashmentModal from './modals/CreateHREncashmentModal';

/**
 * Employee Encashment Management Listing Page (HR View).
 * Archetype A: Full Workflow Module with dedicated [id] details page.
 * Powered by universal CrudListPage:
 * - Automatic TanStack Query caching, pagination, debounced search
 * - Declarative cascading filter bar via filterKeys: ['employee', 'status', 'year']
 * - Autonomous CreateModal with @/core RHF suite and live payout calculation
 */
export default function HREncashmentManagementPage() {
  const crud = useCrudList(HR_ENCASHMENT_CONFIG, hrEncashmentApi);
  const { columns } = useHREncashmentTableConfig({
    basePath: HR_ENCASHMENT_CONFIG.basePath,
    companyId: crud.company,
  });

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      CreateModal={CreateHREncashmentModal}
    />
  );
}
