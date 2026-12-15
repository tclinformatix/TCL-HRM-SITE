import { useMemo } from 'react';
import {
  defineColumn,
  makeAuditColumn,
  makeBadgeColumn,
  makeDateColumn,
  makeStatusColumn,
} from '@/core';
import { truncateText } from '@/utils/text';
import CopyButton from '@/components/ui/CopyButton';

export const useRaisedRequisitionTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'raise_no',
        label: 'Raised Requisition No',
        underlineOnHover: true,
        copyable: true,
        render: (value) => (
          <span className="requisition-no-link fw-semibold cursor-pointer text-secondary font-monospace fs-14">
            {value ?? '—'}
          </span>
        ),
      }),
      defineColumn({
        key: 'project_name',
        label: 'Project',
        render: (value, row) => (
          <div className="d-flex flex-column">
            <span className="text-dark fw-medium">
              {truncateText(value || '—', 25)}
            </span>
            <small className="text-muted d-flex align-items-center gap-1 justify-content-between">
              {row.project_code || '—'}
              {row.project_code && (
                <CopyButton text={String(row.project_code)} label="Project Code" />
              )}
            </small>
          </div>
        ),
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
      defineColumn({
        key: 'remarks',
        label: 'Remarks',
        width: 300,
        render: (value) => (
          <span style={{ minWidth: 110 }} className="text-muted d-block text-wrap">
            {truncateText(value || '—', 35)}
          </span>
        ),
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
        key: 'status',
        label: 'Status',
        align: 'center',
      }),
    ],
    []
  );

  return { columns };
};

export default useRaisedRequisitionTableConfig;
