import { useMemo } from 'react';
import { AppBadge, IconifyIcon } from '@/core';

export const useItemSupplierTableConfig = ({
  canUpdate = false,
  onTogglePreferred,
} = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'is_preferred',
        label: 'Preferred',
        width: 80,
        align: 'center',
        render: (value, record) => (
          <div
            onClick={(e) => {
              e.stopPropagation();
              if (canUpdate) onTogglePreferred?.(record);
            }}
            style={{ cursor: canUpdate ? 'pointer' : 'default' }}
            title={canUpdate ? 'Set as preferred supplier' : undefined}
          >
            <IconifyIcon
              icon={value ? 'solar:star-bold' : 'solar:star-broken'}
              className={`fs-18 ${value ? 'text-warning' : 'text-muted'}`}
            />
          </div>
        ),
      },
      {
        key: 'supplier_name',
        label: 'Supplier Name',
        width: 240,
        render: (value) => <div className="fw-semibold text-dark fs-13">{value || '—'}</div>,
      },
      {
        key: 'supplier_sku',
        label: 'Supplier SKU',
        width: 150,
        render: (value) => <span className="font-monospace text-muted fs-12">{value || '—'}</span>,
      },
      {
        key: 'last_purchase_price',
        label: 'Last Purchase Price',
        width: 150,
        align: 'right',
        render: (value) => (
          <span className="font-monospace text-dark fs-12">
            {value ? Number(value).toFixed(2) : '—'}
          </span>
        ),
      },
      {
        key: 'lead_time_days',
        label: 'Lead Time (Days)',
        width: 130,
        align: 'center',
        render: (value) => (
          <AppBadge variant="light" size="sm" className="text-dark border font-monospace">
            {value !== null && value !== undefined ? value : '—'}
          </AppBadge>
        ),
      },
    ],
    [canUpdate, onTogglePreferred]
  );

  return { columns };
};

export default useItemSupplierTableConfig;
