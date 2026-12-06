'use client';

import { Suspense, useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { openingStockApi } from './utils/opening-stockApi';
import { OPENING_STOCK_CONFIG } from './config/module.config';
import { useOpeningStockTableConfig } from './hooks/useOpeningStockTableConfig';
import OpeningStockCreateModal from './components/OpeningStockCreateModal';

function OpeningStockListContent() {
  const crud = useCrudList(OPENING_STOCK_CONFIG, openingStockApi);
  const { columns } = useOpeningStockTableConfig();

  // Clear dependent warehouse selection when project filter changes
  const wrappedCrud = useMemo(
    () => ({
      ...crud,
      filterProps: {
        ...crud.filterProps,
        onFilterChange: (key, val) => {
          if (key === 'project') {
            crud.patchUrl({ project: val || undefined, warehouse: undefined, page: '1' });
            return;
          }
          crud.filterProps?.onFilterChange?.(key, val);
        },
      },
    }),
    [crud]
  );

  const actions = useMemo(
    () => [
      { key: 'view' },
      { key: 'delete', visibleWhen: (record) => record?.status === 'DRAFT' },
      { key: 'history' },
    ],
    []
  );

  return (
    <CrudListPage
      config={OPENING_STOCK_CONFIG}
      crud={wrappedCrud}
      columns={columns}
      actions={actions}
      CreateModal={OpeningStockCreateModal}
      createModalProps={{ companyId: crud.company }}
      createLabel="New Opening Stock"
      titleIcon="solar:inbox-in-broken"
      tableTitle="All Opening Stock Records"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Opening Stock Records.',
      }}
    />
  );
}

export default function OpeningStockPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Opening Stock"
          message="Loading opening stock records…"
        />
      }
    >
      <OpeningStockListContent />
    </Suspense>
  );
}
