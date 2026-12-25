'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { CrudListPage, useCrudList } from '@/core';
import { assetSubCategoryApi } from './utils/assetSubCategoryApi';
import { ASSET_SUB_CATEGORY_CONFIG } from './config/module.config';
import { buildAssetSubCategoryFormConfig } from './config/form.config';
import { useAssetSubCategoryTableConfig } from './hooks/useAssetSubCategoryTableConfig';

export default function AssetSubCategoryPage() {
  const router = useRouter();
  const crud = useCrudList(ASSET_SUB_CATEGORY_CONFIG, assetSubCategoryApi);
  const { columns } = useAssetSubCategoryTableConfig({
    company: crud.company,
    router,
  });

  const formConfig = useMemo(
    () =>
      buildAssetSubCategoryFormConfig({
        defaultCategoryId: crud.filterValues?.category_id || '',
      }),
    [crud.filterValues?.category_id]
  );

  return (
    <CrudListPage
      config={ASSET_SUB_CATEGORY_CONFIG}
      crud={crud}
      columns={columns}
      formConfig={formConfig}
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
