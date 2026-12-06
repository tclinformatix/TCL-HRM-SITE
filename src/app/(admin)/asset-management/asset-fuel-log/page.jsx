'use client';

import { Suspense, useMemo, useState } from 'react';
import { AnalyticsButton, CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { assetFuelLogApi } from './utils/assetFuelLogApi';
import { ASSET_FUEL_LOG_CONFIG } from './config/module.config';
import { useAssetFuelLogTableConfig } from './hooks/useAssetFuelLogTableConfig';
import AssetFuelLogStats from './components/AssetFuelLogStats';
import AssetFuelLogModal from './modals/AssetFuelLogModal';

function AssetFuelLogContent() {
  const [showStats, setShowStats] = useState(false);
  const crud = useCrudList(ASSET_FUEL_LOG_CONFIG, assetFuelLogApi);
  const { columns } = useAssetFuelLogTableConfig();

  const actions = useMemo(
    () => [
      { key: 'view' },
      {
        key: 'delete',
        visibleWhen: (row) => row?.can_delete === true,
      },
      { key: 'history' },
    ],
    []
  );

  const modalProps = useMemo(() => ({ companyId: crud.company }), [crud.company]);

  const beforeTable = crud.company ? (
    <AssetFuelLogStats
      grandTotalCost={crud.rawData?.grand_total_cost || 0}
      filteredTotalCost={crud.rawData?.filtered_total_cost || 0}
      loading={crud.tableLoading}
      isOpen={showStats}
      onClose={() => setShowStats(false)}
    />
  ) : null;

  return (
    <CrudListPage
      config={ASSET_FUEL_LOG_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={AssetFuelLogModal}
      createModalProps={modalProps}
      createLabel="Create Fuel Log"
      titleIcon="solar:gas-station-broken"
      tableTitle="Asset Fuel Logs"
      preActions={
        <AnalyticsButton show={showStats} onClick={() => setShowStats((s) => !s)} />
      }
      beforeTable={beforeTable}
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Asset Fuel Logs.',
      }}
    />
  );
}

export default function AssetFuelLogPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Asset Fuel Logs"
          message="Loading fuel logs..."
        />
      }
    >
      <AssetFuelLogContent />
    </Suspense>
  );
}
