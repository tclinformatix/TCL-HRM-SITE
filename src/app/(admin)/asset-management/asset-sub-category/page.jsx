'use client';

import { Suspense, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { CrudListPage, showToast, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { assetSubCategoryApi } from './utils/assetSubCategoryApi';
import { ASSET_SUB_CATEGORY_CONFIG } from './config/module.config';
import { useAssetSubCategoryTableConfig } from './hooks/useAssetSubCategoryTableConfig';
import AssetSubCategoryModal from './modals/AssetSubCategoryModal';

function AssetSubCategoryContent() {
  const router = useRouter();
  const crud = useCrudList(ASSET_SUB_CATEGORY_CONFIG, assetSubCategoryApi);
  const { columns } = useAssetSubCategoryTableConfig({
    company: crud.company,
    router,
  });

  const handleCreateSubmit = useCallback(
    async (payload, { createModal, setSubmitting }) => {
      setSubmitting(true);
      try {
        const created = await assetSubCategoryApi.create(payload);
        showToast('Asset sub-category created successfully.', 'success');
        createModal.hide();
        if (created?.id) {
          router.push(
            `/asset-management/asset-sub-category/${created.id}?company=${crud.company}`
          );
          return;
        }
        crud.refetch();
      } catch (err) {
        showToast(err.message || 'Failed to create asset sub-category.', 'danger');
      } finally {
        setSubmitting(false);
      }
    },
    [crud, router]
  );

  const createModalProps = useMemo(
    () => ({
      companyId: crud.company,
      initialCategoryId: crud.filterValues?.category_id || '',
    }),
    [crud.company, crud.filterValues?.category_id]
  );

  const editModalProps = useMemo(
    () => ({ companyId: crud.company }),
    [crud.company]
  );

  return (
    <CrudListPage
      config={ASSET_SUB_CATEGORY_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={AssetSubCategoryModal}
      EditModal={AssetSubCategoryModal}
      createModalProps={createModalProps}
      editModalProps={editModalProps}
      onCreateSubmit={handleCreateSubmit}
      createLabel="Create Sub-Category"
      titleIcon="solar:folder-open-broken"
      tableTitle="Asset Sub Categories"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Asset Sub Categories.',
      }}
    />
  );
}

export default function AssetSubCategoryPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Asset Sub Categories"
          message="Loading asset sub-categories..."
        />
      }
    >
      <AssetSubCategoryContent />
    </Suspense>
  );
}
