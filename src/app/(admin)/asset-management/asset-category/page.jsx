'use client';

import { useRouter } from 'next/navigation';
import { CrudListPage, useCrudList } from '@/core';
import { assetCategoryApi } from './utils/assetCategoryApi';
import { ASSET_CATEGORY_CONFIG } from './config/module.config';
import { ASSET_CATEGORY_FORM_CONFIG } from './config/form.config';
import { useAssetCategoryTableConfig } from './hooks/useAssetCategoryTableConfig';

export default function AssetCategoryPage() {
  const router = useRouter();
  const crud = useCrudList(ASSET_CATEGORY_CONFIG, assetCategoryApi);
  const { columns } = useAssetCategoryTableConfig({
    company: crud.company,
    router,
  });

  return (
    <CrudListPage
      config={ASSET_CATEGORY_CONFIG}
      crud={crud}
      columns={columns}
      formConfig={ASSET_CATEGORY_FORM_CONFIG}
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
