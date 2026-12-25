import { useMemo } from 'react';
import {
  defineColumn,
  makeEntityLinkColumn,
  makeQuantityColumn,
} from '@/core';

/**
 * Pure builder function for Resignation Policy list table columns.
 */
export const buildResignationPolicyTableConfig = ({
  basePath = '/offboarding/resignation-policy',
} = {}) => {
  const columns = [
    makeEntityLinkColumn({
      key: 'notice_period_name',
      label: 'Notice Period Name',
      basePath,
      underlineOnHover: true,
      variant: 'body-emphasis',
    }),
    makeQuantityColumn({
      key: 'notice_period_days',
      label: 'Notice Period',
      align: 'center',
      decimals: 0,
      asBadge: true,
      badgeVariant: 'primary',
      icon: 'solar:clock-circle-bold-duotone',
      unit: 'Days',
    }),
    makeQuantityColumn({
      key: 'resignation_count',
      label: 'Linked Resignations',
      align: 'center',
      decimals: 0,
      asBadge: true,
      badgeVariant: (count) => (count > 0 ? 'info' : 'secondary'),
      icon: 'solar:users-group-rounded-bold-duotone',
      unit: (count) => (count === 1 ? 'Request' : 'Requests'),
    }),
    defineColumn({
      key: 'description',
      label: 'Description',
      render: (val) =>
        val ? (
          <span
            className="text-muted fs-12 text-truncate d-inline-block"
            style={{ maxWidth: '280px' }}
            title={val}
          >
            {val}
          </span>
        ) : (
          <span className="text-muted">—</span>
        ),
    }),
  ];

  return { columns };
};

/**
 * Table configuration hook for Resignation Policy list view.
 * Returns only `{ columns }` per Actions Inheritance Protocol.
 */
export const useResignationPolicyTableConfig = ({ basePath } = {}) => {
  return useMemo(() => buildResignationPolicyTableConfig({ basePath }), [basePath]);
};

export default useResignationPolicyTableConfig;
