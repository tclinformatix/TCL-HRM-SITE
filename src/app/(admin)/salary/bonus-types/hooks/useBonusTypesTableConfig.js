import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';

export function useBonusTypesTableConfig({
  can = {},
  onView,
  onEdit,
  onHistory,
  onDelete,
} = {}) {
  const columns = useMemo(
    () => [
      {
        key: 'bonus_code',
        label: 'Code',
        copyable: true,
        headerClassName: 'text-center',
        className: 'text-center',
        render: (value, row) => {
          const code = value || row?.bonus_code;
          return code ? (
            <span className="badge bg-light text-dark border font-monospace fs-12 px-2 py-1">
              {code}
            </span>
          ) : (
            <span className="text-muted fs-12 font-monospace">—</span>
          );
        },
      },
      {
        key: 'bonus_name',
        label: 'Bonus Name',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (value, row) => (
          <span className="fw-semibold text-dark fs-13">
            {value || row?.bonus_name || '—'}
          </span>
        ),
      },
      {
        key: 'calculation_type',
        label: 'Calculation Type',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (value, row) => {
          const type = value || row?.calculation_type;
          const display =
            row?.calculation_type_display ||
            (type === 'FIXED'
              ? 'Fixed Amount'
              : type === 'PERCENTAGE'
              ? 'Percentage of Salary'
              : type === 'PERFORMANCE'
              ? 'Performance Based'
              : type || '—');

          let badgeClass = 'bg-primary-subtle text-primary border-primary-subtle';
          let iconName = 'solar:calculator-minimalistic-broken';

          if (type === 'FIXED') {
            badgeClass = 'bg-info-subtle text-info border border-info-subtle';
            iconName = 'solar:tag-price-broken';
          } else if (type === 'PERCENTAGE') {
            badgeClass = 'bg-primary-subtle text-primary border border-primary-subtle';
            iconName = 'solar:pie-chart-2-broken';
          } else if (type === 'PERFORMANCE') {
            badgeClass = 'bg-warning-subtle text-warning border border-warning-subtle';
            iconName = 'solar:chart-square-broken';
          }

          return (
            <span className={`badge border fs-12 px-2 py-1 d-inline-flex align-items-center gap-1 ${badgeClass}`}>
              <IconifyIcon icon={iconName} className="fs-13" />
              {display}
            </span>
          );
        },
      },
      {
        key: 'value_display',
        label: 'Amount / Rate',
        align: 'end',
        headerClassName: 'text-end',
        className: 'text-end',
        render: (_val, row) => {
          const type = row?.calculation_type;

          if (type === 'FIXED') {
            const amt = row?.default_amount;
            if (amt === undefined || amt === null || amt === '') return '—';
            const num = Number(amt);
            return (
              <span className="fw-semibold text-dark font-monospace fs-13">
                {row?.amount_display ? `৳${row.amount_display}` : !isNaN(num) ? formatCurrency(num) : amt}
              </span>
            );
          }

          if (type === 'PERCENTAGE') {
            const pct = row?.percentage;
            if (pct !== null && pct !== undefined && pct !== '') {
              return (
                <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle font-monospace fs-12 px-2 py-1">
                  {pct}% of salary
                </span>
              );
            }
            return <span className="text-muted">—</span>;
          }

          if (type === 'PERFORMANCE') {
            if (row?.default_amount) {
              const num = Number(row.default_amount);
              return (
                <span className="fw-semibold text-dark font-monospace fs-13">
                  {row?.amount_display ? `৳${row.amount_display}` : !isNaN(num) ? formatCurrency(num) : row.default_amount}
                </span>
              );
            }
            return <span className="text-muted fst-italic fs-12">Performance Based</span>;
          }

          return <span className="text-muted">—</span>;
        },
      },
      {
        key: 'is_taxable',
        label: 'Tax Treatment',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (value, row) => {
          const isTaxable = value !== undefined ? Boolean(value) : Boolean(row?.is_taxable);
          return (
            <span
              className={`badge ${
                isTaxable
                  ? 'bg-warning-subtle text-warning border border-warning-subtle'
                  : 'bg-light text-secondary border'
              } px-2 py-1 fs-12 fw-medium`}
            >
              {isTaxable ? 'Taxable' : 'Non-Taxable'}
            </span>
          );
        },
      },
      {
        key: 'is_recurring',
        label: 'Recurrence',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (value, row) => {
          const isRecurring = value !== undefined ? Boolean(value) : Boolean(row?.is_recurring);
          return (
            <span
              className={`badge ${
                isRecurring
                  ? 'bg-success-subtle text-success border border-success-subtle'
                  : 'bg-light text-muted border'
              } px-2 py-1 fs-12 fw-medium`}
            >
              {isRecurring ? 'Recurring' : 'One-Time'}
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
        render: (value, row) => {
          const active = value !== undefined ? Boolean(value) : Boolean(row?.is_active);
          return <StatusBadge value={active ? 'ACTIVE' : 'INACTIVE'} />;
        },
      },
    ],
    []
  );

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
        key: 'edit',
        label: 'Edit Bonus Type',
        icon: 'solar:pen-2-broken',
        variant: 'soft-warning',
        visible: (row) => row?.can_edit !== false && can.update !== false,
        onClick: (row) => onEdit?.(row),
      },
      {
        key: 'history',
        label: 'Record Audit History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can.auditView !== false || can.auditViewModel !== false,
        onClick: (row) => onHistory?.(row),
      },
      {
        key: 'delete',
        label: 'Delete Bonus Type',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: (row) => row?.can_delete !== false && can.delete !== false,
        onClick: (row) => onDelete?.(row),
      },
    ],
    [can, onView, onEdit, onHistory, onDelete]
  );

  return { columns, actions };
}

export default useBonusTypesTableConfig;
