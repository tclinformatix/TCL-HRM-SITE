import { useMemo } from 'react';
import { AppBadge, StatusBadge } from '@/core';
import CopyButton from '@/components/ui/CopyButton';

export const useWarehouseTableConfig = () => {
  const columns = useMemo(
    () => [
      {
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
      },
      {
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
      },
      {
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
      },
      {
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
      },
      {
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
      },
      {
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
      },
      {
        key: 'bin_count',
        label: 'Bins',
        align: 'center',
        width: 90,
        render: (value) => (
          <AppBadge variant="light" size="sm" className="text-dark border font-monospace">
            {value ?? 0}
          </AppBadge>
        ),
      },
      {
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 90,
        render: (value) => <StatusBadge value={value ? 'Active' : 'Inactive'} />,
      },
    ],
    []
  );

  return { columns };
};

export default useWarehouseTableConfig;
