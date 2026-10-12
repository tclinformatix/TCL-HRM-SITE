'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Card } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@/utils/zodResolver';

import CrudModal from '@/components/crud/CrudModal';
import {
  RHFDropdown,
  RHFCurrencyInput,
  RHFDatePicker,
  RHFNumberInput,
  RHFTextarea,
} from '@/components/form/rhf';
import EarlyPayoutEligibleNotice from '@/components/payroll/EarlyPayoutEligibleNotice';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';
import { editSalaryAdvanceSchema } from '../schemas/salaryAdvanceSchema';
import { formatCurrency } from '@/utils/numberFormatter';
import { applyServerErrors } from '@/utils/applyServerErrors';

export default function EditSalaryAdvanceModal({
  show,
  onHide,
  onSubmit,
  record = null,
  companyId = '',
  submitting = false,
  formErrors = {},
  onSuccess,
}) {
  const activeCompany = companyId || record?.company_id || record?.company || '';
  const [selectedPeriodInfo, setSelectedPeriodInfo] = useState(null);

  const defaultValues = useMemo(
    () => ({
      employee: record?.employee || '',
      advance_amount: record?.advance_amount || '',
      advance_date: record?.advance_date || '',
      recovery_start_period: record?.recovery_start_period || '',
      recovery_installments: record?.recovery_installments || 1,
      reason: record?.reason || '',
      remarks: record?.remarks || '',
    }),
    [record]
  );

  const form = useForm({
    resolver: zodResolver(editSalaryAdvanceSchema),
    defaultValues,
  });

  const {
    setValue,
    reset,
    setError,
    control,
    formState: { errors },
  } = form;

  const watchedAmount = useWatch({ control, name: 'advance_amount' });
  const watchedInstallments = useWatch({ control, name: 'recovery_installments' });
  const watchedPeriod = useWatch({ control, name: 'recovery_start_period' });
  const watchedReason = useWatch({ control, name: 'reason' });
  const watchedRemarks = useWatch({ control, name: 'remarks' });

  // Reset form when record or show changes
  useEffect(() => {
    if (show && record) {
      setSelectedPeriodInfo(null);
      reset({
        employee: String(record.employee || ''),
        advance_amount: record.advance_amount ? String(record.advance_amount) : '',
        advance_date: record.advance_date || '',
        recovery_start_period: record.recovery_start_period ? String(record.recovery_start_period) : '',
        recovery_installments: record.recovery_installments || 1,
        reason: record.reason || '',
        remarks: record.remarks || '',
      });
    }
  }, [show, record, reset]);

  // Apply server errors from parent
  useEffect(() => {
    if (formErrors && Object.keys(formErrors).length > 0) {
      applyServerErrors(formErrors, setError);
    }
  }, [formErrors, setError]);

  // Calculated installment projection
  const installmentAmount = useMemo(() => {
    const amt = parseFloat(watchedAmount) || 0;
    const inst = parseInt(watchedInstallments, 10) || 1;
    if (amt > 0 && inst > 0) {
      return (amt / inst).toFixed(2);
    }
    return '0.00';
  }, [watchedAmount, watchedInstallments]);

  // Check if period's payroll is already approved
  const approvedPayrollRunId = record?.employee && selectedPeriodInfo?.raw?.approved_payroll_run_id;

  const buildEarlyPayoutHref = () => {
    const params = new URLSearchParams();
    if (activeCompany) params.set('company', activeCompany);
    if (approvedPayrollRunId) params.set('early_payout_run', approvedPayrollRunId);
    if (record?.employee) params.set('early_payout_employee', record.employee);
    if (watchedReason?.trim()) params.set('early_payout_reason', watchedReason.trim());
    if (watchedRemarks?.trim()) params.set('early_payout_remarks', watchedRemarks.trim());
    return `/salary/employee-early-payouts?${params.toString()}`;
  };

  const handleSubmit = (values) => {
    if (approvedPayrollRunId) return;
    const payload = {
      advance_amount: String(values.advance_amount),
      advance_date: values.advance_date,
      recovery_start_period: values.recovery_start_period,
      recovery_installments: parseInt(values.recovery_installments, 10),
      reason: values.reason.trim(),
      remarks: values.remarks ? values.remarks.trim() : '',
    };

    if (typeof onSubmit === 'function') {
      onSubmit(payload);
    }
  };

  const empName = record?.employee_details?.employee_full_name || record?.employee_name || '—';
  const empId = record?.employee_details?.employee_id || record?.employee || '';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Salary Advance"
      titleIcon="solar:money-bag-broken"
      size="lg"
      form={form}
      onSubmit={handleSubmit}
      submitting={submitting}
      submitLabel="Update Advance"
      submitDisabled={Boolean(approvedPayrollRunId)}
    >
      <Row className="g-3">
        {/* Read-only Employee Context Card */}
        <Col md={12}>
          <div className="p-3 rounded border bg-light-subtle d-flex align-items-center justify-content-between">
            <div>
              <span className="text-muted fs-11 text-uppercase fw-semibold d-block">Employee</span>
              <span className="fw-semibold text-dark fs-14">{empName}</span>
              {empId && <span className="ms-2 badge bg-primary-subtle text-primary font-monospace">{empId}</span>}
            </div>
            {record?.company_name && (
              <span className="badge bg-secondary-subtle text-secondary fs-12">
                {record.company_name}
              </span>
            )}
          </div>
        </Col>

        {/* Advance Date */}
        <Col md={6}>
          <RHFDatePicker
            name="advance_date"
            label="Advance Date"
            placeholder="YYYY-MM-DD"
            maxDate={new Date().toISOString().split('T')[0]}
            required
          />
        </Col>

        {/* Advance Amount */}
        <Col md={6}>
          <RHFCurrencyInput
            name="advance_amount"
            label="Advance Amount"
            placeholder="e.g. 15,000"
            required
          />
        </Col>

        {/* Recovery Installments */}
        <Col md={6}>
          <RHFNumberInput
            name="recovery_installments"
            label="Recovery Installments"
            placeholder="Number of installments (e.g. 1)"
            min={1}
            max={120}
            required
          />
        </Col>

        {/* Recovery Start Period */}
        <Col md={6}>
          <RHFDropdown
            name="recovery_start_period"
            type="pay_period"
            utilsApi={salaryAdvanceApi.getUtils}
            companyId={activeCompany}
            dependencies={record?.employee ? { employee: record.employee } : {}}
            label="Recovery Start Pay Period"
            placeholder="Select Pay Period..."
            required
            onValueChange={(val, option) => {
              setSelectedPeriodInfo(option);
            }}
          />
        </Col>

        {/* Early Payout Notice if Period Payroll is already approved */}
        {approvedPayrollRunId && (
          <Col md={12}>
            <EarlyPayoutEligibleNotice href={buildEarlyPayoutHref()} />
          </Col>
        )}

        {/* Installment Projection Tile */}
        {parseFloat(watchedAmount) > 0 && (
          <Col md={12}>
            <Card className="bg-light-subtle border">
              <Card.Body className="py-2 px-3 d-flex align-items-center justify-content-between">
                <div>
                  <span className="text-muted fs-12 fw-medium">Projected Monthly Deduction</span>
                  <div className="fs-11 text-muted">
                    Total: {formatCurrency(watchedAmount)} across {watchedInstallments || 1} installment(s)
                  </div>
                </div>
                <div className="fs-16 fw-bold font-monospace text-primary">
                  {formatCurrency(installmentAmount)} / mo
                </div>
              </Card.Body>
            </Card>
          </Col>
        )}

        {/* Reason for Advance */}
        <Col md={12}>
          <RHFTextarea
            name="reason"
            label="Reason for Advance"
            placeholder="Specify reason for advance..."
            rows={2}
            required
          />
        </Col>

        {/* Remarks */}
        <Col md={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks (Optional)"
            placeholder="Additional comments or notes..."
            rows={2}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
