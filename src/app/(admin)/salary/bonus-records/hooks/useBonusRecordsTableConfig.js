import { useMemo } from 'react';
import Link from 'next/link';
import StatusBadge from '@/components/ui/StatusBadge';
import formatDateText from '@/utils/formatDateText';
import { formatCurrency } from '@/utils/numberFormatter';

export const useBonusRecordsTableConfig = ({
  can = {},
  onView,
  onHistory,
} = {}) => {
  // 1. Column Definitions: { key, label, render, headerClassName, className, align, underlineOnHover }
  const columns = useMemo(
    () => [
      {
        key: 'employee',
        label: 'Employee',
        underlineOnHover: true,
        headerClassName: 'text-start',
        className: 'text-start',
        render: (_, row) => {
          const emp = row?.employee_details || {};
          const fullName = row?.employee_full_name || emp?.employee_full_name || row?.employee || '—';
          const employeeId = emp?.employee_id || row?.employee || '';
          const desig = emp?.designation || '';
          const dept = emp?.department || '';

          return (
            <div className="d-flex flex-column">
              {row?.id ? (
                <Link
                  href={`/salary/bonus-records/${row.id}`}
                  className="fw-semibold text-dark fs-13 text-decoration-none row-hover-underline"
                >
                  {fullName}
                </Link>
              ) : (
                <span className="fw-semibold text-dark fs-13">
                  {fullName}
                </span>
              )}
              {employeeId && (
                <span className="text-muted fs-11 font-monospace">
                  ID: {employeeId}
                  {desig || dept ? ` • ${[dept, desig].filter(Boolean).join(' - ')}` : ''}
                </span>
              )}
            </div>
          );
        },
      },
      {
        key: 'bonus_type',
        label: 'Bonus Type',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (_, row) => {
          const bt = row?.bonus_type_details || {};
          const bonusName = row?.bonus_type_name || bt?.bonus_name || '—';
          const bonusCode = row?.bonus_type_code || bt?.bonus_code || '';
          return (
            <div className="d-flex flex-column">
              <span className="fw-medium text-dark fs-13">{bonusName}</span>
              {bonusCode && (
                <span className="text-muted fs-11 font-monospace">{bonusCode}</span>
              )}
            </div>
          );
        },
      },
      {
        key: 'pay_period',
        label: 'Pay Period',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (_, row) => {
          const pp = row?.pay_period_details || {};
          const periodName = row?.pay_period_name || pp?.period_name || '—';
          return <span className="text-dark fs-13">{periodName}</span>;
        },
      },
      {
        key: 'bonus_amount',
        label: 'Bonus Amount',
        align: 'end',
        headerClassName: 'text-end',
        className: 'text-end',
        render: (value, row) => (
          <span className="fw-semibold text-muted fs-13 font-monospace">
            {formatCurrency(value ?? row?.bonus_amount)}
          </span>
        ),
      },
      {
        key: 'calculated_amount',
        label: 'Calculated Amount',
        align: 'end',
        headerClassName: 'text-end',
        className: 'text-end',
        render: (value, row) => (
          <span className="fw-bold text-dark fs-13 font-monospace">
            {formatCurrency(value ?? row?.calculated_amount)}
          </span>
        ),
      },
      {
        key: 'bonus_date',
        label: 'Bonus Date',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (value, row) => {
          const date = value ?? row?.bonus_date;
          return (
            <span className="text-muted fs-12 font-monospace">
              {date ? formatDateText(date) : '—'}
            </span>
          );
        },
      },
      {
        key: 'status',
        label: 'Status',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (value, row) => (
          <StatusBadge
            value={value ?? row?.status}
            status_display={row?.status_display}
          />
        ),
      },
    ],
    []
  );

  // 2. Action Items: { key, label, icon, variant, visible, onClick }
  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        visible: can.view !== false,
        onClick: (row) => onView?.(row),
      },
      {
        key: 'history',
        label: 'Record Audit History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can.auditView !== false || can.auditViewModel !== false,
        onClick: (row) => onHistory?.(row),
      },
    ],
    [can, onView, onHistory]
  );

  return { columns, actions };
};

export default useBonusRecordsTableConfig;
