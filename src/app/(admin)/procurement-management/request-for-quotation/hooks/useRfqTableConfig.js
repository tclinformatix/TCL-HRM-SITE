import { useMemo } from 'react';
import {
  defineColumn,
  makeAuditColumn,
  makeBadgeColumn,
  makeDateColumn,
  makeStatusColumn,
} from '@/core';
import { truncateText } from '@/utils/text';

export const useRfqTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'rfq_no',
        label: 'RFQ No',
        underlineOnHover: true,
        copyable: true,
        render: (value) => (
          <span className="rfq-no-link text-secondary font-monospace fs-14">
            {value ?? '—'}
          </span>
        ),
      }),
      makeAuditColumn({
        key: 'created_by_name',
        label: 'Created By',
        getValue: (row) => truncateText(row?.created_by_name || '—', 20),
      }),
      makeDateColumn({
        key: 'deadline',
        label: 'Deadline',
        align: 'center',
        tone: 'emphasis',
      }),
      defineColumn({
        key: 'delivery_location',
        label: 'Delivery Location',
        render: (value) => truncateText(value || '—', 25),
      }),
      makeBadgeColumn({
        key: 'supplier_count',
        label: 'Suppliers',
        align: 'center',
        variant: 'light',
        pill: true,
        badgeClassName: 'text-dark border border-light-subtle px-2.5 py-1 font-monospace fs-12 fw-semibold',
        getValue: (row) => row?.supplier_count ?? 0,
      }),
      makeBadgeColumn({
        key: 'line_items_count',
        label: 'Line Items',
        align: 'center',
        variant: 'light',
        pill: true,
        badgeClassName: 'text-dark border border-light-subtle px-2.5 py-1 font-monospace fs-12 fw-semibold',
        getValue: (row) => row?.line_items_count ?? 0,
      }),
      makeBadgeColumn({
        key: 'quotation_count',
        label: 'Quotations',
        align: 'center',
        variant: 'light',
        pill: true,
        badgeClassName: 'text-dark border border-light-subtle px-2.5 py-1 font-monospace fs-12 fw-semibold',
        getValue: (row) => row?.quotation_count ?? 0,
      }),
      makeStatusColumn({
        key: 'status',
        label: 'Status',
        align: 'center',
      }),
    ],
    []
  );

  return { columns };
};

export default useRfqTableConfig;
