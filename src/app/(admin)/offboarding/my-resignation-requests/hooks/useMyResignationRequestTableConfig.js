import { useMemo } from 'react';
import { TableLink, StatusBadge, AppBadge, formatDateText } from '@/core';
import { MY_RESIGNATION_CONFIG } from '../config/module.config';

/**
 * Pure builder function for My Resignation Requests list table configuration.
 *
 * @param {object} params
 * @param {string} [params.basePath] - Base path for navigation links
 * @returns {object} { columns, actions }
 */
export const buildMyResignationRequestTableConfig = ({ basePath = MY_RESIGNATION_CONFIG.basePath } = {}) => {
  const columns = [
    {
      key: 'resignation_reason',
      label: 'Reason',
      underlineOnHover: true,
      headerClassName: 'text-start',
      className: 'text-start',
      render: (val, row) => (
        <TableLink
          basePath={basePath}
          id={row?.id}
          variant="dark"
          className="fs-13"
          subText={row?.reason_details}
          subTextTruncate={240}
        >
          {row?.resignation_reason_display || val}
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
          {row?.notice_period_type_display || val}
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
          {formatDateText(val)}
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
          {formatDateText(val)}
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
        <StatusBadge value={row?.status_display || val} />
      ),
    },
  ];

  const actions = MY_RESIGNATION_CONFIG.listActions;

  return { columns, actions };
};

/**
 * Table configuration hook for My Resignation Requests list view.
 */
export const useMyResignationRequestTableConfig = ({ basePath } = {}) => {
  return useMemo(
    () => buildMyResignationRequestTableConfig({ basePath }),
    [basePath]
  );
};

export default useMyResignationRequestTableConfig;
