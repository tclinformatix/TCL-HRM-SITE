import { useMemo } from 'react';
import { TableLink, StatusBadge, AppBadge, formatDateText } from '@/core';

/**
 * Pure builder function for My Resignation Requests list table columns.
 *
 * @param {object} params
 * @param {string} [params.basePath] - Base path for navigation links
 * @returns {object} { columns }
 */
export const buildMyResignationRequestTableConfig = ({
  basePath = '/offboarding/my-resignation-requests',
} = {}) => {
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
          {row?.resignation_reason_display}
        </TableLink>
      ),
    },
    {
      key: 'notice_period_type',
      label: 'Notice Type',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (_, row) => (
        <AppBadge variant="secondary" size="sm" className="text-capitalize">
          {row?.notice_period_type_display}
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
        <StatusBadge value={val} status_display={row?.status_display} />
      ),
    },
  ];

  return { columns };
};

/**
 * Table configuration hook for My Resignation Requests list view.
 * Returns only `{ columns }` per Actions Inheritance Protocol.
 */
export const useMyResignationRequestTableConfig = ({ basePath } = {}) => {
  return useMemo(
    () => buildMyResignationRequestTableConfig({ basePath }),
    [basePath]
  );
};

export default useMyResignationRequestTableConfig;
