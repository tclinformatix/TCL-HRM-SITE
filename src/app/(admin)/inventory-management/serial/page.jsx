'use client';

import { Suspense, useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { serialApi } from './utils/serialApi';
import { SERIAL_CONFIG } from './config/module.config';
import { useSerialTableConfig } from './hooks/useSerialTableConfig';
import CreateSerialModal from './modals/CreateSerialModal';

function SerialListContent() {
  const crud = useCrudList(SERIAL_CONFIG, serialApi);
  const { columns } = useSerialTableConfig({ hideItemColumn: false });

  const actions = useMemo(() => [{ key: 'edit' }, { key: 'delete' }, { key: 'history' }], []);

  return (
    <CrudListPage
      config={SERIAL_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      isNavigation={false}
      CreateModal={CreateSerialModal}
      EditModal={CreateSerialModal}
      createModalProps={{ initialFilters: crud.activeFilters }}
      createLabel="Create Serial"
      titleIcon="solar:qr-code-broken"
      tableTitle="Serial Numbers"
      tableProps={{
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
