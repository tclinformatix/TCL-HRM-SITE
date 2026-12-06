'use client';

import { useCallback, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  AppButton,
  CrudSubTable,
  CrudTabs,
  FEATURE_KEYS,
  showToast,
  useFeaturePermissions,
} from '@/core';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import { assetWorkLogApi } from '../../asset-work-log/utils/assetWorkLogApi';
import { useAssetWorkLogTableConfig } from '../../asset-work-log/hooks/useAssetWorkLogTableConfig';
import AssetWorkLogModal from '../../asset-work-log/modals/AssetWorkLogModal';
import { assetMeterReadingApi } from '../../asset-meter-reading/utils/assetMeterReadingApi';
import { useAssetMeterReadingTableConfig } from '../../asset-meter-reading/hooks/useAssetMeterReadingTableConfig';
import AssetMeterReadingModal from '../../asset-meter-reading/modals/AssetMeterReadingModal';
import { assetFuelLogApi } from '../../asset-fuel-log/utils/assetFuelLogApi';
import { useAssetFuelLogTableConfig } from '../../asset-fuel-log/hooks/useAssetFuelLogTableConfig';
import AssetFuelLogModal from '../../asset-fuel-log/modals/AssetFuelLogModal';
import { assetMaintenancePlanApi } from '../../asset-maintenance-plan/utils/assetMaintenancePlanApi';
import { useAssetMaintenancePlanTableConfig } from '../../asset-maintenance-plan/hooks/useAssetMaintenancePlanTableConfig';
import AssetMaintenancePlanModal from '../../asset-maintenance-plan/modals/AssetMaintenancePlanModal';

function AssetLogSubTable({
  tableKey,
  title,
  titleIcon,
  queryKey,
  api,
  featureKey,
  detailBasePath,
  columns,
  asset,
  CreateModal,
  createLabel,
  searchPlaceholder,
  emptyText,
  checkCanDelete = false,
  modelName,
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { can } = useFeaturePermissions(featureKey);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [historyTarget, setHistoryTarget] = useState(null);

  const companyId = asset?.company;
  const assetId = asset?.id;
  const assetLabel = asset?.name
    ? `${asset.name}${asset.asset_code ? ` (${asset.asset_code})` : ''}`
    : asset?.asset_code || `Asset #${assetId}`;

  const { data, isLoading } = useQuery({
    queryKey: [queryKey, companyId, assetId, page, pageSize, search],
    queryFn: () =>
      api.get({
        company_id: companyId,
        asset_id: assetId,
        page,
        page_size: pageSize,
        search,
      }),
    enabled: Boolean(companyId && assetId && can.view),
    staleTime: 30 * 1000,
  });

  const refresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: [queryKey] });
  }, [queryClient, queryKey]);

  const handleCreate = useCallback(
    async (payload) => {
      setSubmitting(true);
      try {
        await api.create(payload);
        showToast(`${modelName} created successfully.`, 'success');
        setShowCreate(false);
        refresh();
      } catch (err) {
        showToast(err.message || `Failed to create ${modelName.toLowerCase()}.`, 'danger');
      } finally {
        setSubmitting(false);
      }
    },
    [api, modelName, refresh]
  );

  const handleConfirmDelete = useCallback(async () => {
    if (!deleteTarget?.id) return;
    setDeleting(true);
    try {
      await api.delete(deleteTarget.id);
      showToast(`${modelName} deleted successfully.`, 'success');
      setDeleteTarget(null);
      refresh();
    } catch (err) {
      showToast(err.message || `Failed to delete ${modelName.toLowerCase()}.`, 'danger');
    } finally {
      setDeleting(false);
    }
  }, [api, deleteTarget, modelName, refresh]);

  const rowActions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'primary',
        hidden: () => !can.view,
        onClick: (row) => router.push(`${detailBasePath}/${row.id}?company=${companyId}`),
      },
      {
        key: 'history',
        label: 'Audit History',
        icon: 'solar:history-broken',
        variant: 'secondary',
        hidden: () => !can.auditView,
        onClick: (row) => setHistoryTarget(row),
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'danger',
        hidden: (row) =>
          !can.delete || (checkCanDelete && row?.can_delete !== true),
        onClick: (row) => setDeleteTarget(row),
      },
    ],
    [can.view, can.auditView, can.delete, checkCanDelete, detailBasePath, companyId, router]
  );

  return (
    <>
      <CrudSubTable
        tableKey={tableKey}
        title={title}
        titleIcon={titleIcon}
        data={data?.results || []}
        totalCount={data?.count ?? 0}
        columns={columns}
        loading={isLoading}
        searchable
        searchPlaceholder={searchPlaceholder}
        serverPagination
        syncUrl={false}
        defaultPageSize={10}
        onPageChange={setPage}
        onPageSizeChange={(size) => {
          setPageSize(size);
          setPage(1);
        }}
        onSearchChange={(term) => {
          setSearch(term);
          setPage(1);
        }}
        headerActions={
          can.create ? (
            <AppButton
              variant="soft-primary"
              size="sm"
              icon="solar:add-circle-broken"
              onClick={() => setShowCreate(true)}
            >
              {createLabel}
            </AppButton>
          ) : null
        }
        rowActions={rowActions}
        emptyText={emptyText}
        colProps={false}
        className="border-0 shadow-none mb-0"
      />

      <CreateModal
        show={showCreate}
        onHide={() => setShowCreate(false)}
        companyId={companyId}
        lockedAssetId={String(assetId || '')}
        lockedAssetLabel={assetLabel}
        onSubmit={handleCreate}
        submitting={submitting}
      />

      <ActionConfirmModal
        show={Boolean(deleteTarget)}
        onHide={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message={`Are you sure you want to delete this ${modelName.toLowerCase()}?`}
        itemName={deleteTarget?.name || deleteTarget?.asset_code || `#${deleteTarget?.id ?? ''}`}
        submitting={deleting}
      />

      {historyTarget && (
        <RecordHistoryModal
          show={Boolean(historyTarget)}
          onHide={() => setHistoryTarget(null)}
          fetchData={() => api.getHistory(historyTarget.id)}
          modelName={modelName}
        />
      )}
    </>
  );
}

