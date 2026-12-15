import React, { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { IconifyIcon, StatusBadge } from '@/core';

export const useCostCenterTableConfig = ({
  ambiguousLocations = new Set(),
  onEdit,
  onDelete,
} = {}) => {
  const columns = useMemo(
    () => [
      {
        key: 'cost_center_name',
        label: 'Name',
        render: (_, r) => <span className="fw-semibold text-dark">{r.cost_center_name}</span>,
      },
      {
        key: 'short_name',
        label: 'Short',
        render: (_, r) =>
          r.short_name ? (
            <span className="font-monospace text-secondary">{r.short_name}</span>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
      {
        key: 'cost_center_type_name',
        label: 'Type',
        render: (_, r) =>
          r.cost_center_type_name ? (
            <Badge className="badge-soft-info border border-info border-opacity-25 px-2 py-1 fs-12 fw-medium">
              {r.cost_center_type_name}
            </Badge>
          ) : (
            <span className="text-muted">—</span>
          ),
      },
      {
        key: 'cost_center_location_name',
        label: 'Location',
        render: (_, r) => {
          if (!r.cost_center_location) return '—';
          const ambiguous = ambiguousLocations.has(r.cost_center_location);
          return (
            <div className="d-flex align-items-center gap-1">
              <span>{r.cost_center_location_name || '—'}</span>
              {r.is_payroll_default && (
                <Badge bg="primary" title="Payroll charges salary to this centre for this location.">
                  Payroll default
                </Badge>
              )}
              {!r.is_payroll_default && ambiguous && (
                <IconifyIcon
                  icon="solar:danger-triangle-bold-duotone"
                  className="text-warning"
                  width="16"
                  height="16"
                  title="This location has more than one active cost centre and no payroll default — payroll currently picks one arbitrarily. Set a default here."
                />
              )}
            </div>
          );
        },
      },
      {
        key: 'is_active',
        label: 'Status',
        render: (_, r) => <StatusBadge value={r.is_active ? 'active' : 'inactive'} />,
      },
    ],
    [ambiguousLocations]
  );

  const actions = useMemo(
    () => [
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-primary',
        onClick: onEdit,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        onClick: onDelete,
      },
    ],
    [onEdit, onDelete]
  );

  return { columns, actions };
};

export default useCostCenterTableConfig;
