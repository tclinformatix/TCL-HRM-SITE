import { useMemo } from 'react';
import { TableLink, AppBadge, IconifyIcon } from '@/core';
import { RESIGNATION_POLICY_CONFIG } from '../config/module.config';

/**
 * Pure builder function for Resignation Policy list table configuration.
 */
export const buildResignationPolicyTableConfig = ({ basePath = RESIGNATION_POLICY_CONFIG.basePath } = {}) => {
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
      key: 'resignation_count',
      label: 'Linked Resignations',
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
            {count} {count === 1 ? 'Request' : 'Requests'}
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

  const actions = RESIGNATION_POLICY_CONFIG.listActions;

  return { columns, actions };
};

/**
 * Table configuration hook for Resignation Policy list view.
 */
export const useResignationPolicyTableConfig = ({ basePath = RESIGNATION_POLICY_CONFIG.basePath } = {}) => {
  return useMemo(() => buildResignationPolicyTableConfig({ basePath }), [basePath]);
};

export default useResignationPolicyTableConfig;
