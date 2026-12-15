import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { formatNumber } from '@/core';

const fmt = (v) => formatNumber(v, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

/** Map a ledger row's source document to a route so the reference is clickable. */
export const sourceLink = (record) => {
  if (record.grn)
    return {
      label: `GRN ${record.grn_no || ''}`,
      href: `/inventory-management/manage-meterials-received/${record.grn}`,
      variant: 'primary',
    };
  if (record.material_issue)
    return {
      label: `Issue ${record.material_issue_no || ''}`,
      href: `/inventory-management/material-issue/${record.material_issue}`,
      variant: 'danger',
    };
  if (record.stock_transfer)
    return {
      label: `Transfer ${record.stock_transfer_no || ''}`,
      href: `/inventory-management/stock-transfer/${record.stock_transfer}`,
      variant: 'info',
    };
  if (record.stock_adjustment)
    return {
      label: `Adjust ${record.stock_adjustment_no || ''}`,
      href: `/inventory-management/stock-adjustment/${record.stock_adjustment}`,
      variant: 'warning',
    };
  if (record.opening_stock)
    return {
      label: `Opening ${record.opening_stock_no || ''}`,
      href: `/inventory-management/opening-stock/${record.opening_stock}`,
      variant: 'secondary',
    };
  return null;
};

export const useStockLedgerReportTableConfig = () => {
  const itemColumns = useMemo(
    () => [
      {
        key: 'item_name',
        label: 'Item',
        render: (v, r) => (
          <div>
            <div className="fw-semibold text-dark">{v}</div>
            <div className="text-muted font-monospace fs-12">
              {r.item_sku} · {r.item_category || 'Uncategorized'}
            </div>
          </div>
        ),
      },
      {
        key: 'stock_status',
        label: 'Status',
        align: 'center',
        render: (v) => (
          <Badge bg={v === 'AVAILABLE' ? 'success' : v === 'QUARANTINE' ? 'warning' : 'danger'}>
            {v}
          </Badge>
        ),
      },
      {
        key: 'quantity',
        label: 'On Hand',
        align: 'end',
        render: (v) => <span className="font-monospace">{fmt(v)}</span>,
      },
      {
        key: 'total_value',
        label: 'Value',
        align: 'end',
        render: (v, r) => (
          <div className="text-end">
            <div className="font-monospace fw-bold text-dark">{fmt(v)}</div>
            <div className="text-muted font-monospace fs-12">Avg {fmt(r.average_unit_cost)}</div>
          </div>
        ),
      },
    ],
    []
  );

  const ledgerColumns = useMemo(
    () => [
      {
        key: 'date',
        label: 'Date & Movement',
        render: (v, r) => (
          <div style={{ minWidth: 150 }}>
            <div className="font-monospace fw-semibold fs-12 text-dark">
              {v ? new Date(v).toLocaleDateString('en-GB') : '—'}
            </div>
            <Badge bg="light" className="text-dark border fw-semibold fs-10 mt-1">
              {r.movement_type_display || r.movement_type}
            </Badge>
            {r.is_reversal && (
              <Badge bg="soft-danger" className="text-danger ms-1 fs-10">
                REV
              </Badge>
            )}
          </div>
        ),
      },
      {
        key: 'quantity_in',
        label: 'In / Out',
        align: 'end',
        render: (v, r) => {
          const isIn = Number(r.quantity_in) > 0;
          return (
            <div className={`font-monospace fw-bold ${isIn ? 'text-success' : 'text-danger'}`}>
              {isIn ? `+${fmt(r.quantity_in)}` : `-${fmt(r.quantity_out)}`}
              <div className="text-muted fs-11">@ {fmt(r.unit_cost)}</div>
            </div>
          );
        },
      },
      {
        key: 'running_quantity',
        label: 'Running Balance',
        align: 'end',
        render: (v, r) => (
          <div className="text-end">
            <div className="font-monospace fw-bold text-dark">Qty {fmt(v)}</div>
            <div className="text-muted font-monospace fs-11">Val {fmt(r.running_value)}</div>
          </div>
        ),
      },
      {
        key: 'source',
        label: 'Source',
        render: (v, r) => {
          const s = sourceLink(r);
          if (!s && !r.grn_no) return <span className="text-muted">—</span>;
          return s ? (
            <a
              href={s.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`badge bg-soft-${s.variant} text-${s.variant} text-decoration-none`}
            >
              {s.label}
            </a>
          ) : (
            <Badge bg="soft-primary" className="text-primary">
              {r.grn_no}
            </Badge>
          );
        },
      },
    ],
    []
  );

  return { itemColumns, ledgerColumns };
};

export default useStockLedgerReportTableConfig;
