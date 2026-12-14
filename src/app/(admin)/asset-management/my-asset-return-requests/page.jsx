'use client';

import { CrudListPage, useCrudList } from '@/core';
import { assetReturnRequestApi } from './utils/assetReturnRequestApi';
import { MY_ASSET_RETURN_REQUESTS_CONFIG } from './config/module.config';
import { useMyAssetReturnRequestTableConfig } from './hooks/useMyAssetReturnRequestTableConfig';
import AssetReturnRequestModal from './modals/AssetReturnRequestModal';

export default function MyAssetReturnRequestsPage() {
  const crud = useCrudList(MY_ASSET_RETURN_REQUESTS_CONFIG, assetReturnRequestApi);
  const { columns, actions } = useMyAssetReturnRequestTableConfig();

  return (
    <CrudListPage
      config={MY_ASSET_RETURN_REQUESTS_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={AssetReturnRequestModal}
      createLabel="Request Return"
      titleIcon="solar:restart-broken"
      tableTitle="My Asset Return Requests"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Your Asset Return Requests.',
      }}
    />
  );
}
