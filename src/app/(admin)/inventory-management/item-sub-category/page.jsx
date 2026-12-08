'use client';

import { useMemo, useState } from 'react';
import { AnalyticsButton, CrudListPage, useCrudList } from '@/core';
import { useInventoryReportExport } from '../../utils/useInventoryReportExport';
import { itemSubcategoryApi, itemSubcategoryBulkApi } from './utils/itemSubcategoryApi';
import { ITEM_SUB_CATEGORY_CONFIG } from './config/module.config';
import { buildItemSubcategoryFormConfig } from './config/form.config';
import { useItemSubCategoryTableConfig } from './hooks/useItemSubCategoryTableConfig';
import CategoryAnalyticsStrip from '../item-category/components/CategoryAnalyticsStrip';

export default function ItemSubCategoryPage() {
  const crud = useCrudList(ITEM_SUB_CATEGORY_CONFIG, itemSubcategoryApi);
  const [showStats, setShowStats] = useState(false);

  const { columns, actions } = useItemSubCategoryTableConfig();

  const formConfig = useMemo(
    () => buildItemSubcategoryFormConfig({ initialFilters: crud.activeFilters }),
    [crud.activeFilters]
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

  const reportExport = useInventoryReportExport({
    slug: 'item-subcategory',
    companyId: crud.company,
    filters: exportFilters,
  });

  return (
    <CrudListPage
      config={ITEM_SUB_CATEGORY_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      formConfig={formConfig}
      createLabel="Create Subcategory"
      bulkUpload={bulkUpload}
      reportExport={reportExport}
      titleIcon="solar:folder-open-broken"
      tableTitle="Item Sub-Categories"
      preActions={
        <AnalyticsButton show={showStats} onClick={() => setShowStats((prev) => !prev)} />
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
