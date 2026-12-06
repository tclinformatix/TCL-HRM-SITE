'use client';

import { Suspense, useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { batchApi } from './utils/batchApi';
import { BATCH_CONFIG } from './config/module.config';
import { useBatchTableConfig } from './hooks/useBatchTableConfig';
import CreateBatchModal from './modals/CreateBatchModal';

function BatchListContent() {
  const crud = useCrudList(BATCH_CONFIG, batchApi);
  const { columns } = useBatchTableConfig({ hideItemColumn: false });

  const actions = useMemo(() => [{ key: 'edit' }, { key: 'delete' }, { key: 'history' }], []);

  return (
    <CrudListPage
      config={BATCH_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      isNavigation={false}
      CreateModal={CreateBatchModal}
      EditModal={CreateBatchModal}
      createModalProps={{ initialFilters: crud.activeFilters }}
      createLabel="Create Batch"
      titleIcon="solar:box-minimalistic-broken"
      tableTitle="Batches"
      tableProps={{
        selectCompanyText: 'Select A Company To Load Batch Records.',
      }}
    />
  );
}

export default function BatchPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Batch Management"
          message="Loading batch records…"
        />
      }
    >
      <BatchListContent />
    </Suspense>
  );
}
