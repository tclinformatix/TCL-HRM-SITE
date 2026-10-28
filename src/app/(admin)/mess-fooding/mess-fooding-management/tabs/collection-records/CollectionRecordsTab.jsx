'use client';

import React, { useMemo } from 'react';
import { CrudTabTable } from '@/core';
import { COLLECTION_RECORDS_TAB_CONFIG } from './config/tab.config';
import { useCollectionRecordsTableConfig } from './config/table.config';
import { messFoodingDebitedApi } from '../../utils/messFoodingCollectionApi';
import { messFoodingDebitedBulkApi } from './utils/messFoodingCollectionApi';
import CreateMessFoodingDebitedModal from './modals/CreateMessFoodingDebitedModal';
import EditMessFoodingDebitedModal from './modals/EditMessFoodingDebitedModal';

/**
 * Collection Records Sub-Module Tab
 *
 * Implemented with universal CrudTabTable engine:
 * - Declarative RBAC permission scoping (FEATURE_KEYS.MESS_FOODING_COLLECTION)
 * - Automatic dual-gating against parent mess fooding header status
 * - Namespaced URL pagination and search state
 * - Managed modal lifecycles (Create, Edit, Bulk Upload, Delete Confirm, Audit History)
 */
export default function CollectionRecordsTab({
  record,
  headerRecord,
  reload,
}) {
  const activeRecord = record || headerRecord;
  const { columns } = useCollectionRecordsTableConfig();

  const payPeriodId = useMemo(
    () =>
      activeRecord?.pay_period_information?.id ||
      activeRecord?.pay_period?.id ||
      activeRecord?.pay_period_id ||
      activeRecord?.pay_period,
    [activeRecord]
  );

  const bulkUploadConfig = useMemo(
    () => ({
      api: messFoodingDebitedBulkApi,
      templateParams: payPeriodId ? { pay_period_id: payPeriodId } : {},
    }),
    [payPeriodId]
  );

  return (
    <CrudTabTable
      config={COLLECTION_RECORDS_TAB_CONFIG}
      api={messFoodingDebitedApi}
      parentRecord={activeRecord}
      columns={columns}
      CreateModal={CreateMessFoodingDebitedModal}
      EditModal={EditMessFoodingDebitedModal}
      bulkUpload={bulkUploadConfig}
      onMutationSuccess={reload}
    />
  );
}
