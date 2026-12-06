'use client';

import { Suspense, useMemo, useState } from 'react';
import { AnalyticsButton, CrudListPage, useCrudList } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { assetMaintenancePlanApi } from './utils/assetMaintenancePlanApi';
import { ASSET_MAINTENANCE_PLAN_CONFIG } from './config/module.config';
import { useAssetMaintenancePlanTableConfig } from './hooks/useAssetMaintenancePlanTableConfig';
import AssetMaintenancePlanStats from './components/AssetMaintenancePlanStats';
import AssetMaintenancePlanModal from './modals/AssetMaintenancePlanModal';

function AssetMaintenancePlanContent() {
  const [showStats, setShowStats] = useState(false);
  const crud = useCrudList(ASSET_MAINTENANCE_PLAN_CONFIG, assetMaintenancePlanApi);
  const { columns } = useAssetMaintenancePlanTableConfig();

  const stats = useMemo(() => {
    const records = crud.records || [];
    return {
      total: crud.pagination?.totalRecords || 0,
      active: records.filter((p) => p.active).length,
      inactive: records.filter((p) => !p.active).length,
    };
  }, [crud.records, crud.pagination?.totalRecords]);

  const modalProps = useMemo(() => ({ companyId: crud.company }), [crud.company]);

  const beforeTable = crud.company ? (
    <AssetMaintenancePlanStats
      totalPlans={stats.total}
      activePlans={stats.active}
      inactivePlans={stats.inactive}
      loading={crud.tableLoading}
      isOpen={showStats}
      onClose={() => setShowStats(false)}
    />
  ) : null;

  return (
    <CrudListPage
      config={ASSET_MAINTENANCE_PLAN_CONFIG}
      crud={crud}
      columns={columns}
      CreateModal={AssetMaintenancePlanModal}
      createModalProps={modalProps}
      createLabel="Create Maintenance Plan"
      titleIcon="solar:calendar-date-broken"
      tableTitle="Asset Maintenance Plans"
      preActions={
        <AnalyticsButton show={showStats} onClick={() => setShowStats((s) => !s)} />
      }
      beforeTable={beforeTable}
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Asset Maintenance Plans.',
      }}
    />
  );
}

export default function AssetMaintenancePlanPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Asset Management"
          title="Asset Maintenance Plans"
          message="Loading maintenance plans..."
        />
      }
    >
      <AssetMaintenancePlanContent />
    </Suspense>
  );
}
