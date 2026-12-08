'use client';

import { useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { batchApi } from './utils/batchApi';
import { BATCH_CONFIG } from './config/module.config';
import { BATCH_DETAIL_CONFIG } from './config/detail.config';
import { buildBatchFormConfig } from './config/form.config';
import { useBatchTableConfig } from './hooks/useBatchTableConfig';

function BatchListContent() {
  const crud = useCrudList(BATCH_CONFIG, batchApi);
  const { columns } = useBatchTableConfig({ hideItemColumn: false });

  const formConfig = useMemo(
    () => buildBatchFormConfig(crud.activeFilters),
    [crud.activeFilters]
  );

  return (
    <CrudListPage
      config={BATCH_CONFIG}
      crud={crud}
      columns={columns}
      isNavigation={false}
      formConfig={formConfig}
      detailConfig={BATCH_DETAIL_CONFIG}
      createLabel="Create Batch"
      titleIcon="solar:box-minimalistic-broken"
      tableTitle="Batches"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Batch Records.',
      }}
    />
  );
}

export default function BatchPage() {
  return <BatchListContent />;
}
