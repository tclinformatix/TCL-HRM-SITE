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
import { itemCategoryApi, itemCategoryBulkApi } from './utils/itemCategoryApi';
import { ITEM_CATEGORY_CONFIG } from './config/module.config';
import { useItemCategoryTableConfig } from './hooks/useItemCategoryTableConfig';
import CreateCategoryModal from './modals/CreateCategoryModal';
import CategoryAnalyticsStrip from './components/CategoryAnalyticsStrip';

function ItemCategoryListContent() {
  const crud = useCrudList(ITEM_CATEGORY_CONFIG, itemCategoryApi);
  const { can: reportsCan } = useFeaturePermissions(FEATURE_KEYS.INVENTORY_REPORTS, ['export']);
  const [showStats, setShowStats] = useState(false);

  const { columns } = useItemCategoryTableConfig();

  const actions = useMemo(() => [{ key: 'view' }, { key: 'delete' }, { key: 'history' }], []);

  const bulkUpload = useMemo(
    () => ({
      api: itemCategoryBulkApi,
      title: 'Bulk Upload Item Categories',
      historyTitle: 'Item Category Bulk Upload History',
    }),
    []
  );

  return (
    <CrudListPage
      config={ITEM_CATEGORY_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={CreateCategoryModal}
      createModalProps={{ initialFilters: crud.activeFilters }}
      createLabel="Create Category"
      bulkUpload={bulkUpload}
      titleIcon="solar:folder-with-files-broken"
      tableTitle="Item Categories"
      preActions={
        <AnalyticsButton show={showStats} onClick={() => setShowStats((prev) => !prev)} />
      }
      extraActions={
        <ExportButtons
          slug="item-category"
          companyId={crud.company}
          canExport={Boolean(reportsCan?.export)}
          disabled={!crud.company}
        />
      }
      beforeTable={
        <CategoryAnalyticsStrip
          companyId={crud.company}
          title="Category Analytics"
          open={showStats}
          onToggle={() => setShowStats((prev) => !prev)}
          onClose={() => setShowStats(false)}
        />
      }
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Item Categories.',
      }}
    />
  );
}

export default function ItemCategoryPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Item Categories"
          message="Loading item categories…"
        />
      }
    >
      <ItemCategoryListContent />
    </Suspense>
  );
}
