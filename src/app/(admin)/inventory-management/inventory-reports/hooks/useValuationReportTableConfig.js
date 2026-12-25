import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import {
  defineColumn,
  formatNumber,
  makeItemColumn,
  makeTextColumn,
} from '@/core';

const fmt = (v) => formatNumber(v, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

export const useValuationReportTableConfig = () => {
  const warehouseColumns = useMemo(
    () => [
      makeTextColumn({
        key: 'warehouse_name',
        label: 'Warehouse',
        weight: 'semibold',
        tone: 'emphasis',
      }),
      defineColumn({
        key: 'value',
        label: 'Value',
        align: 'end',
        render: (v) => <span className="font-monospace fw-bold text-dark">{fmt(v)}</span>,
      }),
    ],
    []
  );

  const itemColumns = useMemo(
    () => [
      makeItemColumn({
        key: 'item_name',
        label: 'Item',
        codeKey: 'item_sku',
      }),
      makeTextColumn({
        key: 'warehouse_name',
        label: 'Warehouse',
        tone: 'muted',
      }),
      defineColumn({
        key: 'stock_status_val',
        label: 'Status',
        align: 'center',
        render: (v) => (
          <Badge bg={v === 'AVAILABLE' ? 'success' : v === 'QUARANTINE' ? 'warning' : 'danger'}>
            {v}
          </Badge>
        ),
      }),
      defineColumn({
        key: 'quantity',
        label: 'Qty',
        align: 'end',
        render: (v) => <span className="font-monospace">{fmt(v)}</span>,
      }),
      defineColumn({
        key: 'value',
        label: 'Value',
        align: 'end',
        render: (v) => <span className="font-monospace fw-bold text-dark">{fmt(v)}</span>,
      }),
    ],
    []
  );

  return { warehouseColumns, itemColumns };
};

export default useValuationReportTableConfig;
