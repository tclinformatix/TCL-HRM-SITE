import { useMemo } from 'react';
import {
  AppBadge,
  defineColumn,
  makeDateColumn,
  makeStatusColumn,
} from '@/core';
import { truncateText } from '@/utils/text';

export const useMyAssetReturnRequestTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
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
      }),
      makeStatusColumn({
        key: 'assignment_status',
        label: 'Assignment Status',
        align: 'center',
        displayKey: null,
        getValue: (row) => row?.assignment?.asset_assignment_status,
      }),
      makeDateColumn({
        key: 'assigned_from',
        label: 'Assigned From',
        tone: 'default',
        getValue: (row) => row?.assignment?.assigned_from,
      }),
      makeDateColumn({
        key: 'assigned_to',
        label: 'Assigned To',
        tone: 'default',
        getValue: (row) => row?.assignment?.assigned_to,
      }),
      defineColumn({
        key: 'reason',
        label: 'Reason',
        render: (value) => truncateText(value, 40),
      }),
      defineColumn({
        key: 'condition',
        label: 'Condition',
        render: (value) => truncateText(value, 25),
      }),
      makeStatusColumn({
        key: 'status',
        label: 'Return Status',
        align: 'center',
        displayKey: null,
      }),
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
