'use client';

import { useMemo, useState } from 'react';
import { AnalyticsButton, CrudListPage, useCrudList } from '@/core';
import { useInventoryReportExport } from '../../utils/useInventoryReportExport';
import { itemCategoryApi, itemCategoryBulkApi } from './utils/itemCategoryApi';
import { ITEM_CATEGORY_CONFIG } from './config/module.config';
import { buildItemCategoryFormConfig } from './config/form.config';
import { useItemCategoryTableConfig } from './hooks/useItemCategoryTableConfig';
import CategoryAnalyticsStrip from './components/CategoryAnalyticsStrip';

export default function ItemCategoryPage() {
  const crud = useCrudList(ITEM_CATEGORY_CONFIG, itemCategoryApi);
  const [showStats, setShowStats] = useState(false);

  const { columns } = useItemCategoryTableConfig();

  const formConfig = useMemo(
    () => buildItemCategoryFormConfig({ initialFilters: crud.activeFilters }),
    [crud.activeFilters]
  );

  const bulkUpload = useMemo(
    () => ({
      api: itemCategoryBulkApi,
      title: 'Bulk Upload Item Categories',
      historyTitle: 'Item Category Bulk Upload History',
    }),
    []
  );

  const reportExport = useInventoryReportExport({
    slug: 'item-category',
    companyId: crud.company,
  });

  return (
    <CrudListPage
      config={ITEM_CATEGORY_CONFIG}
      crud={crud}
      columns={columns}
      formConfig={formConfig}
      createLabel="Create Category"
      bulkUpload={bulkUpload}
      reportExport={reportExport}
      titleIcon="solar:folder-with-files-broken"
      tableTitle="Item Categories"
      preActions={
        <AnalyticsButton show={showStats} onClick={() => setShowStats((prev) => !prev)} />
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
