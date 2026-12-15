import { useMemo } from 'react';
import Link from 'next/link';
import { Badge } from 'react-bootstrap';
import {
  StatusBadge,
  defineColumn,
  formatAmount as fmt,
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

export function useVendorAdjustmentLinesTableConfig({ company } = {}) {
  const columns = useMemo(
    () => [
      {
        key: 'sequence',
        label: '#',
        width: 55,
        render: (val) => (
          <span className="text-muted small font-monospace">{val ?? '—'}</span>
        ),
      },
      {
        key: 'advance_no',
        label: 'Advance / credit',
        render: (_, l) => (
          <div>
            <div className="fw-semibold">{l.advance_no}</div>
            <Badge bg="light" text="dark">
              {l.advance_kind === 'AP_CREDIT' ? 'AP credit' : 'Advance'}
            </Badge>
          </div>
        ),
      },
      {
        key: 'bill_no',
        label: 'Bill',
        render: (_, l) => (
          <div>
            <div className="fw-semibold">
              {l.vendor_bill ? (
                <Link
                  href={`/procurement-management/vendor-bill/${l.vendor_bill}${
                    company ? `?company_id=${company}` : ''
                  }`}
                  className="text-primary text-decoration-none font-monospace"
                >
                  {l.bill_no}
                </Link>
              ) : (
                l.bill_no
              )}
            </div>
            <div className="small text-muted">
              Inv {l.supplier_invoice_no}
              {l.po_no ? ` · PO ${l.po_no}` : ''}
            </div>
          </div>
        ),
      },
      {
        key: 'amount',
        label: 'Used',
        align: 'end',
        width: 140,
        render: (val) => <span className="font-monospace">{fmt(val)}</span>,
      },
      {
        key: 'ait_released',
        label: 'AIT released',
        align: 'end',
        width: 140,
        render: (val) => <span className="font-monospace">{fmt(val)}</span>,
      },
      {
        key: 'ap_settled',
        label: 'AP settled',
        align: 'end',
        width: 140,
        render: (val) => (
          <span className="font-monospace fw-semibold">{fmt(val)}</span>
        ),
      },
    ],
    [company]
  );

  return { columns };
}

export default useVendorAdjustmentTableConfig;
