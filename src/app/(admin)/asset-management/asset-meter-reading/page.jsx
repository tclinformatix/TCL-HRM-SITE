'use client';

import { Suspense, useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { assetMeterReadingApi } from './utils/assetMeterReadingApi';
import { ASSET_METER_READING_CONFIG } from './config/module.config';
import { useAssetMeterReadingTableConfig } from './hooks/useAssetMeterReadingTableConfig';
import AssetMeterReadingModal from './modals/AssetMeterReadingModal';

function AssetMeterReadingContent() {
  const crud = useCrudList(ASSET_METER_READING_CONFIG, assetMeterReadingApi);
  const { columns } = useAssetMeterReadingTableConfig();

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

  return (
    <CrudListPage
      config={ASSET_METER_READING_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={AssetMeterReadingModal}
      createModalProps={modalProps}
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

export default function AssetMeterReadingPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Asset Meter Readings"
          message="Loading meter readings..."
        />
      }
    >
      <AssetMeterReadingContent />
    </Suspense>
  );
}
