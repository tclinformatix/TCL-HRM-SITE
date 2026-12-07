import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import {
  StatusBadge,
  defineColumn,
  makeCodeColumn,
  makeCurrencyColumn,
  makeDateColumn,
  makeTextColumn,
} from '@/core';
import { ADJUSTMENT_STATUS_COLORS } from '../utils/vendorAdjustmentApi';

export function useVendorAdjustmentTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'adjustment_no',
        label: 'Adjustment No',
        width: 190,
        copyable: true,
        underlineOnHover: true,
        render: (value, row) => (
          <span className="fw-semibold font-monospace">
            {value || '—'}
            {row?.is_system_suggested && (
              <Badge bg="info" className="ms-1">
                Suggested
              </Badge>
            )}
          </span>
        ),
      }),
      makeTextColumn({
        key: 'supplier_name',
        label: 'Supplier',
        width: 210,
      }),
      makeDateColumn({
        key: 'adjustment_date',
        label: 'Date',
        width: 130,
      }),
      makeCurrencyColumn({
        key: 'total_amount',
        label: 'Credit used',
        width: 145,
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        align: 'center',
        width: 135,
        render: (value, row) => (
          <StatusBadge
            value={value}
            status_display={row?.status_display}
            variant={ADJUSTMENT_STATUS_COLORS[value]}
          />
        ),
      }),
    ],
    []
  );

  return { columns };
}

export default useVendorAdjustmentTableConfig;
