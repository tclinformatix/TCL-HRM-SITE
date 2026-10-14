import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import { formatCurrency } from '@/utils/numberFormatter';

export function useSalaryGradeTableConfig() {
  const columns = useMemo(
    () => [
      {
        key: 'grade_code',
        label: 'Grade Code',
        headerClassName: 'text-start',
        className: 'text-start',
        copyable: true,
        render: (val, row) => (
          <span className="text-muted fs-12 font-monospace fw-medium">
            {val || row?.grade_code || '—'}
          </span>
        ),
      },
      {
        key: 'grade_name',
        label: 'Grade Name',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (_, row) => (
          <span className="fw-semibold text-dark fs-13">
            {row?.grade_name || '—'}
          </span>
        ),
      },
      {
        key: 'min_salary',
        label: 'Min Salary',
        align: 'end',
        headerClassName: 'text-end',
        className: 'text-end',
        render: (val, row) => {
          const amount = val ?? row?.min_salary;
          return (
            <span className="text-dark fs-13 font-monospace fw-medium">
              {amount !== null && amount !== undefined && amount !== ''
                ? formatCurrency(amount)
                : '—'}
            </span>
          );
        },
      },
      {
        key: 'max_salary',
        label: 'Max Salary',
        align: 'end',
        headerClassName: 'text-end',
        className: 'text-end',
        render: (val, row) => {
          const amount = val ?? row?.max_salary;
          return (
            <span className="text-dark fs-13 font-monospace fw-medium">
              {amount !== null && amount !== undefined && amount !== ''
                ? formatCurrency(amount)
                : '—'}
            </span>
          );
        },
      },
      {
        key: 'is_active',
        label: 'Status',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (val, row) => {
          const isActive = val !== undefined ? val : row?.is_active;
          return <StatusBadge value={isActive ? 'active' : 'inactive'} />;
        },
      },
    ],
    []
  );

  const actions = useMemo(() => ['view', 'edit', 'clone', 'history', 'delete'], []);

  return { columns, actions };
}

export default useSalaryGradeTableConfig;
