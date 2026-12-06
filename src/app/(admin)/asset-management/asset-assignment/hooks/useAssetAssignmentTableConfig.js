import { useMemo } from 'react';
import { StatusBadge } from '@/core';
import { truncateText } from '@/utils/text';

const resolveVariant = (value) => {
  const upper = String(value || '').toUpperCase();
  if (upper.includes('ACTIVE') || upper.includes('ASSIGNED')) return 'success';
  if (upper.includes('RETURN') || upper.includes('COMPLETED') || upper.includes('REMOV'))
    return 'secondary';
  return 'primary';
};

const formatDate = (value) => {
  if (!value) return '—';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-GB');
};

export const useAssetAssignmentTableConfig = () => {
  const columns = useMemo(
    () => [
      {
        key: 'asset_name',
        label: 'Asset',
        underlineOnHover: true,
        render: (value, record) => (
          <div>
            <div className="fw-semibold text-dark">{truncateText(value || '—', 28)}</div>
            <small className="text-muted font-monospace">{record?.asset_code || '—'}</small>
          </div>
        ),
      },
      {
        key: 'assigned_from',
        label: 'Assigned From',
        align: 'center',
        render: formatDate,
      },
      {
        key: 'assigned_to',
        label: 'Assigned To',
        align: 'center',
        render: formatDate,
      },
      {
        key: 'operator_information',
        label: 'Operator',
        render: (_, record) =>
          truncateText(
            record?.operator_information?.employee_full_name ||
              record?.operator_information?.employee_id ||
              '—',
            22
          ),
      },
      {
        key: 'asset_assignment_status',
        label: 'Status',
        align: 'center',
        render: (value) =>
          value ? <StatusBadge value={value} variant={resolveVariant(value)} /> : '—',
      },
    ],
    []
  );

  return { columns };
};

export default useAssetAssignmentTableConfig;
