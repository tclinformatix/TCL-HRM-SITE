import { useMemo } from 'react';
import { Badge } from 'react-bootstrap';
import {
  defineColumn,
  StatusBadge,
  formatDateText,
  formatCurrency,
} from '@/core';

export const useEmployeeBenefitTableConfig = () => {
  const columns = useMemo(
    () => [
      defineColumn({
        key: 'employee',
        label: 'Employee',
        underlineOnHover: true,
        align: 'left',
        minWidth: 200,
        render: (_, row) => (
          <div className="d-flex flex-column">
            <span className="fw-semibold text-body-emphasis fs-13">
              {row?.employee_full_name || '—'}
            </span>
            <div className="d-flex align-items-center gap-1 text-muted fs-11">
              <span className="font-monospace text-primary fw-medium">
                {row?.employee_code || row?.employee || ''}
              </span>
            </div>
          </div>
        ),
      }),
      defineColumn({
        key: 'allowance_name',
        label: 'Benefit / Allowance',
        align: 'left',
        minWidth: 180,
        render: (val, row) => (
          <div className="d-flex flex-column">
            <span className="fw-medium text-body-emphasis fs-13">
              {val || row?.allowance_name || '—'}
            </span>
            {row?.allowance_code && (
              <span className="text-muted fs-11 font-monospace">{row.allowance_code}</span>
            )}
          </div>
        ),
      }),
      defineColumn({
        key: 'calculation_type',
        label: 'Calculation Type',
        align: 'center',
        minWidth: 130,
        render: (val) => (
          <span className="badge bg-body-tertiary text-secondary border px-2 py-1 fs-11 font-monospace">
            {val || 'FIXED'}
          </span>
        ),
      }),
      defineColumn({
        key: 'amount',
        label: 'Amount',
        align: 'right',
        minWidth: 120,
        render: (val) => (
          <span className="fw-semibold text-body-emphasis font-monospace fs-13">
            {formatCurrency(val)}
          </span>
        ),
      }),
      defineColumn({
        key: 'effective_period',
        label: 'Effective Period',
        align: 'center',
        minWidth: 150,
        render: (_, row) => (
          <div className="d-flex flex-column align-items-center">
            <span className="text-body-emphasis fs-12 font-monospace fw-medium">
              {row?.effective_from ? formatDateText(row.effective_from) : '—'}
            </span>
            <span className="text-muted fs-11">
              to {row?.effective_to ? formatDateText(row.effective_to) : 'Present'}
            </span>
          </div>
        ),
      }),
      defineColumn({
        key: 'is_taxable',
        label: 'Taxable',
        align: 'center',
        minWidth: 100,
        render: (val) =>
          val ? (
            <Badge bg="warning-subtle" className="text-warning border border-warning-subtle px-2 py-1 fs-11">
              Taxable
            </Badge>
          ) : (
            <Badge bg="success-subtle" className="text-success border border-success-subtle px-2 py-1 fs-11">
              Exempt
            </Badge>
          ),
      }),
      defineColumn({
        key: 'is_active',
        label: 'Status',
        align: 'center',
        minWidth: 100,
        render: (val) => <StatusBadge value={val ? 'ACTIVE' : 'INACTIVE'} />,
      }),
    ],
    []
  );

  return { columns };
};

export default useEmployeeBenefitTableConfig;