export default function AssetLogsTabs({ asset }) {
  const { columns: workLogColumns } = useAssetWorkLogTableConfig();
  const { columns: meterColumns } = useAssetMeterReadingTableConfig();
  const { columns: fuelColumns } = useAssetFuelLogTableConfig();
  const { columns: maintColumns } = useAssetMaintenancePlanTableConfig();

  const { can: workCan } = useFeaturePermissions(FEATURE_KEYS.ASSET_WORK_LOG);
  const { can: meterCan } = useFeaturePermissions(FEATURE_KEYS.ASSET_METER_READING);
  const { can: fuelCan } = useFeaturePermissions(FEATURE_KEYS.ASSET_FUEL_LOG);
  const { can: maintCan } = useFeaturePermissions(FEATURE_KEYS.ASSET_MAINTENANCE_PLAN);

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
            <AssetLogSubTable
              tableKey="asset_detail_work_logs"
              title="Asset Work Logs"
              titleIcon="solar:clipboard-list-broken"
              queryKey="erp-asset-detail-work-logs"
              api={assetWorkLogApi}
              featureKey={FEATURE_KEYS.ASSET_WORK_LOG}
              detailBasePath="/asset-management/asset-work-log"
              columns={workLogColumns}
              asset={asset}
              CreateModal={AssetWorkLogModal}
              createLabel="Create Work Log"
              searchPlaceholder="Search project, operator…"
              emptyText="No Work Logs Found."
              modelName="Asset Work Log"
            />
          )}

          {activeTab === 'meter-readings' && (
            <AssetLogSubTable
              tableKey="asset_detail_meter_readings"
              title="Meter Readings"
              titleIcon="solar:settings-broken"
              queryKey="erp-asset-detail-meter-readings"
              api={assetMeterReadingApi}
              featureKey={FEATURE_KEYS.ASSET_METER_READING}
              detailBasePath="/asset-management/asset-meter-reading"
              columns={meterColumns}
              asset={asset}
              CreateModal={AssetMeterReadingModal}
              createLabel="Create Reading"
              searchPlaceholder="Search meter type…"
              emptyText="No Meter Readings Found."
              checkCanDelete
              modelName="Asset Meter Reading"
            />
          )}

          {activeTab === 'fuel-logs' && (
            <AssetLogSubTable
              tableKey="asset_detail_fuel_logs"
              title="Fuel Logs"
              titleIcon="solar:gas-station-broken"
              queryKey="erp-asset-detail-fuel-logs"
              api={assetFuelLogApi}
              featureKey={FEATURE_KEYS.ASSET_FUEL_LOG}
              detailBasePath="/asset-management/asset-fuel-log"
              columns={fuelColumns}
              asset={asset}
              CreateModal={AssetFuelLogModal}
              createLabel="Create Fuel Log"
              searchPlaceholder="Search slip no, fuel type…"
              emptyText="No Fuel Logs Found."
              checkCanDelete
              modelName="Asset Fuel Log"
            />
          )}

          {activeTab === 'maintenance-plans' && (
            <AssetLogSubTable
              tableKey="asset_detail_maintenance_plans"
              title="Maintenance Plans"
              titleIcon="solar:calendar-date-broken"
              queryKey="erp-asset-detail-maintenance-plans"
              api={assetMaintenancePlanApi}
              featureKey={FEATURE_KEYS.ASSET_MAINTENANCE_PLAN}
              detailBasePath="/asset-management/asset-maintenance-plan"
              columns={maintColumns}
              asset={asset}
              CreateModal={AssetMaintenancePlanModal}
              createLabel="Create Plan"
              searchPlaceholder="Search plan name…"
              emptyText="No Maintenance Plans Found."
              modelName="Asset Maintenance Plan"
            />
          )}
        </>
      )}
    </CrudTabs>
  );
}
