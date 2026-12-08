'use client';

import { useMemo, useState } from 'react';
import { AnalyticsButton, CrudListPage, useCrudList } from '@/core';
import { useInventoryReportExport } from '../../utils/useInventoryReportExport';
import { warehouseApi } from './utils/warehouseApi';
import { WAREHOUSE_CONFIG } from './config/module.config';
import { buildWarehouseFormConfig } from './config/form.config';
import { useWarehouseTableConfig } from './hooks/useWarehouseTableConfig';
import WarehouseDashboardSection from './components/dashboard/WarehouseDashboardSection';

export default function WarehouseManagementPage() {
  const crud = useCrudList(WAREHOUSE_CONFIG, warehouseApi);
  const [showOverview, setShowOverview] = useState(false);

  const { columns } = useWarehouseTableConfig();

  const formConfig = useMemo(
    () =>
      buildWarehouseFormConfig({
        defaultCompanyId: String(crud.company || ''),
        initialFilters: crud.activeFilters,
      }),
    [crud.company, crud.activeFilters]
  );

  const reportExport = useInventoryReportExport({
    slug: 'warehouse',
    companyId: crud.company,
  });

  return (
    <CrudListPage
      config={WAREHOUSE_CONFIG}
      crud={crud}
      columns={columns}
      formConfig={formConfig}
      createLabel="Create Warehouse"
      reportExport={reportExport}
      titleIcon="solar:buildings-2-broken"
      tableTitle="Warehouses"
      preActions={
        <AnalyticsButton
          show={showOverview}
          onClick={() => setShowOverview((prev) => !prev)}
        />
      }
      beforeTable={
        <WarehouseDashboardSection
          company={crud.company}
          isOpen={showOverview}
          onClose={() => setShowOverview(false)}
        />
      }
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Warehouses.',
      }}
    />
  );
}
