'use client';

import { Suspense, useMemo } from 'react';
import { CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { assetApi } from './utils/assetApi';
import { ASSET_CONFIG } from './config/module.config';
import { useAssetTableConfig } from './hooks/useAssetTableConfig';
import AssetModal from './modals/AssetModal';

function AssetContent() {
  const crud = useCrudList(ASSET_CONFIG, assetApi);
  const { columns } = useAssetTableConfig();

  const actions = useMemo(
    () => [
      { key: 'view' },
      {
        key: 'delete',
        visibleWhen: (row) => Boolean(row?.can_delete),
      },
      { key: 'history' },
    ],
    []
  );

  const modalProps = useMemo(() => ({ companyId: crud.company }), [crud.company]);

  return (
    <CrudListPage
      config={ASSET_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={AssetModal}
      createModalProps={modalProps}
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

export default function AssetPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Assets"
          message="Loading assets..."
        />
      }
    >
      <AssetContent />
    </Suspense>
  );
}
