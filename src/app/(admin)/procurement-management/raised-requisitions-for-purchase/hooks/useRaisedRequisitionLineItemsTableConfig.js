import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { StatusBadge, defineColumn, formatCurrency } from '@/core';

const getOrderStatusVariant = (statusValue) => {
  if (!statusValue) return 'secondary';
  if (statusValue.includes('PARTIAL')) return 'info';
  if (
    statusValue.includes('FULLY') ||
    (statusValue.includes('ORDERED') && statusValue !== 'NOT_ORDERED')
  ) {
    return 'success';
  }
  return 'secondary';
};

const getReceiveStatusVariant = (statusValue) => {
  if (!statusValue) return 'secondary';
  if (statusValue.includes('PARTIAL')) return 'info';
  if (
    statusValue.includes('FULLY') ||
    (statusValue.includes('RECEIVED') && statusValue !== 'NOT_RECEIVED')
  ) {
    return 'success';
  }
  return 'secondary';
};

export const useRaisedRequisitionLineItemsTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'item_name',
        label: 'Item Name',
        whiteSpace: 'normal',
        render: (_, item) => {
          const itemName =
            item.item_name ||
            item.requisition_item_name ||
            item.item_info?.item_name ||
            '—';
          return (
            <div className="fw-medium text-dark">
              <div>{itemName}</div>
              <div className="d-flex flex-wrap gap-1 align-items-center mt-1">
                {item.item_type_display && (
                  <Badge
                    bg="light"
                    text="dark"
                    className="border fw-normal"
                    style={{ fontSize: '9px', padding: '2px 4px' }}
                  >
                    {item.item_type_display}
                  </Badge>
                )}
                {item.specification && (
                  <span
                    className="text-muted small fw-normal ms-1"
                    style={{ fontSize: '10px' }}
                    title="Specification"
                  >
                    • Spec: {item.specification}
                  </span>
                )}
              </div>
            </div>
          );
        },
      }),
      defineColumn({
        key: 'item_sku',
        label: 'SKU / Code',
        copyable: true,
        render: (_, item) => (
          <span className="font-monospace text-muted">
            {item.item_sku ||
              item.requisition_item_sku ||
              item.item_info?.item_sku ||
              item.item_code ||
              '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'requisition_quantity',
        label: 'Req. Qty',
        align: 'end',
        width: 120,
        render: (_, item) => {
          const qty = item.requisition_quantity ?? item.quantity ?? 0;
          const unitSymbol = item.unit_symbol || item.unit_name || '';
          return (
            <span className="fw-semibold text-dark">
              {qty}{' '}
              {unitSymbol && (
                <span className="text-muted small fw-normal">({unitSymbol})</span>
              )}
            </span>
          );
        },
      }),
      defineColumn({
        key: 'unit_price',
        label: 'Est. Rate',
        align: 'end',
        width: 130,
        render: (_, item) => (
          <span className="text-muted">
            {formatCurrency(item.unit_price ?? item.estimated_rate ?? item.rate ?? 0)}
          </span>
        ),
      }),
      defineColumn({
        key: 'line_total',
        label: 'Total Amount',
        align: 'end',
        width: 130,
        render: (_, item) => {
          const qty = item.requisition_quantity ?? item.quantity ?? 0;
          const rate = item.unit_price ?? item.estimated_rate ?? item.rate ?? 0;
          const lineTotal =
            item.line_total ?? item.total_amount ?? item.amount ?? qty * rate;
          return <span className="fw-semibold text-dark">{formatCurrency(lineTotal)}</span>;
        },
      }),
      defineColumn({
        key: 'order_status',
        label: 'Order Status',
        align: 'center',
        width: 150,
        render: (_, item) => (
          <>
            <span className="fw-semibold text-dark d-block mb-1">
              {item.ordered_quantity ?? 0}
            </span>
            <StatusBadge
              value={item.order_status}
              status_display={item.order_status_display}
              variant={getOrderStatusVariant(item.order_status)}
            />
          </>
        ),
      }),
      defineColumn({
        key: 'receive_status',
        label: 'Receive Status',
        align: 'center',
        width: 150,
        render: (_, item) => (
          <>
            <span className="fw-semibold text-dark d-block mb-1">
              {item.received_quantity ?? 0}
            </span>
            <StatusBadge
              value={item.receive_status}
              status_display={item.receive_status_display}
              variant={getReceiveStatusVariant(item.receive_status)}
            />
          </>
        ),
      }),
      defineColumn({
        key: 'remarks',
        label: 'Remarks',
        whiteSpace: 'normal',
        render: (_, item) => (
          <span className="text-muted text-wrap d-block" style={{ maxWidth: '200px' }}>
            {item.requisition_remarks || item.remarks || '—'}
          </span>
        ),
      }),
    ],
    []
  );

  return { columns };
};

export default useRaisedRequisitionLineItemsTableConfig;
