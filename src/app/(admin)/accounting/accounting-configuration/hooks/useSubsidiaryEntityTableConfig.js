import { useMemo } from 'react';
import {
  makeBadgeColumn,
  makeCodeColumn,
  makeStatusColumn,
  makeTextColumn,
} from '@/core';

const TYPE_BADGE = {
  SUPPLIER: 'primary',
  CUSTOMER: 'success',
  EMPLOYEE: 'info',
  PROJECT: 'warning',
  EQUIPMENT: 'secondary',
  FIXED_ASSET: 'dark',
};

export const useSubsidiaryEntityTableConfig = ({ entityTypes = [], onEdit, onDelete } = {}) => {
  const labelMap = useMemo(
    () => Object.fromEntries(entityTypes.map((t) => [t.value, t.label])),
    [entityTypes]
  );

  const columns = useMemo(
    () => [
      makeBadgeColumn({
        key: 'entity_type',
        label: 'Type',
        align: 'start',
        variantMap: TYPE_BADGE,
        variant: 'secondary',
        getValue: (r) => r.entity_type,
        badgeClassName: 'px-2 py-1 fs-12 fw-medium',
        displayKey: 'entity_type_display',
        labelMap,
      }),
      makeCodeColumn({
        key: 'code',
        label: 'Code',
        asBadge: false,
        copyable: false,
      }),
      makeTextColumn({
        key: 'display_name',
        label: 'Name',
        weight: 'semibold',
        tone: 'emphasis',
      }),
      makeStatusColumn({
        key: 'is_active',
        label: 'Status',
        align: 'start',
        displayKey: null,
        getValue: (r) => (r.is_active ? 'active' : 'inactive'),
      }),
    ],
    [labelMap]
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
