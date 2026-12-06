'use client';

import { Suspense, useMemo, useState } from 'react';
import {
  AnalyticsButton,
  CrudListPage,
  FEATURE_KEYS,
  useCrudList,
  useFeaturePermissions,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import ExportButtons from '@/components/ui/ExportButtons';
import { itemSubcategoryApi, itemSubcategoryBulkApi } from './utils/itemSubcategoryApi';
import { ITEM_SUB_CATEGORY_CONFIG } from './config/module.config';
import { useItemSubCategoryTableConfig } from './hooks/useItemSubCategoryTableConfig';
import CreateSubCategoryModal from './modals/CreateSubCategoryModal';
import CategoryAnalyticsStrip from '../item-category/components/CategoryAnalyticsStrip';

function ItemSubCategoryListContent() {
  const crud = useCrudList(ITEM_SUB_CATEGORY_CONFIG, itemSubcategoryApi);
  const { can: reportsCan } = useFeaturePermissions(FEATURE_KEYS.INVENTORY_REPORTS, ['export']);
  const [showStats, setShowStats] = useState(false);

  const { columns } = useItemSubCategoryTableConfig();

  const actions = useMemo(
    () => [
      { key: 'view' },
      { key: 'delete', visibleWhen: (record) => record?.is_active !== false },
      { key: 'history' },
    ],
    []
  );

  const bulkUpload = useMemo(
    () => ({
      api: itemSubcategoryBulkApi,
      title: 'Bulk Upload Item Subcategories',
      historyTitle: 'Item Subcategory Bulk Upload History',
    }),
    []
  );

  const exportFilters = useMemo(
    () => (crud.activeFilters?.category_id ? { category_id: crud.activeFilters.category_id } : {}),
    [crud.activeFilters]
  );

  return (
    <CrudListPage
      config={ITEM_SUB_CATEGORY_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={CreateSubCategoryModal}
      createModalProps={{ initialFilters: crud.activeFilters }}
      createLabel="Create Subcategory"
      bulkUpload={bulkUpload}
      titleIcon="solar:folder-open-broken"
      tableTitle="Item Sub-Categories"
      preActions={
        <AnalyticsButton show={showStats} onClick={() => setShowStats((prev) => !prev)} />
      }
      extraActions={
        <ExportButtons
          slug="item-subcategory"
          companyId={crud.company}
          filters={exportFilters}
          canExport={Boolean(reportsCan?.export)}
          disabled={!crud.company}
        />
      }
      beforeTable={
        <CategoryAnalyticsStrip
          companyId={crud.company}
          title="Sub-Category Analytics"
          open={showStats}
          onToggle={() => setShowStats((prev) => !prev)}
          onClose={() => setShowStats(false)}
        />
      }
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Item Subcategories.',
      }}
    />
  );
}

export default function ItemSubCategoryPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Item Sub-Categories"
          message="Loading item sub-categories…"
        />
      }
    >
      <ItemSubCategoryListContent />
    </Suspense>
  );
}
