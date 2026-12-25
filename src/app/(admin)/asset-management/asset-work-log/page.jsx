'use client';

import { CrudListPage, formatCeil3Decimals, useCrudList } from '@/core';
import { assetWorkLogApi } from './utils/assetWorkLogApi';
import { ASSET_WORK_LOG_CONFIG } from './config/module.config';
import { useAssetWorkLogTableConfig } from './hooks/useAssetWorkLogTableConfig';
import AssetWorkLogModal from './modals/AssetWorkLogModal';

export default function AssetWorkLogPage() {
  const crud = useCrudList(ASSET_WORK_LOG_CONFIG, assetWorkLogApi);
  const { columns } = useAssetWorkLogTableConfig();

  const statsStrip = crud.company
    ? {
        collapsible: true,
        label: 'Work Log Hours Analytics',
        loading: crud.tableLoading,
        minWidth: 240,
        items: [
          {
            key: 'grand_total_run_hours',
            label: 'Grand Total Run Hours',
            value: formatCeil3Decimals(crud.rawData?.grand_total_run_hours || 0),
            icon: 'solar:clock-circle-broken',
            variant: 'primary',
          },
          {
            key: 'filtered_total_run_hours',
            label: 'Filtered Run Hours',
            value: formatCeil3Decimals(crud.rawData?.filtered_total_run_hours || 0),
            icon: 'solar:hourglass-broken',
            variant: 'success',
          },
        ],
      }
    : null;

  return (
    <CrudListPage
      config={ASSET_WORK_LOG_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={AssetWorkLogModal}
      statsStrip={statsStrip}
      createLabel="Create Work Log"
      titleIcon="solar:clipboard-list-broken"
      tableTitle="Asset Work Logs"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Asset Work Logs.',
      }}
    />
  );
}
