import { useMemo } from 'react';
import { StatusBadge, defineColumn, makeTextColumn } from '@/core';
import {
  QUOTATION_STATUSES,
  labelOf,
  money,
} from '@/components/sales/salesHelpers';

export function useQuotationTableConfig() {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'display_no',
        label: 'Quotation',
        width: 190,
        render: (v) => <span className="font-monospace">{v}</span>,
      }),
      defineColumn({
        key: 'customer_name',
        label: 'Customer',
        width: 230,
        underlineOnHover: true,
      }),
      makeTextColumn({
        key: 'document_date',
        label: 'Date',
        width: 110,
      }),
      defineColumn({
        key: 'valid_until',
        label: 'Valid Until',
        width: 120,
        render: (v, r) => (
          <span className={r?.is_expired ? 'text-danger' : ''}>{v || '—'}</span>
        ),
      }),
      makeTextColumn({
        key: 'salesperson_name',
        label: 'Salesperson',
        width: 150,
      }),
      defineColumn({
        key: 'grand_total',
        label: 'Total',
        width: 140,
        align: 'end',
        render: (v) => <span className="font-monospace">{money(v)}</span>,
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        width: 150,
        align: 'center',
        render: (v) => (
          <StatusBadge
            value={v}
            status_display={labelOf(QUOTATION_STATUSES, v)}
          />
        ),
      }),
    ],
    []
  );

  return { columns };
}

export default useQuotationTableConfig;
