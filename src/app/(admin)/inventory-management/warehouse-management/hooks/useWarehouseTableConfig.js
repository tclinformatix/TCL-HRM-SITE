import { useMemo } from 'react';
import {
  defineColumn,
  makeBadgeColumn,
  makeStatusColumn,
} from '@/core';
import CopyButton from '@/components/ui/CopyButton';

export const useWarehouseTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'code',
        label: 'Warehouse Code',
        width: 120,
        copyable: true,
        render: (_, record) => (
          <div
            className="text-wrap text-secondary font-monospace fs-13 fw-semibold"
            style={{ whiteSpace: 'normal', minWidth: '100px' }}
          >
            {record.code || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'name',
        label: 'Warehouse Name',
        underlineOnHover: true,
        width: 180,
        render: (value) => (
          <div
            className="text-wrap fw-semibold text-dark fs-13"
            style={{ whiteSpace: 'normal', minWidth: '180px' }}
          >
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'warehouse_type_display',
        label: 'Warehouse Type',
        width: 140,
        render: (value, row) => (
          <div
            className="text-wrap text-muted"
            style={{ whiteSpace: 'normal', minWidth: '140px' }}
          >
            {value || row.warehouse_type || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'project_name',
        label: 'Project',
        width: 180,
        render: (value, record) => (
          <div className="d-flex flex-column" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
            <span className="text-dark fw-medium d-block text-wrap">{value || ''}</span>
            <small className="text-muted d-flex align-items-center gap-1 justify-content-between">
              {record.project_code || '—'}
              {record.project_code && (
                <CopyButton text={String(record.project_code)} label="Project Code" />
              )}
            </small>
          </div>
        ),
      }),
      defineColumn({
        key: 'cost_center_name',
        label: 'Cost Center',
        width: 170,
        render: (value) => (
          <div
            className="text-wrap text-muted"
            style={{ whiteSpace: 'normal', minWidth: '160px' }}
          >
            {value || '—'}
          </div>
        ),
      }),
      defineColumn({
        key: 'address',
        label: 'Address',
        width: 180,
        render: (value) => (
          <div
            className="text-wrap text-muted"
            style={{ whiteSpace: 'normal', minWidth: '160px' }}
          >
            {value || '—'}
          </div>
        ),
      }),
      makeBadgeColumn({
        key: 'bin_count',
        label: 'Bins',
        align: 'center',
        width: 90,
        variant: 'light',
        badgeClassName: 'text-dark border font-monospace',
        getValue: (row) => row?.bin_count ?? 0,
      }),
      makeStatusColumn({
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 90,
        displayKey: null,
        getValue: (row) => (row?.is_active ? 'Active' : 'Inactive'),
      }),
    ],
    []
  );

  return { columns };
};

export default useWarehouseTableConfig;
