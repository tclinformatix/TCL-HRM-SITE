import React, { useCallback, useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import { StatusBadge } from '@/core';

const TYPE_BADGE = {
  SUPPLIER: 'primary',
  CUSTOMER: 'success',
  EMPLOYEE: 'info',
  PROJECT: 'warning',
  EQUIPMENT: 'secondary',
  FIXED_ASSET: 'dark',
};

export const useSubsidiaryEntityTableConfig = ({ entityTypes = [], onEdit, onDelete } = {}) => {
  const typeLabel = useCallback(
    (val) => entityTypes.find((t) => t.value === val)?.label || val,
    [entityTypes]
  );

  const columns = useMemo(
    () => [
      {
        key: 'entity_type',
        label: 'Type',
        render: (_, r) => {
          const bg = TYPE_BADGE[r.entity_type] || 'secondary';
          return (
            <Badge
              className={`badge-soft-${bg} border border-${bg} border-opacity-25 px-2 py-1 fs-12 fw-medium`}
            >
              {r.entity_type_display || typeLabel(r.entity_type)}
            </Badge>
          );
        },
      },
      {
        key: 'code',
        label: 'Code',
        render: (_, r) => <span className="font-monospace text-secondary">{r.code}</span>,
      },
      {
        key: 'display_name',
        label: 'Name',
        render: (_, r) => <span className="fw-semibold text-dark">{r.display_name}</span>,
      },
      {
        key: 'is_active',
        label: 'Status',
        render: (_, r) => <StatusBadge value={r.is_active ? 'active' : 'inactive'} />,
      },
    ],
    [typeLabel]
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
        label: 'Deactivate',
        title: 'Deactivate',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visibleWhen: (r) => !!r.is_active,
        onClick: onDelete,
      },
    ],
    [onEdit, onDelete]
  );

  return { columns, actions };
};

export default useSubsidiaryEntityTableConfig;
