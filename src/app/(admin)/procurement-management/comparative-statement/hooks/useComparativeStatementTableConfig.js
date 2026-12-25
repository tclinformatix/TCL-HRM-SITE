import { useMemo } from 'react';
import {
  defineColumn,
  makeAuditColumn,
  makeBadgeColumn,
  makeDateColumn,
  makeStatusColumn,
} from '@/core';
import { truncateText } from '@/utils/text';

export const useComparativeStatementTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'comparison_no',
        label: 'CS No',
        width: '240px',
        underlineOnHover: true,
        copyable: true,
        render: (value) => (
          <span
            className="text-secondary font-monospace fs-14 text-wrap text-break d-block"
            style={{ width: '240px' }}
          >
            {value ?? '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'rfq_no',
        label: 'RFQ No',
        width: '200px',
        copyable: true,
        render: (value) => (
          <span
            className="font-monospace fs-14 text-dark text-wrap text-break d-block"
            style={{ width: '200px' }}
          >
            {value ?? '—'}
          </span>
        ),
      }),
      makeBadgeColumn({
        key: 'compared_quotations_count',
        label: 'Compared Quotations',
        align: 'center',
        variant: 'light',
        pill: true,
        badgeClassName: 'text-dark border border-light-subtle px-2.5 py-1 font-monospace fs-12 fw-semibold',
        getValue: (row) => row?.compared_quotations_count ?? 0,
      }),
      makeBadgeColumn({
        key: 'awards_count',
        label: 'Awards Count',
        align: 'center',
        variant: 'light',
        pill: true,
        badgeClassName: 'text-dark border border-light-subtle px-2.5 py-1 font-monospace fs-12 fw-semibold',
        getValue: (row) => row?.awards_count ?? 0,
      }),
      makeBadgeColumn({
        key: 'unawarded_count',
        label: 'Unawarded Count',
        align: 'center',
        variant: 'light',
        pill: true,
        badgeClassName: 'text-dark border border-light-subtle px-2.5 py-1 font-monospace fs-12 fw-semibold',
        getValue: (row) => row?.unawarded_count ?? 0,
      }),
      makeAuditColumn({
        key: 'created_by_name',
        label: 'Created By',
        getValue: (row) => truncateText(row?.created_by_name || '—', 20),
      }),
      makeDateColumn({
        key: 'created_at',
        label: 'Created At',
        align: 'center',
        tone: 'emphasis',
      }),
      makeStatusColumn({
        key: 'comparison_status',
        label: 'Status',
        align: 'center',
      }),
    ],
    []
  );

  return { columns };
};

export default useComparativeStatementTableConfig;
