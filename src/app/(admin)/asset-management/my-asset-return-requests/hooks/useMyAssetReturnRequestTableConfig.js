import { useMemo } from 'react';
import { AppBadge, StatusBadge, formatDateText } from '@/core';
import { truncateText } from '@/utils/text';

export const useMyAssetReturnRequestTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'asset_details',
        label: 'Asset Details',
        underlineOnHover: true,
        render: (_, row) => (
          <div className="d-flex flex-column gap-1">
            <span className="fw-semibold text-dark">
              {truncateText(row?.assignment?.asset_name, 40)}
            </span>
            <AppBadge variant="secondary" size="sm" className="font-monospace align-self-start">
              {row?.assignment?.asset_code || '—'}
            </AppBadge>
          </div>
        ),
      },
      {
        key: 'assignment_status',
        label: 'Assignment Status',
        align: 'center',
        render: (_, row) => <StatusBadge value={row?.assignment?.asset_assignment_status} />,
      },
      {
        key: 'assigned_from',
        label: 'Assigned From',
        render: (_, row) => (
          <span className="fs-13 text-dark">
            {formatDateText(row?.assignment?.assigned_from)}
          </span>
        ),
      },
      {
        key: 'assigned_to',
        label: 'Assigned To',
        render: (_, row) => (
          <span className="fs-13 text-dark">
            {formatDateText(row?.assignment?.assigned_to)}
          </span>
        ),
      },
      {
        key: 'reason',
        label: 'Reason',
        render: (value) => truncateText(value, 40),
      },
      {
        key: 'condition',
        label: 'Condition',
        render: (value) => truncateText(value, 25),
      },
      {
        key: 'status',
        label: 'Return Status',
        align: 'center',
        render: (value) => <StatusBadge value={value} />,
      },
    ],
    []
  );

  const actions = useMemo(
    () => [
      { key: 'view' },
      {
        key: 'delete',
        visibleWhen: (row) => String(row?.status || '').toUpperCase() === 'PENDING',
      },
      { key: 'history' },
    ],
    []
  );

  return { columns, actions };
};

export default useMyAssetReturnRequestTableConfig;
