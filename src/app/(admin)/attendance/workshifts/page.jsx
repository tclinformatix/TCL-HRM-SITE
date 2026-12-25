'use client';

import React from 'react';
import { useCrudList, CrudListPage } from '@/core';
import { WORKSHIFTS_CONFIG } from './config/module.config';
import { workShiftApi } from './utils/workShiftApi';
import { useWorkShiftTableConfig } from './hooks/useWorkShiftTableConfig';
import CreateWorkShiftModal from './modals/CreateWorkShiftModal';

/**
 * Work Shifts Listing Page Container (Archetype A).
 * Powered declaratively by useCrudList and CrudListPage.
 */
export default function WorkShiftsPage() {
  const crud = useCrudList(WORKSHIFTS_CONFIG, workShiftApi);
  const { columns } = useWorkShiftTableConfig({ basePath: WORKSHIFTS_CONFIG.basePath });

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      CreateModal={CreateWorkShiftModal}
    />
  );
}
