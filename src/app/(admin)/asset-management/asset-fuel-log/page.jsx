'use client';

import { CrudListPage, formatCeil3Decimals, useCrudList } from '@/core';
import { assetFuelLogApi } from './utils/assetFuelLogApi';
import { ASSET_FUEL_LOG_CONFIG } from './config/module.config';
import { ASSET_FUEL_LOG_FORM_CONFIG } from './config/form.config';
import { useAssetFuelLogTableConfig } from './hooks/useAssetFuelLogTableConfig';

export default function AssetFuelLogPage() {
  const crud = useCrudList(ASSET_FUEL_LOG_CONFIG, assetFuelLogApi);
  const { columns, actions } = useAssetFuelLogTableConfig();

  const statsStrip = crud.company
    ? {
        collapsible: true,
        label: 'Fuel Cost Analytics',
        loading: crud.tableLoading,
        minWidth: 240,
        items: [
          {
            key: 'grand_total_cost',
            label: 'Grand Total Fuel Cost',
            value: formatCeil3Decimals(crud.rawData?.grand_total_cost || 0),
            icon: 'solar:wallet-money-broken',
            variant: 'primary',
          },
          {
            key: 'filtered_total_cost',
            label: 'Filtered Fuel Cost',
            value: formatCeil3Decimals(crud.rawData?.filtered_total_cost || 0),
            icon: 'solar:banknote-linear',
            variant: 'success',
          },
        ],
      }
    : null;

  return (
    <CrudListPage
      config={ASSET_FUEL_LOG_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      formConfig={ASSET_FUEL_LOG_FORM_CONFIG}
      statsStrip={statsStrip}
      createLabel="Create Fuel Log"
      titleIcon="solar:gas-station-broken"
      tableTitle="Asset Fuel Logs"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Asset Fuel Logs.',
      }}
    />
  );
}
