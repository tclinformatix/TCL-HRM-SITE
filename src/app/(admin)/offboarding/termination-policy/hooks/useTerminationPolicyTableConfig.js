import { useMemo } from 'react';
import { TableLink, AppBadge, IconifyIcon } from '@/core';
import { TERMINATION_POLICY_CONFIG } from '../config/module.config';

/**
 * Pure builder function for Termination Policy list table configuration.
 */
export const buildTerminationPolicyTableConfig = () => {
  const columns = [
    {
      key: 'notice_period_name',
      label: 'Notice Period Name',
      underlineOnHover: true,
      headerClassName: 'text-start',
      className: 'text-start',
      render: (val, row) => (
        <TableLink
          basePath={TERMINATION_POLICY_CONFIG.basePath}
          id={row?.id}
          variant="dark"
          className="fs-13 fw-semibold"
        >
          {val || row?.name || '—'}
        </TableLink>
      ),
    },
    {
      key: 'notice_period_days',
      label: 'Notice Period',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (val) => (
        <span className="badge bg-light text-primary border font-monospace fs-12 px-2 py-1">
          <IconifyIcon icon="solar:clock-circle-bold-duotone" className="me-1 fs-13 align-middle" />
          {val !== null && val !== undefined ? `${val} Days` : '—'}
        </span>
      ),
    },
    {
      key: 'termination_count',
      label: 'Linked Terminations',
      headerClassName: 'text-center',
      className: 'text-center',
      render: (val) => {
        const count = Number(val) || 0;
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
      render: (val) => (
        <span
          className="text-muted fs-12 text-truncate d-inline-block"
          style={{ maxWidth: '280px' }}
          title={val || ''}
        >
          {val || '—'}
        </span>
      ),
    },
  ];

  const actions = ['view', 'edit', 'history', 'delete'];

  return { columns, actions };
};

/**
 * Table configuration hook for Termination Policy list view.
 */
export const useTerminationPolicyTableConfig = () => {
  return useMemo(() => buildTerminationPolicyTableConfig(), []);
};

export default useTerminationPolicyTableConfig;
