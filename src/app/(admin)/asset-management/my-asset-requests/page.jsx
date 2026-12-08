'use client';

import { CrudListPage, useCrudList } from '@/core';
import { assetRequestApi } from './utils/assetRequestApi';
import { MY_ASSET_REQUESTS_CONFIG } from './config/module.config';
import { useMyAssetRequestTableConfig } from './hooks/useMyAssetRequestTableConfig';
import AssetRequestModal from './modals/AssetRequestModal';

export default function MyAssetRequestsPage() {
  const crud = useCrudList(MY_ASSET_REQUESTS_CONFIG, assetRequestApi);
  const { columns, actions } = useMyAssetRequestTableConfig();

  return (
    <CrudListPage
      config={MY_ASSET_REQUESTS_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={AssetRequestModal}
      createLabel="New Request"
      titleIcon="solar:document-add-broken"
      tableTitle="My Asset Requests"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Your Asset Requests.',
      }}
    />
  );
}
