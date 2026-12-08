'use client';

import { useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import { uomConversionApi } from './utils/uomConversionApi';
import { UOM_CONVERSION_CONFIG } from './config/module.config';
import { useUomConversionTableConfig } from './hooks/useUomConversionTableConfig';
import CreateUomConversionModal from './modals/CreateUomConversionModal';

export default function UomConversionPage() {
  const crud = useCrudList(UOM_CONVERSION_CONFIG, uomConversionApi);
  const { columns } = useUomConversionTableConfig();

  const createModalProps = useMemo(
    () => ({ initialFilters: crud.activeFilters }),
    [crud.activeFilters]
  );

  return (
    <CrudListPage
      config={UOM_CONVERSION_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={CreateUomConversionModal}
      createModalProps={createModalProps}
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
