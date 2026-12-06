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
import { warehouseApi } from './utils/warehouseApi';
import { WAREHOUSE_CONFIG } from './config/module.config';
import { useWarehouseTableConfig } from './hooks/useWarehouseTableConfig';
import CreateWarehouseModal from './modals/CreateWarehouseModal';
import WarehouseDashboardSection from './components/dashboard/WarehouseDashboardSection';

function WarehouseListContent() {
  const crud = useCrudList(WAREHOUSE_CONFIG, warehouseApi);
  const { can: reportsCan } = useFeaturePermissions(FEATURE_KEYS.INVENTORY_REPORTS, ['export']);
  const [showOverview, setShowOverview] = useState(false);

  const { columns } = useWarehouseTableConfig();

  const actions = useMemo(() => [{ key: 'view' }, { key: 'delete' }, { key: 'history' }], []);

  return (
    <CrudListPage
      config={WAREHOUSE_CONFIG}
      crud={crud}
      columns={columns}
      actions={actions}
      CreateModal={CreateWarehouseModal}
      createModalProps={{ initialFilters: crud.activeFilters }}
      createLabel="Create Warehouse"
      titleIcon="solar:buildings-2-broken"
      tableTitle="Warehouses"
      preActions={
        <AnalyticsButton
          show={showOverview}
          onClick={() => setShowOverview((prev) => !prev)}
        />
      }
      extraActions={
        <ExportButtons
          slug="warehouse"
          companyId={crud.company}
          canExport={Boolean(reportsCan?.export)}
          disabled={!crud.company}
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

export default function WarehouseManagementPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Warehouse Management"
          message="Loading warehouses…"
        />
      }
    >
      <WarehouseListContent />
    </Suspense>
  );
}
