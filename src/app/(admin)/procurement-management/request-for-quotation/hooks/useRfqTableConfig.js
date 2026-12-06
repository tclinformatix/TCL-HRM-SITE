import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { formatDateText } from '@/core';
import { truncateText } from '@/utils/text';

export const useRfqTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'rfq_no',
        label: 'RFQ No',
        underlineOnHover: true,
        copyable: true,
        render: (value) => (
          <span className="rfq-no-link text-secondary font-monospace fs-14">
            {value ?? '—'}
          </span>
        ),
      },
      {
        key: 'created_by_name',
        label: 'Created By',
        render: (value, row) => (
          <div className="d-flex flex-column">
            <span className="text-dark fw-medium">
              {truncateText(value || '—', 20)}
            </span>
            {row.created_by && (
              <small className="text-muted">{row.created_by}</small>
            )}
          </div>
        ),
      },
      {
        key: 'deadline',
        label: 'Deadline',
        align: 'center',
        render: (value) =>
          value ? (
            <span className="font-monospace fs-13 text-dark">
              {formatDateText(value)}
            </span>
          ) : (
            '—'
          ),
      },
      {
        key: 'delivery_location',
        label: 'Delivery Location',
        render: (value) => truncateText(value || '—', 25),
      },
      {
        key: 'supplier_count',
        label: 'Suppliers',
        align: 'center',
        render: (value) => (
          <Badge
            bg="light"
            className="text-dark border border-light-subtle rounded-pill px-2.5 py-1 font-monospace fs-12 fw-semibold"
          >
            {value ?? 0}
          </Badge>
        ),
      },
      {
        key: 'line_items_count',
        label: 'Line Items',
        align: 'center',
        render: (value) => (
          <Badge
            bg="light"
            className="text-dark border border-light-subtle rounded-pill px-2.5 py-1 font-monospace fs-12 fw-semibold"
          >
            {value ?? 0}
          </Badge>
        ),
      },
      {
        key: 'quotation_count',
        label: 'Quotations',
        align: 'center',
        render: (value) => (
          <Badge
            bg="light"
            className="text-dark border border-light-subtle rounded-pill px-2.5 py-1 font-monospace fs-12 fw-semibold"
          >
            {value ?? 0}
          </Badge>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
      },
    ],
    []
  );

  return { columns };
};

export default useRfqTableConfig;
