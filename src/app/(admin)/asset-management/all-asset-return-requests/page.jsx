'use client';

import { Suspense, useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { assetReturnRequestApi } from './utils/assetReturnRequestApi';
import { ALL_ASSET_RETURN_REQUESTS_CONFIG } from './config/module.config';
import { useAssetReturnRequestTableConfig } from './hooks/useAssetReturnRequestTableConfig';

function AllAssetReturnRequestsContent() {
  const crud = useCrudList(ALL_ASSET_RETURN_REQUESTS_CONFIG, assetReturnRequestApi);
  const { columns } = useAssetReturnRequestTableConfig();

  const actions = useMemo(() => [{ key: 'view' }, { key: 'history' }], []);

  return (
    <CrudListPage
      config={ALL_ASSET_RETURN_REQUESTS_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      titleIcon="solar:undo-left-round-broken"
      tableTitle="All Asset Return Requests"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Asset Return Requests.',
      }}
    />
  );
}

export default function AllAssetReturnRequestsPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="All Asset Return Requests"
          message="Loading asset return requests..."
        />
      }
    >
      <AllAssetReturnRequestsContent />
    </Suspense>
  );
}
