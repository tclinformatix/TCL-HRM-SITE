import { useMemo } from 'react';
import {
  StatusBadge,
  defineColumn,
  makeCodeColumn,
  makeCurrencyColumn,
  makeTextColumn,
} from '@/core';
import { MATCH_COLORS, STATUS_COLORS } from '../utils/helper';

export function useVendorBillTableConfig() {
  const columns = useMemo(
    () => [
      makeCodeColumn({
        key: 'bill_no',
        label: 'Bill No',
        width: 170,
        underlineOnHover: true,
        copyable: true,
        tone: 'secondary',
      }),
      makeCodeColumn({
        key: 'supplier_invoice_no',
        label: 'Invoice No',
        width: 150,
        copyable: true,
      }),
      makeTextColumn({
        key: 'supplier_name',
        label: 'Supplier',
        width: 190,
        weight: 'medium',
      }),
      makeCodeColumn({
        key: 'po_no',
        label: 'PO No',
        width: 140,
        copyable: true,
      }),
      makeCurrencyColumn({
        key: 'total_payable',
        label: 'Payable',
        width: 135,
      }),
      defineColumn({
        key: 'match_status',
        label: 'Match Status',
        align: 'center',
        width: 135,
        render: (value, row) => (
          <StatusBadge
            value={value}
            status_display={row?.match_status_display}
            variant={MATCH_COLORS[value]}
          />
        ),
      }),
      defineColumn({
        key: 'status',
        label: 'Status',
        align: 'center',
        width: 130,
        render: (value, row) => (
          <StatusBadge
            value={value}
            status_display={row?.status_display}
            variant={STATUS_COLORS[value]}
          />
        ),
      }),
    ],
    []
  );

  return { columns };
}

export default useVendorBillTableConfig;
