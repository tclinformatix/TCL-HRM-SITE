import { useMemo } from 'react';
import { StatusBadge } from '@/core';
import formatDate from '@/utils/formatDate';

export const useBatchTableConfig = ({ hideItemColumn = false } = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'batch_number',
        label: 'Batch Number',
        width: 160,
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
                  {record.item_sku ? (
                    <span className="fw-semibold text-dark d-block font-monospace fs-12">
                      {record.item_sku}
                    </span>
                  ) : null}
                  <span className="text-muted fs-12">{record.item_name || value || '—'}</span>
                </div>
              ),
            },
          ]
        : []),
      {
        key: 'manufacture_date',
        label: 'Manufacture Date',
        align: 'center',
        width: 150,
        render: (value) => (
          <span className="text-dark font-monospace fs-12">
            {value ? formatDate(value) : '—'}
          </span>
        ),
      },
      {
        key: 'expiry_date',
        label: 'Expiry Date',
        align: 'center',
        width: 150,
        render: (value) => (
          <span className="text-dark font-monospace fs-12">
            {value ? formatDate(value) : '—'}
          </span>
        ),
      },
      {
        key: 'is_active',
        label: 'Status',
        align: 'center',
        width: 110,
        render: (value) => <StatusBadge value={value ? 'Active' : 'Inactive'} />,
      },
    ],
    [hideItemColumn]
  );

  return { columns };
};

export default useBatchTableConfig;
