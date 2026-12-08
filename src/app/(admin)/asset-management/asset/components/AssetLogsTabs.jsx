'use client';

import { useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { CrudTabs, CrudTabTable, FEATURE_KEYS, useFeaturePermissions } from '@/core';
import {
  ASSET_FUEL_LOGS_TAB,
  ASSET_MAINTENANCE_PLANS_TAB,
  ASSET_METER_READINGS_TAB,
  ASSET_WORK_LOGS_TAB,
} from '../config/module.config';
import { assetWorkLogApi } from '../../asset-work-log/utils/assetWorkLogApi';
import { useAssetWorkLogTableConfig } from '../../asset-work-log/hooks/useAssetWorkLogTableConfig';
import AssetWorkLogModal from '../../asset-work-log/modals/AssetWorkLogModal';
import { assetMeterReadingApi } from '../../asset-meter-reading/utils/assetMeterReadingApi';
import { useAssetMeterReadingTableConfig } from '../../asset-meter-reading/hooks/useAssetMeterReadingTableConfig';
import { buildAssetMeterReadingFormConfig } from '../../asset-meter-reading/config/form.config';
import { assetFuelLogApi } from '../../asset-fuel-log/utils/assetFuelLogApi';
import { useAssetFuelLogTableConfig } from '../../asset-fuel-log/hooks/useAssetFuelLogTableConfig';
import { buildAssetFuelLogFormConfig } from '../../asset-fuel-log/config/form.config';
import { assetMaintenancePlanApi } from '../../asset-maintenance-plan/utils/assetMaintenancePlanApi';
import { useAssetMaintenancePlanTableConfig } from '../../asset-maintenance-plan/hooks/useAssetMaintenancePlanTableConfig';
import { buildAssetMaintenancePlanFormConfig } from '../../asset-maintenance-plan/config/form.config';

export default function AssetLogsTabs({ asset }) {
  const router = useRouter();
  const { columns: workLogColumns } = useAssetWorkLogTableConfig();
  const { columns: meterColumns } = useAssetMeterReadingTableConfig();
  const { columns: fuelColumns } = useAssetFuelLogTableConfig();
  const { columns: maintColumns } = useAssetMaintenancePlanTableConfig();

  const { can: workCan } = useFeaturePermissions(FEATURE_KEYS.ASSET_WORK_LOG);
  const { can: meterCan } = useFeaturePermissions(FEATURE_KEYS.ASSET_METER_READING);
  const { can: fuelCan } = useFeaturePermissions(FEATURE_KEYS.ASSET_FUEL_LOG);
  const { can: maintCan } = useFeaturePermissions(FEATURE_KEYS.ASSET_MAINTENANCE_PLAN);

  const companyId = asset?.company || '';
  const assetId = asset?.id ? String(asset.id) : '';
  const assetLabel = useMemo(
    () =>
      asset?.name
        ? `${asset.name}${asset.asset_code ? ` (${asset.asset_code})` : ''}`
        : asset?.asset_code || `Asset #${assetId}`,
    [asset?.name, asset?.asset_code, assetId]
  );

  const lockedContext = useMemo(
    () => ({
      lockedAssetId: assetId,
      lockedAssetLabel: assetLabel,
      defaultCompanyId: String(companyId || ''),
    }),
    [assetId, assetLabel, companyId]
  );

  const meterFormConfig = useMemo(
    () => buildAssetMeterReadingFormConfig(lockedContext),
    [lockedContext]
  );
  const fuelFormConfig = useMemo(() => buildAssetFuelLogFormConfig(lockedContext), [lockedContext]);
  const maintFormConfig = useMemo(
    () => buildAssetMaintenancePlanFormConfig(lockedContext),
    [lockedContext]
  );

  const buildRowActions = useCallback(
    (detailBasePath, checkCanDelete = false) =>
      (defaultActions) => [
        {
          key: 'view',
          label: 'View Details',
          icon: 'solar:eye-broken',
          variant: 'primary',
          onClick: (row) => router.push(`${detailBasePath}/${row.id}?company=${companyId}`),
        },
        ...defaultActions.map((act) =>
          act.key === 'delete' && checkCanDelete
            ? {
                ...act,
                hidden: (row) => Boolean(act.hidden?.(row)) || row?.can_delete !== true,
              }
            : act
        ),
      ],
    [router, companyId]
  );

  const tabs = useMemo(() => {
    if (!asset) return [];
    const list = [];

    if (asset.requires_work_log && workCan.view) {
      list.push({
        key: 'work-logs',
        label: 'Work Logs',
        icon: 'solar:clipboard-list-broken',
      });
    }
    if (asset.requires_meter_log && meterCan.view) {
      list.push({
        key: 'meter-readings',
        label: 'Meter Readings',
        icon: 'solar:settings-broken',
      });
    }
    if (asset.requires_fuel_log && fuelCan.view) {
      list.push({
        key: 'fuel-logs',
        label: 'Fuel Logs',
        icon: 'solar:gas-station-broken',
      });
    }
    if (maintCan.view) {
      list.push({
        key: 'maintenance-plans',
        label: 'Maintenance Plans',
        icon: 'solar:calendar-date-broken',
      });
    }

    return list;
  }, [asset, workCan.view, meterCan.view, fuelCan.view, maintCan.view]);

  if (!asset || tabs.length === 0) return null;

  return (
    <CrudTabs tabs={tabs} tabKey="log_tab" defaultTab={tabs[0]?.key}>
      {({ activeTab }) => (
        <>
          {activeTab === 'work-logs' && (
            <CrudTabTable
              config={ASSET_WORK_LOGS_TAB}
              api={assetWorkLogApi}
              parentRecord={asset}
              columns={workLogColumns}
              CreateModal={AssetWorkLogModal}
              createModalProps={{
                companyId,
                lockedAssetId: assetId,
                lockedAssetLabel: assetLabel,
              }}
              rowActions={buildRowActions('/asset-management/asset-work-log', false)}
              colProps={false}
              guideId="asset.work_logs"
            />
          )}

          {activeTab === 'meter-readings' && (
            <CrudTabTable
              config={ASSET_METER_READINGS_TAB}
              api={assetMeterReadingApi}
              parentRecord={asset}
              columns={meterColumns}
              formConfig={meterFormConfig}
              rowActions={buildRowActions('/asset-management/asset-meter-reading', true)}
              colProps={false}
              guideId="asset.meter_readings"
            />
          )}

          {activeTab === 'fuel-logs' && (
            <CrudTabTable
              config={ASSET_FUEL_LOGS_TAB}
              api={assetFuelLogApi}
              parentRecord={asset}
              columns={fuelColumns}
              formConfig={fuelFormConfig}
              rowActions={buildRowActions('/asset-management/asset-fuel-log', true)}
              colProps={false}
              guideId="asset.fuel_logs"
            />
          )}

          {activeTab === 'maintenance-plans' && (
            <CrudTabTable
              config={ASSET_MAINTENANCE_PLANS_TAB}
              api={assetMaintenancePlanApi}
              parentRecord={asset}
              columns={maintColumns}
              formConfig={maintFormConfig}
              rowActions={buildRowActions('/asset-management/asset-maintenance-plan', false)}
              colProps={false}
              guideId="asset.maintenance_plans"
            />
          )}
        </>
      )}
    </CrudTabs>
  );
}