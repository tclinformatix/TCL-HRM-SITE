'use client';

import { CrudListPage, useCrudList } from '@/core';
import { assetMeterReadingApi } from './utils/assetMeterReadingApi';
import { ASSET_METER_READING_CONFIG } from './config/module.config';
import { ASSET_METER_READING_FORM_CONFIG } from './config/form.config';
import { useAssetMeterReadingTableConfig } from './hooks/useAssetMeterReadingTableConfig';

export default function AssetMeterReadingPage() {
  const crud = useCrudList(ASSET_METER_READING_CONFIG, assetMeterReadingApi);
  const { columns, actions } = useAssetMeterReadingTableConfig();

  return (
    <CrudListPage
      config={ASSET_METER_READING_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      formConfig={ASSET_METER_READING_FORM_CONFIG}
      createLabel="Create Reading"
      titleIcon="solar:settings-broken"
      tableTitle="Asset Meter Readings"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Asset Meter Readings.',
      }}
    />
  );
}
