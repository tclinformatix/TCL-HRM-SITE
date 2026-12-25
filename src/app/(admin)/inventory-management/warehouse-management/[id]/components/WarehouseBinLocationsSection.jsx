'use client';

import { useCallback, useMemo, useState } from 'react';
import {
  CrudTabTable,
  FEATURE_KEYS,
  UniversalSearchableDropdown,
  useFeaturePermissions,
  useModal,
} from '@/core';
import ExportButtons from '@/components/ui/ExportButtons';
import { WAREHOUSE_BIN_LOCATIONS_TAB } from '../../config/module.config';
import { buildBinLocationFormConfig } from '../../config/form.config';
import { binLocationApi } from '../../utils/binLocationApi';
import { useBinLocationTableConfig } from '../../hooks/useBinLocationTableConfig';
import BinLocationDetailModal from './BinLocationDetailModal';

const STATUS_OPTIONS = [
  { value: 'true', label: 'Active' },
  { value: 'false', label: 'Inactive' },
];

const WarehouseBinLocationsSection = ({
  warehouseId,
  companyId,
  warehouseCode = '',
  warehouseName = '',
}) => {
  const [status, setStatus] = useState('');
  const [selectedBinId, setSelectedBinId] = useState(null);
  const detailModal = useModal();

  const { can: reportsCan } = useFeaturePermissions(FEATURE_KEYS.INVENTORY_REPORTS, ['export']);
  const { columns } = useBinLocationTableConfig();

  const parentRecord = useMemo(
    () => ({ id: warehouseId, company: companyId, company_id: companyId }),
    [warehouseId, companyId]
  );

  const warehouseLabel = warehouseName
    ? `${warehouseCode ? `${warehouseCode} — ` : ''}${warehouseName}`
    : warehouseCode || '';

  const formConfig = useMemo(
    () =>
      buildBinLocationFormConfig({
        defaultWarehouseId: String(warehouseId || ''),
        warehouseLabel,
      }),
    [warehouseId, warehouseLabel]
  );

  const tabApi = useMemo(
    () => ({
      ...binLocationApi,
      create: ({ warehouse_id, ...body }) =>
        binLocationApi.create({
          ...body,
          warehouse: Number(body.warehouse || warehouse_id || warehouseId),
        }),
    }),
    [warehouseId]
  );

  const openBinDetail = useCallback(
    (row) => {
      if (!row?.id) return;
      setSelectedBinId(row.id);
      detailModal.show();
    },
    [detailModal]
  );

  const rowActions = useMemo(
    () => (baseActions) => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        permission: 'view',
        onClick: openBinDetail,
      },
      ...baseActions.filter((a) => a.key !== 'view'),
    ],
    [openBinDetail]
  );

  const filterParams = useMemo(
    () => ({ is_active: status || undefined }),
    [status]
  );

  const extraFilters = (
    <div style={{ width: 150 }}>
      <UniversalSearchableDropdown
        options={STATUS_OPTIONS}
        value={status}
        onChange={(e) => setStatus(e.target.value)}
        placeholder="All Statuses"
        showIcon={false}
        size="md"
        searchable={false}
      />
    </div>
  );

  return (
    <>
      <CrudTabTable
        config={WAREHOUSE_BIN_LOCATIONS_TAB}
        api={tabApi}
        parentRecord={parentRecord}
        columns={columns}
        formConfig={formConfig}
        filterParams={filterParams}
        extraFilters={extraFilters}
        rowActions={rowActions}
        onRowClick={openBinDetail}
        headerActions={() => (
          <ExportButtons
            slug="bin"
            companyId={companyId}
            filters={{ warehouse_id: warehouseId }}
            canExport={Boolean(reportsCan?.export)}
            disabled={!companyId || !warehouseId}
          />
        )}
        colProps={false}
      />

      <BinLocationDetailModal
        show={detailModal.open}
        onHide={() => {
          detailModal.hide();
          setSelectedBinId(null);
        }}
        binId={selectedBinId}
      />
    </>
  );
};

export default WarehouseBinLocationsSection;
