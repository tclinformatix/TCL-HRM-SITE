import { useMemo } from 'react';
import { AppBadge, StatusBadge } from '@/core';

const truncateText = (text, maxLength = 35) => {
  if (!text) return '—';
  const str = String(text);
  return str.length > maxLength ? `${str.slice(0, maxLength)}…` : str;
};

const formatDate = (value) => {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString('en-GB');
};

export const useAssetReturnRequestTableConfig = () => {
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
          <span className="fs-13 text-dark">{formatDate(row?.assignment?.assigned_from)}</span>
        ),
      },
      {
        key: 'assigned_to',
        label: 'Assigned To',
        render: (_, row) => (
          <span className="fs-13 text-dark">{formatDate(row?.assignment?.assigned_to)}</span>
        ),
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

  return { columns };
};

export default useAssetReturnRequestTableConfig;
