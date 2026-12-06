import { useMemo } from 'react';
import { AppBadge, StatusBadge, smartHumanizeLabel } from '@/core';

export const useSerialTableConfig = ({ hideItemColumn = false } = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'serial_no',
        label: 'Serial Number',
        width: 220,
        render: (value) => (
          <div className="fw-semibold text-dark fs-13 font-monospace">{value || '—'}</div>
        ),
      },
      ...(!hideItemColumn
        ? [
            {
              key: 'item_name',
              label: 'Item',
              width: 240,
              render: (value, record) => (
                <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '200px' }}>
                  {record.item_code || record.item_sku ? (
                    <span className="fw-semibold text-dark d-block font-monospace fs-12">
                      {record.item_code || record.item_sku}
                    </span>
                  ) : null}
                  <span className="text-muted fs-12">{record.item_name || value || '—'}</span>
                </div>
              ),
            },
          ]
        : []),
      {
        key: 'status',
        label: 'Status',
        width: 150,
        render: (value, record) => (
          <AppBadge variant="info" size="sm" className="font-monospace">
            {record.status_display || (value ? smartHumanizeLabel(String(value)) : '—')}
          </AppBadge>
        ),
      },
      {
        key: 'is_active',
        label: 'Active State',
        align: 'center',
        width: 120,
        render: (value) => <StatusBadge value={value ? 'Active' : 'Inactive'} />,
      },
    ],
    [hideItemColumn]
  );

  return { columns };
};

export default useSerialTableConfig;
