'use client';

import React from 'react';
import { CrudTabTable } from '@/core';
import { DISBURSEMENTS_TAB_CONFIG } from './config/tab.config';
import { useDisbursementsTableConfig } from './config/table.config';
import { messFoodingDisbursementApi } from '../../utils/messFoodingDisbursementApi';
import CreateMessFoodingDisbursementModal from './modals/CreateMessFoodingDisbursementModal';
import EditMessFoodingDisbursementModal from './modals/EditMessFoodingDisbursementModal';

/**
 * Disbursements Sub-Module Tab
 *
 * Implemented with universal CrudTabTable engine:
 * - Declarative RBAC permission scoping (FEATURE_KEYS.MESS_FOODING_DISBURSEMENT)
 * - Automatic dual-gating against parent mess fooding header status
 * - Namespaced URL pagination and search state
 * - Managed modal lifecycles (Create, Edit, Delete Confirm, Audit History)
 */
export default function DisbursementsTab({
  record,
  headerRecord,
  reload,
}) {
  const activeRecord = record || headerRecord;
  const { columns } = useDisbursementsTableConfig();

  return (
    <CrudTabTable
      config={DISBURSEMENTS_TAB_CONFIG}
      api={messFoodingDisbursementApi}
      parentRecord={activeRecord}
      columns={columns}
      CreateModal={CreateMessFoodingDisbursementModal}
      EditModal={EditMessFoodingDisbursementModal}
      onMutationSuccess={reload}
    />
  );
}
