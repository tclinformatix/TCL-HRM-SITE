import { useMemo } from 'react';
import TableLink from '@/components/table/TableLink';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';

export const useMyResignationRequestTableConfig = ({
  can = {},
  onView,
  onHistory,
} = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'resignation_reason',
        label: 'Reason',
        underlineOnHover: true,
        headerClassName: 'text-start',
        className: 'text-start',
        render: (val, row) => (
          <TableLink
            basePath="/offboarding/my-resignation-requests"
            id={row?.id}
            variant="dark"
            className="fs-13"
            subText={row?.reason_details}
            subTextTruncate={240}
          >
            {row?.resignation_reason_display || (val ? String(val).replace(/_/g, ' ') : '—')}
          </TableLink>
        ),
      },
      {
        key: 'notice_period_type',
        label: 'Notice Type',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (val, row) => (
          <span className="badge bg-light text-secondary border fs-12 text-capitalize">
            {row?.notice_period_type_display || (val ? String(val).replace(/_/g, ' ') : 'Standard')}
          </span>
        ),
      },
      {
        key: 'submission_date',
        label: 'Submission Date',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (val) => (
          <span className="text-muted fs-12 font-monospace">
            {val ? formatDateText(val) : '—'}
          </span>
        ),
      },
      {
        key: 'last_working_day',
        label: 'Last Working Day',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (val) => (
          <span className="text-muted fs-12 font-monospace fw-medium">
            {val ? formatDateText(val) : '—'}
          </span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (val, row) => {
          const statusText = row?.status_display || val || 'draft';
          return <StatusBadge value={statusText} />;
        },
      },
    ],
    []
  );

  const actions = useMemo(() => [
    {
      key: 'view',
      label: 'View Details',
      icon: 'solar:eye-broken',
      variant: 'soft-info',
      visible: can.view !== false,
      onClick: (row) => onView?.(row),
    },
    {
      key: 'history',
      label: 'Record Audit History',
      icon: 'solar:history-broken',
      variant: 'soft-secondary',
      visible: can.auditView !== false || can.auditViewModel !== false,
      onClick: (row) => onHistory?.(row),
    },
  ], [can, onView, onHistory]);

  return { columns, actions };
};

export default useMyResignationRequestTableConfig;
