'use client';

import { CrudListPage, useCrudList } from '@/core';
import { assetApi } from './utils/assetApi';
import { ASSET_CONFIG } from './config/module.config';
import { useAssetTableConfig } from './hooks/useAssetTableConfig';
import AssetModal from './modals/AssetModal';

export default function AssetPage() {
  const crud = useCrudList(ASSET_CONFIG, assetApi);
  const { columns, actions } = useAssetTableConfig();

  return (
    <CrudListPage
      config={ASSET_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={AssetModal}
      createLabel="Create Asset"
      titleIcon="solar:box-minimalistic-broken"
      tableTitle="Assets"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Assets.',
      }}
    />
  );
}
