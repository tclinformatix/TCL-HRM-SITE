import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { formatNumber } from '@/core';

const fmt = (v) => formatNumber(v, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

export const useValuationReportTableConfig = () => {
  const warehouseColumns = useMemo(
    () => [
      {
        key: 'warehouse_name',
        label: 'Warehouse',
        render: (v) => <span className="fw-semibold text-dark">{v || '—'}</span>,
      },
      {
        key: 'value',
        label: 'Value',
        align: 'end',
        render: (v) => <span className="font-monospace fw-bold text-dark">{fmt(v)}</span>,
      },
    ],
    []
  );

  const itemColumns = useMemo(
    () => [
      {
        key: 'item_name',
        label: 'Item',
        render: (v, r) => (
          <div>
            <div className="fw-semibold text-dark">{v}</div>
            <div className="text-muted font-monospace fs-12">{r.item_sku}</div>
          </div>
        ),
      },
      {
        key: 'warehouse_name',
        label: 'Warehouse',
        render: (v) => <span className="text-muted">{v || '—'}</span>,
      },
      {
        key: 'stock_status_val',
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
        label: 'Qty',
        align: 'end',
        render: (v) => <span className="font-monospace">{fmt(v)}</span>,
      },
      {
        key: 'value',
        label: 'Value',
        align: 'end',
        render: (v) => <span className="font-monospace fw-bold text-dark">{fmt(v)}</span>,
      },
    ],
    []
  );

  return { warehouseColumns, itemColumns };
};

export default useValuationReportTableConfig;
