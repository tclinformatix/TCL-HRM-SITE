import { useMemo } from 'react';
import { TableLink, AppBadge, IconifyIcon } from '@/core';

/**
 * Pure builder function for Termination Policy list table columns.
 */
export const buildTerminationPolicyTableConfig = ({
  basePath = '/offboarding/termination-policy',
} = {}) => {
  const columns = [
    {
      key: 'notice_period_name',
      label: 'Notice Period Name',
      underlineOnHover: true,
      headerClassName: 'text-start',
      className: 'text-start',
      render: (val, row) => (
        <TableLink
          basePath={basePath}
          id={row?.id}
          variant="dark"
          className="fs-13 fw-semibold"
        >
          {val}
        </TableLink>
      ),
    },
    {
      key: 'notice_period_days',
      label: 'Notice Period',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (val) =>
        val != null ? (
          <AppBadge variant="light" size="sm" className="border text-primary font-monospace px-2 py-1 fs-12">
            <IconifyIcon icon="solar:clock-circle-bold-duotone" className="me-1 fs-13 align-middle" />
            {val} Days
          </AppBadge>
        ) : null,
    },
    {
      key: 'termination_count',
      label: 'Linked Terminations',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (val) => {
        if (val == null) return null;
        const count = Number(val);
        return (
          <AppBadge
            variant={count > 0 ? 'info' : 'secondary'}
            size="sm"
            className="px-2 py-1 fs-12 fw-medium"
          >
            <IconifyIcon
              icon="solar:users-group-rounded-bold-duotone"
              className="me-1 fs-13 align-middle"
            />
            {count} {count === 1 ? 'Record' : 'Records'}
          </AppBadge>
        );
      },
    },
    {
      key: 'description',
      label: 'Description',
      headerClassName: 'text-start',
      className: 'text-start',
      render: (val) =>
        val ? (
          <span
            className="text-muted fs-12 text-truncate d-inline-block"
            style={{ maxWidth: '280px' }}
            title={val}
          >
            {val}
          </span>
        ) : null,
    },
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
