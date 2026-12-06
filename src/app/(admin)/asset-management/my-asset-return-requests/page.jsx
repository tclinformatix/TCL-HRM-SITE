'use client';

import { Suspense, useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { assetReturnRequestApi } from './utils/assetReturnRequestApi';
import { MY_ASSET_RETURN_REQUESTS_CONFIG } from './config/module.config';
import { useMyAssetReturnRequestTableConfig } from './hooks/useMyAssetReturnRequestTableConfig';
import AssetReturnRequestModal from './modals/AssetReturnRequestModal';

function MyAssetReturnRequestsContent() {
  const crud = useCrudList(MY_ASSET_RETURN_REQUESTS_CONFIG, assetReturnRequestApi);
  const { columns } = useMyAssetReturnRequestTableConfig();

  const actions = useMemo(
    () => [
      { key: 'view' },
      {
        key: 'delete',
        visibleWhen: (row) => String(row?.status || '').toUpperCase() === 'PENDING',
      },
      { key: 'history' },
    ],
    []
  );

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

export default function MyAssetReturnRequestsPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="My Asset Return Requests"
          message="Loading your asset return requests..."
        />
      }
    >
      <MyAssetReturnRequestsContent />
    </Suspense>
  );
}
