import { useMemo } from 'react';
import {
  defineColumn,
  makeEntityLinkColumn,
  makeQuantityColumn,
} from '@/core';

/**
 * Pure builder function for Termination Policy list table columns.
 */
export const buildTerminationPolicyTableConfig = ({
  basePath = '/offboarding/termination-policy',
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
      key: 'termination_count',
      label: 'Linked Terminations',
      align: 'center',
      decimals: 0,
      asBadge: true,
      badgeVariant: (count) => (count > 0 ? 'info' : 'secondary'),
      icon: 'solar:users-group-rounded-bold-duotone',
      unit: (count) => (count === 1 ? 'Record' : 'Records'),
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
 * Table configuration hook for Termination Policy list view.
 * Returns only `{ columns }` per Actions Inheritance Protocol.
 */
export const useTerminationPolicyTableConfig = ({ basePath } = {}) => {
  return useMemo(() => buildTerminationPolicyTableConfig({ basePath }), [basePath]);
};

export default useTerminationPolicyTableConfig;
