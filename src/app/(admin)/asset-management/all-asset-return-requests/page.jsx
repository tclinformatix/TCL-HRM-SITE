'use client';

import { CrudListPage, useCrudList } from '@/core';
import { assetReturnRequestApi } from './utils/assetReturnRequestApi';
import { ALL_ASSET_RETURN_REQUESTS_CONFIG } from './config/module.config';
import { useAssetReturnRequestTableConfig } from './hooks/useAssetReturnRequestTableConfig';

export default function AllAssetReturnRequestsPage() {
  const crud = useCrudList(ALL_ASSET_RETURN_REQUESTS_CONFIG, assetReturnRequestApi);
  const { columns } = useAssetReturnRequestTableConfig();

  return (
    <CrudListPage
      config={ALL_ASSET_RETURN_REQUESTS_CONFIG}
      crud={crud}
      columns={columns}
      titleIcon="solar:undo-left-round-broken"
      tableTitle="All Asset Return Requests"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Asset Return Requests.',
      }}
    />
  );
}
