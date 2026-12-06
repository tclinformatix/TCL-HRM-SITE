'use client';

import { Suspense, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { CrudListPage, showToast, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { assetCategoryApi } from './utils/assetCategoryApi';
import { ASSET_CATEGORY_CONFIG } from './config/module.config';
import { useAssetCategoryTableConfig } from './hooks/useAssetCategoryTableConfig';
import AssetCategoryModal from './modals/AssetCategoryModal';

function AssetCategoryContent() {
  const router = useRouter();
  const crud = useCrudList(ASSET_CATEGORY_CONFIG, assetCategoryApi);
  const { columns } = useAssetCategoryTableConfig({
    company: crud.company,
    router,
  });

  const handleCreateSubmit = useCallback(
    async (payload, { createModal, setSubmitting }) => {
      setSubmitting(true);
      try {
        const created = await assetCategoryApi.create(payload);
        showToast('Asset category created successfully.', 'success');
        createModal.hide();
        if (created?.id) {
          router.push(
            `/asset-management/asset-category/${created.id}?company=${crud.company}`
          );
          return;
        }
        crud.refetch();
      } catch (err) {
        showToast(err.message || 'Failed to create asset category.', 'danger');
      } finally {
        setSubmitting(false);
      }
    },
    [crud, router]
  );

  const modalProps = useMemo(() => ({ companyId: crud.company }), [crud.company]);

  return (
    <CrudListPage
      config={ASSET_CATEGORY_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={AssetCategoryModal}
      EditModal={AssetCategoryModal}
      createModalProps={modalProps}
      editModalProps={modalProps}
      onCreateSubmit={handleCreateSubmit}
      createLabel="Create Category"
      titleIcon="solar:folder-with-files-broken"
      tableTitle="Asset Categories"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Asset Categories.',
      }}
    />
  );
}

export default function AssetCategoryPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Asset Categories"
          message="Loading asset categories..."
        />
      }
    >
      <AssetCategoryContent />
    </Suspense>
  );
}
