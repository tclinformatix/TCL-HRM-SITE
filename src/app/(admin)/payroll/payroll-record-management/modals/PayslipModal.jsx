'use client';

import React from 'react';
import { Alert, Spinner, Table } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { AppButton, AppModal, KpiStrip, StatusBadge, formatDateText } from '@/core';
import PaymentStatusBadge from '@/components/payroll/PaymentStatusBadge';
import { PayrollBreakdownView } from '@/components/payroll/PayrollBreakdownView';
import { PAYROLL_RECORD_MANAGEMENT_CONFIG } from '../config/module.config';
import { useDownload } from '../hooks/useDownload';
import { payrollRecordApi } from '../utils/payrollRecordApi';
import { taka } from '../utils/recordFormat';

const ATTENDANCE = [
  ['working_days', 'Working Days', 'secondary'],
  ['present', 'Present', 'success'],
  ['late', 'Late', 'warning'],
  ['half_day', 'Half Day', 'warning'],
  ['absent', 'Absent', 'danger'],
  ['on_leave', 'On Leave', 'info'],
  ['unrecorded', 'Unrecorded', 'secondary'],
];

function Payments({ payments }) {
  if (payments.length === 0) return null;
  return (
    <div className="mt-3">
      <h6 className="fw-semibold mb-2">Payments</h6>
      <Table responsive size="sm" className="mb-0 align-middle">
        <thead className="table-light">
          <tr>
            <th>Date</th>
            <th>Method</th>
            <th>Status</th>
            <th className="text-end">Amount</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((payment) => (
            <tr key={payment.id}>
              <td>{payment.payment_date ? formatDateText(payment.payment_date) : '—'}</td>
              <td>{payment.payment_method || '—'}</td>
              <td>
                <StatusBadge value={payment.status?.toLowerCase()} />
              </td>
              <td className="text-end font-monospace">{taka(payment.amount)}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </div>
  );
}

/**
 * One employee's payslip: earnings, deductions, attendance, payments and any hold.
 *
 * My Payroll shows it from the employee's own endpoints: it passes its own `queryKey` and
 * `loadPayslip`, and `openPayslip` to open the PDF instead of downloading HR's copy.
 */
export default function PayslipModal({
  record,
  companyId,
  canExport,
  onHide,
  queryKey = PAYROLL_RECORD_MANAGEMENT_CONFIG.queryKey,
  loadPayslip = payrollRecordApi.payslip,
  openPayslip = null,
}) {
  const { downloading, download } = useDownload();
  const { data, isLoading, error } = useQuery({
    queryKey: [queryKey, 'payslip', record?.id],
    queryFn: () => loadPayslip(record.id),
    enabled: Boolean(record?.id),
    staleTime: 30 * 1000,
  });
  const run = record?.run;

  const downloadPayslip = () =>
    download(() =>
      payrollRecordApi.downloadPayslips({ companyId, run, employeeId: record.employee_id })
    );

  return (
    <AppModal
      show={Boolean(record)}
      onHide={onHide}
      size="xl"
      fullscreen="md-down"
      title={record ? `${record.employee_name} (${record.employee_id})` : ''}
      showSubmit={false}
      cancelLabel="Close"
      extraFooterContent={
        canExport && run?.is_final ? (
          <AppButton
            variant="outline-primary"
            icon="solar:download-broken"
            loading={downloading}
            onClick={openPayslip ? () => openPayslip(record) : downloadPayslip}
          >
            {openPayslip ? 'Payslip PDF' : 'Download payslip'}
          </AppButton>
        ) : null
      }
    >
      {isLoading && (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" role="status" aria-label="Loading payslip" />
        </div>
      )}
      {error && (
        <Alert variant="danger" className="mb-0">
          {error.message || 'Failed to load this payslip.'}
        </Alert>
      )}
      {data && (
        <>
          <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
            <span className="fw-semibold">{run.run_name}</span>
            <span className="text-muted">{run.pay_period.period_name}</span>
            <StatusBadge value={run.status.toLowerCase()} status_display={run.status_display} />
            <PaymentStatusBadge
              status={data.record.payment_status}
              onHold={Boolean(data.hold)}
            />
          </div>

          {!run.is_final && (
            <Alert variant="warning" className="py-2 fs-13">
              This run is not finalized, so these figures can still change.
            </Alert>
          )}
          {data.hold && (
            <Alert variant="danger" className="py-2 fs-13">
              {data.hold.category ? (
                <>
                  <strong>On hold: {data.hold.category}.</strong> {data.hold.reason}
                </>
              ) : (
                <>
                  <strong>This salary is on hold.</strong> Please ask HR about it.
                </>
              )}
              {data.hold.held_by && (
                <span className="text-muted ms-1">
                  Held by {data.hold.held_by} on {formatDateText(data.hold.held_at)}.
                </span>
              )}
            </Alert>
          )}

          <KpiStrip
            className="mb-3"
            minWidth={100}
            items={ATTENDANCE.map(([key, label, variant]) => ({
              key,
              label,
              value: Number(data.attendance[key] || 0),
              variant,
            }))}
          />

          <PayrollBreakdownView
            breakdown={data.breakdown}
            payrollRunName={run.run_name}
            payPeriodName={run.pay_period.period_name}
            title="Payslip"
          />

          <Payments payments={data.payments} />

          {data.remarks && (
            <p className="text-muted fs-13 mt-3 mb-0">
              <strong>Remarks:</strong> {data.remarks}
            </p>
          )}
        </>
      )}
    </AppModal>
  );
}
