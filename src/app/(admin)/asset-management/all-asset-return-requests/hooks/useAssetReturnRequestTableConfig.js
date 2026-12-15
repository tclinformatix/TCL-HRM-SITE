import { useMemo } from 'react';
import {
  AppBadge,
  defineColumn,
  makeDateColumn,
  makeStatusColumn,
} from '@/core';
import { truncateText } from '@/utils/text';

export const useAssetReturnRequestTableConfig = () => {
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
      defineColumn({
        key: 'operator',
        label: 'Operator / Requester',
        render: (_, row) => (
          <div className="d-flex flex-column">
            <span className="fs-13 fw-medium text-dark">
              {row?.assignment?.operator_information?.employee_full_name || '—'}
            </span>
            <small className="text-muted font-monospace">
              {row?.assignment?.operator_information?.employee_id || '—'}
            </small>
            {row?.assignment?.requester_information?.asset_request_type && (
              <AppBadge variant="secondary" size="sm" className="align-self-start mt-1">
                {row.assignment.requester_information.asset_request_type}
              </AppBadge>
            )}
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
      makeStatusColumn({
        key: 'status',
        label: 'Return Status',
        align: 'center',
        displayKey: null,
      }),
    ],
    []
  );

  return { columns };
};

export default useAssetReturnRequestTableConfig;
