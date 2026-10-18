import { useMemo } from 'react';
import { TableLink, StatusBadge, AppBadge, formatDateText } from '@/core';
import { MY_RESIGNATION_CONFIG } from '../config/module.config';

/**
 * Pure builder function for My Resignation Requests list table configuration.
 */
export const buildMyResignationRequestTableConfig = () => {
  const columns = [
    {
      key: 'resignation_reason',
      label: 'Reason',
      underlineOnHover: true,
      headerClassName: 'text-start',
      className: 'text-start',
      render: (val, row) => (
        <TableLink
          basePath={MY_RESIGNATION_CONFIG.basePath}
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
        <AppBadge variant="secondary" size="sm" className="text-capitalize">
          {row?.notice_period_type_display || (val ? String(val).replace(/_/g, ' ') : 'Standard')}
        </AppBadge>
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
      render: (val, row) => (
        <StatusBadge value={val || 'draft'} status_display={row?.status_display} />
      ),
    },
  ];

  const actions = MY_RESIGNATION_CONFIG.listActions;

  return { columns, actions };
};

/**
 * Table configuration hook for My Resignation Requests list view.
 */
export const useMyResignationRequestTableConfig = () => {
  return useMemo(() => buildMyResignationRequestTableConfig(), []);
};

export default useMyResignationRequestTableConfig;
