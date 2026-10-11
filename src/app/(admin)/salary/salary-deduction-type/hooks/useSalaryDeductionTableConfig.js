import { useMemo } from 'react';
import StatusBadge from '@/components/ui/StatusBadge';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';

export function useSalaryDeductionTableConfig({
  can = {},
  onView,
  onEdit,
  onHistory,
  onDelete,
} = {}) {
  const columns = useMemo(
    () => [
      {
        key: 'deduction_code',
        label: 'Code',
        copyable: true,
        headerClassName: 'text-center',
        className: 'text-center',
        render: (value, row) => {
          const code = value || row?.deduction_code;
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
        key: 'deduction_name',
        label: 'Deduction Name',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (value, row) => (
          <span className="fw-semibold text-dark fs-13">
            {value || row?.deduction_name || '—'}
          </span>
        ),
      },
      {
        key: 'category',
        label: 'Category',
        headerClassName: 'text-start',
        className: 'text-start',
        render: (value, row) => {
          const cat = value || row?.category;
          const display = row?.category_display || cat || '—';
          return (
            <span className="badge bg-light text-secondary border fs-12 text-capitalize">
              {display}
            </span>
          );
        },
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
            (type === 'PERCENTAGE'
              ? 'Percentage of Gross Salary'
              : 'Fixed Amount');
          const isPercentage = type === 'PERCENTAGE';
          return (
            <span
              className={`badge ${
                isPercentage
                  ? 'bg-primary-subtle text-primary border border-primary-subtle'
                  : 'bg-info-subtle text-info border border-info-subtle'
              } px-2 py-1 fs-12 fw-medium`}
            >
              <IconifyIcon
                icon={
                  isPercentage
                    ? 'solar:pie-chart-2-broken'
                    : 'solar:banknote-2-broken'
                }
                className="me-1 fs-13 align-middle"
              />
              {display}
            </span>
          );
        },
      },
      {
        key: 'default_amount',
        label: 'Default Amount',
        align: 'end',
        headerClassName: 'text-end',
        className: 'text-end',
        render: (value, row) => {
          const amt = value !== undefined && value !== null ? value : row?.default_amount;
          if (amt === undefined || amt === null || amt === '') return '—';
          const isPercentage = row?.calculation_type === 'PERCENTAGE';
          if (isPercentage) {
            return (
              <span className="fw-semibold text-dark fs-13 font-monospace">
                {amt}%
              </span>
            );
          }
          const num = Number(amt);
          return (
            <span className="fw-semibold text-dark fs-13 font-monospace">
              {!isNaN(num) ? formatCurrency(num) : amt}
            </span>
          );
        },
      },
      {
        key: 'max_deduction_amount',
        label: 'Max Limit',
        align: 'end',
        headerClassName: 'text-end',
        className: 'text-end',
        render: (value, row) => {
          const amt = value !== undefined && value !== null ? value : row?.max_deduction_amount;
          if (amt === undefined || amt === null || amt === '') return <span className="text-muted fs-12">—</span>;
          const num = Number(amt);
          return (
            <span className="text-muted fs-13 font-monospace">
              {!isNaN(num) ? formatCurrency(num) : amt}
            </span>
          );
        },
      },
      {
        key: 'is_mandatory',
        label: 'Mandatory',
        align: 'center',
        headerClassName: 'text-center',
        className: 'text-center',
        render: (value, row) => {
          const isMandatory =
            value !== undefined ? Boolean(value) : Boolean(row?.is_mandatory);
          return (
            <span
              className={`badge ${
                isMandatory
                  ? 'bg-danger-subtle text-danger border border-danger-subtle'
                  : 'bg-light text-muted border'
              } px-2 py-1 fs-12 fw-medium`}
            >
              {isMandatory ? 'Mandatory' : 'Optional'}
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
          const active =
            value !== undefined ? Boolean(value) : Boolean(row?.is_active);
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
        label: 'Edit Deduction',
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
        label: 'Delete Deduction',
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

export default useSalaryDeductionTableConfig;
