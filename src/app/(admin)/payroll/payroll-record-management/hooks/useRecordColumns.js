import React, { useMemo } from 'react';
import {
  EmployeeCell,
  IconifyIcon,
  StatusBadge,
  defineColumn,
  formatDateText,
} from '@/core';
import PaymentStatusBadge from '@/components/payroll/PaymentStatusBadge';
import { taka } from '../utils/recordFormat';

const money = (key, label, className = '') =>
  defineColumn({
    key,
    label,
    align: 'right',
    render: (value) => (
      <span className={`font-monospace text-nowrap ${className}`.trim()}>{taka(value)}</span>
    ),
  });

/**
 * Columns for a list of payroll records.
 *
 * @param {'period'|'run'|'employee'} mode - an employee's history names periods, not people
 * @param {Record<string, Array>} [syncIssues] - open sync issues by employee, from the run banner
 */
export const useRecordColumns = ({ mode, syncIssues = null }) =>
  useMemo(() => {
    const identity =
      mode === 'employee'
        ? [
            defineColumn({
              key: 'pay_period',
              label: 'Pay Period',
              render: (_value, row) => (
                <div style={{ maxWidth: 260, whiteSpace: 'normal' }}>
                  <div className="fw-semibold text-body">{row.run.pay_period.period_name}</div>
                  <small className="text-muted">{row.run.run_name}</small>
                </div>
              ),
            }),
            defineColumn({
              key: 'location',
              label: 'Paid At',
              render: (value, row) => (
                <div>
                  <div>{value || '—'}</div>
                  <small className="text-muted">
                    {[row.department, row.designation].filter(Boolean).join(' • ')}
                  </small>
                </div>
              ),
            }),
          ]
        : [
            defineColumn({
              key: 'employee_name',
              label: 'Employee',
              render: (_value, row) => {
                const issues = syncIssues?.[row.employee_id] || [];
                return (
                  <div className="d-flex align-items-start gap-1">
                    <EmployeeCell
                      name={row.employee_name}
                      employeeId={row.employee_id}
                      department={row.department}
                      designation={row.designation}
                    />
                    {issues.length > 0 && (
                      <IconifyIcon
                        icon="solar:refresh-circle-bold-duotone"
                        className="text-warning flex-shrink-0"
                        title={`Changed after calculation: ${issues
                          .map((issue) => issue.source_label)
                          .join(', ')}`}
                      />
                    )}
                  </div>
                );
              },
            }),
            defineColumn({
              key: 'location',
              label: mode === 'period' ? 'Location / Run' : 'Location',
              render: (value, row) => (
                <div style={{ maxWidth: 200 }}>
                  <div>{value || '—'}</div>
                  {mode === 'period' && (
                    <small className="text-muted d-block text-truncate" title={row.run.run_name}>
                      {row.run.run_name}
                    </small>
                  )}
                </div>
              ),
            }),
          ];

    return [
      ...identity,
      money('monthly_total', 'Total Monthly Salary'),
      money('deductions_total', 'Deductions', 'text-danger'),
      money('net_payable', 'Net Payable', 'fw-bold text-success'),
      money('outstanding', 'Still Due'),
      defineColumn({
        key: 'payment_status',
        label: 'Payment',
        render: (value, row) => (
          <div>
            <PaymentStatusBadge status={value} onHold={row.on_hold} />
            {row.payment_date && (
              <small className="text-muted d-block mt-1 text-nowrap">
                {formatDateText(row.payment_date)}
              </small>
            )}
          </div>
        ),
      }),
      ...(mode === 'run'
        ? []
        : [
            defineColumn({
              key: 'run_status',
              label: 'Run Status',
              render: (_value, row) => (
                <StatusBadge
                  value={row.run.status.toLowerCase()}
                  status_display={row.run.status_display}
                />
              ),
            }),
          ]),
    ];
  }, [mode, syncIssues]);

export default useRecordColumns;
