'use client';

import { Suspense, useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { uomConversionApi } from './utils/uomConversionApi';
import { UOM_CONVERSION_CONFIG } from './config/module.config';
import { useUomConversionTableConfig } from './hooks/useUomConversionTableConfig';
import CreateUomConversionModal from './modals/CreateUomConversionModal';

function UomConversionListContent() {
  const crud = useCrudList(UOM_CONVERSION_CONFIG, uomConversionApi);
  const { columns } = useUomConversionTableConfig();

  const actions = useMemo(() => [{ key: 'view' }, { key: 'delete' }, { key: 'history' }], []);

  return (
    <CrudListPage
      config={UOM_CONVERSION_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={CreateUomConversionModal}
      createModalProps={{ initialFilters: crud.activeFilters }}
      createLabel="Create Conversion"
      titleIcon="solar:refresh-circle-broken"
      tableTitle="UOM Conversions"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load UOM Conversion Records.',
      }}
    />
  );
}

export default function UomConversionPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="UOM Conversions"
          message="Loading UOM conversions…"
        />
      }
    >
      <UomConversionListContent />
    </Suspense>
  );
}
