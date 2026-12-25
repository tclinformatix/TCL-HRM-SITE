import { useMemo } from 'react';
import {
  IconifyIcon,
  defineColumn,
  makeBadgeColumn,
  makeTextColumn,
} from '@/core';

export const useItemSupplierTableConfig = ({
  canUpdate = false,
  onTogglePreferred,
} = {}) => {
  const columns = useMemo(
    () => [
      defineColumn({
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
      }),
      makeTextColumn({
        key: 'supplier_name',
        label: 'Supplier Name',
        weight: 'semibold',
        tone: 'emphasis',
        width: 240,
      }),
      makeTextColumn({
        key: 'supplier_sku',
        label: 'Supplier SKU',
        tone: 'muted',
        size: '12',
        width: 150,
        className: 'text-start font-monospace',
      }),
      defineColumn({
        key: 'last_purchase_price',
        label: 'Last Purchase Price',
        width: 150,
        align: 'right',
        render: (value) => (
          <span className="font-monospace text-dark fs-12">
            {value ? Number(value).toFixed(2) : '—'}
          </span>
        ),
      }),
      makeBadgeColumn({
        key: 'lead_time_days',
        label: 'Lead Time (Days)',
        width: 130,
        align: 'center',
        variant: 'light',
        badgeClassName: 'text-dark border font-monospace',
      }),
    ],
    [canUpdate, onTogglePreferred]
  );

  return { columns };
};

export default useItemSupplierTableConfig;
