'use client';

import { Suspense, useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { serialApi } from './utils/serialApi';
import { SERIAL_CONFIG } from './config/module.config';
import { SERIAL_DETAIL_CONFIG } from './config/detail.config';
import { buildSerialFormConfig } from './config/form.config';
import { useSerialTableConfig } from './hooks/useSerialTableConfig';

function SerialListContent() {
  const crud = useCrudList(SERIAL_CONFIG, serialApi);
  const { columns } = useSerialTableConfig({ hideItemColumn: false });

  const formConfig = useMemo(
    () => buildSerialFormConfig(crud.activeFilters),
    [crud.activeFilters]
  );

  return (
    <CrudListPage
      config={SERIAL_CONFIG}
      crud={crud}
      columns={columns}
      isNavigation={false}
      formConfig={formConfig}
      detailConfig={SERIAL_DETAIL_CONFIG}
      createLabel="Create Serial"
      titleIcon="solar:qr-code-broken"
      tableTitle="Serial Numbers"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Serial Numbers.',
      }}
    />
  );
}

export default function SerialPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Serial Number Management"
          message="Loading serial numbers…"
        />
      }
    >
      <SerialListContent />
    </Suspense>
  );
}
