'use client';

import { CrudListPage, useCrudList } from '@/core';
import { assetMaintenancePlanApi } from './utils/assetMaintenancePlanApi';
import { ASSET_MAINTENANCE_PLAN_CONFIG } from './config/module.config';
import { ASSET_MAINTENANCE_PLAN_FORM_CONFIG } from './config/form.config';
import { useAssetMaintenancePlanTableConfig } from './hooks/useAssetMaintenancePlanTableConfig';

export default function AssetMaintenancePlanPage() {
  const crud = useCrudList(ASSET_MAINTENANCE_PLAN_CONFIG, assetMaintenancePlanApi);
  const { columns } = useAssetMaintenancePlanTableConfig();

  const records = crud.records || [];
  const statsStrip = crud.company
    ? {
        collapsible: true,
        label: 'Maintenance Plan Analytics',
        loading: crud.tableLoading,
        minWidth: 200,
        items: [
          {
            key: 'total_plans',
            label: 'Total Plans',
            value: crud.pagination?.totalRecords || 0,
            icon: 'solar:notes-broken',
            variant: 'primary',
          },
          {
            key: 'active_plans',
            label: 'Active Plans',
            value: records.filter((p) => p.active).length,
            icon: 'solar:play-circle-broken',
            variant: 'success',
          },
          {
            key: 'inactive_plans',
            label: 'Inactive Plans',
            value: records.filter((p) => !p.active).length,
            icon: 'solar:stop-circle-broken',
            variant: 'danger',
          },
        ],
      }
    : null;

  return (
    <CrudListPage
      config={ASSET_MAINTENANCE_PLAN_CONFIG}
      crud={crud}
      columns={columns}
      formConfig={ASSET_MAINTENANCE_PLAN_FORM_CONFIG}
      statsStrip={statsStrip}
      createLabel="Create Maintenance Plan"
      titleIcon="solar:calendar-date-broken"
      tableTitle="Asset Maintenance Plans"
      tableProps={{
        rowClassName: 'entity-list-row cursor-pointer',
        selectCompanyText: 'Select A Company To Load Asset Maintenance Plans.',
      }}
    />
  );
}
