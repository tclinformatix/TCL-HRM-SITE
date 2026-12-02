import { useMemo } from 'react';
import {
  makeBadgeColumn,
  makeDateColumn,
  makeEntityLinkColumn,
  makeStatusColumn,
} from '@/core';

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
    makeEntityLinkColumn({
      key: 'resignation_reason',
      label: 'Reason',
      basePath,
      underlineOnHover: true,
      variant: 'body-emphasis',
      getLabel: (row) => row?.resignation_reason_display,
      subTextKey: 'reason_details',
      subTextTruncate: 240,
    }),
    makeBadgeColumn({
      key: 'notice_period_type',
      label: 'Notice Type',
      align: 'start',
      variant: 'secondary',
      displayKey: 'notice_period_type_display',
      badgeClassName: 'text-capitalize',
    }),
    makeDateColumn({
      key: 'submission_date',
      label: 'Submission Date',
      align: 'center',
    }),
    makeDateColumn({
      key: 'last_working_day',
      label: 'Last Working Day',
      align: 'center',
    }),
    makeStatusColumn(),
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
