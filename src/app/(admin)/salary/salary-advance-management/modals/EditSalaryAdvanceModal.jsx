'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm, useWatch, Controller } from 'react-hook-form';
import { zodResolver } from '@/utils/zodResolver';

import CrudModal from '@/components/crud/CrudModal';
import {
  RHFDropdown,
  RHFDatePicker,
  RHFTextarea,
} from '@/components/form/rhf';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AdvanceFormLayout, { AdvanceLimitAside } from '@/components/payroll/advance/AdvanceFormLayout';
import AdvanceAmountField from '@/components/payroll/advance/AdvanceAmountField';
import useAdvanceHeadroom from '@/components/payroll/advance/useAdvanceHeadroom';
import LoanAdjustmentsEditor, {
  adjustmentsFromSaved,
  useLoanAdjustments,
} from '@/components/payroll/advance/LoanAdjustmentsEditor';
import OutstandingSkipsEditor, { skipsPayload } from '@/components/payroll/advance/OutstandingSkipsEditor';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';
import { editSalaryAdvanceSchema } from '../schemas/salaryAdvanceSchema';
import { applyServerErrors } from '@/utils/applyServerErrors';
import { saveEarlyPayoutDraft } from '@/components/payroll/advance/earlyPayoutDraft';

export default function EditSalaryAdvanceModal({
  show,
  onHide,
  onSubmit,
  record = null,
  companyId = '',
  submitting = false,
  formErrors = {},
}) {
  const activeCompany = companyId || record?.company_id || record?.company || '';
  const [selectedPeriodInfo, setSelectedPeriodInfo] = useState(null);

  const defaultValues = useMemo(
    () => ({
      employee: record?.employee || '',
      advance_amount: record?.advance_amount ? String(record.advance_amount) : '',
      advance_date: record?.advance_date || '',
      recovery_start_period: record?.recovery_start_period ? String(record.recovery_start_period) : '',
      recovery_installments: 1,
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
    reset,
    setError,
    control,
  } = form;

  const watchedAmount = useWatch({ control, name: 'advance_amount' });
  const watchedPeriod = useWatch({ control, name: 'recovery_start_period' });
  const watchedReason = useWatch({ control, name: 'reason' });
  const watchedRemarks = useWatch({ control, name: 'remarks' });

  const employeeId = record?.employee || record?.employee_details?.id;
  const legacyInstallments = Number(record?.recovery_installments || 1) > 1;

  // Loan adjustments & outstanding skips seeded from record
  const loanAdjust = useLoanAdjustments({});
  const { setAdjustments } = loanAdjust;
  const [outstandingSkips, setOutstandingSkips] = useState([]);

  // Headroom calculation excluding this advance
  const headroomState = useAdvanceHeadroom({
    fetcher: ({ employee, period, exclude, loans, skips }) =>
      salaryAdvanceApi.getAdvanceHeadroom({
        employeeId: employee,
        recoveryStartPeriod: period,
        excludeAdvance: exclude,
        loanAdjustments: loans,
        outstandingSkips: skips,
      }),
    params: {
      employee: employeeId,
      period: watchedPeriod,
      exclude: record?.id,
      loans: loanAdjust.debouncedPayload,
      skips: outstandingSkips,
    },
    enabled: Boolean(show && employeeId && watchedPeriod),
  });

  const headroom = headroomState.data?.headroom;
  const maxRequestable = headroom ? Number(headroom.max_requestable) : null;
  const overCap = maxRequestable !== null && Number(watchedAmount || 0) > maxRequestable;
  const periodBlocked = Boolean(headroomState.data) && !headroom;
  const adjustmentsPending =
    JSON.stringify(loanAdjust.payload) !== JSON.stringify(loanAdjust.debouncedPayload);

  // Active loans & outstandings stay listed while a re-projection loads
  const [loans, setLoans] = useState([]);
  const [outstandings, setOutstandings] = useState([]);
  useEffect(() => {
    if (headroom?.loans) setLoans(headroom.loans);
    if (headroom?.outstandings) setOutstandings(headroom.outstandings);
  }, [headroom]);

  // Approved payroll run check
  const approvedPayrollRunId =
    selectedPeriodInfo?.raw?.approved_payroll_run_id ||
    selectedPeriodInfo?.approved_payroll_run_id;

  const earlyPayoutRunId =
    approvedPayrollRunId || headroomState.data?.projection?.payroll_run?.id || '';

  const buildEarlyPayoutHref = () => {
    const params = new URLSearchParams();
    if (activeCompany) params.set('company', activeCompany);
    params.set('early_payout_run', earlyPayoutRunId);
    if (employeeId) params.set('early_payout_employee', employeeId);
    return `/salary/employee-early-payouts?${params.toString()}`;
  };

  const handleEarlyPayoutClick = () => {
    saveEarlyPayoutDraft({
      payrollRunId: earlyPayoutRunId,
      employeeId,
      reason: watchedReason,
      remarks: watchedRemarks,
    });
  };

  // Reset form when record or show changes
  useEffect(() => {
    if (show && record) {
      setSelectedPeriodInfo(null);
      reset({
        employee: String(record.employee || ''),
        advance_amount: record.advance_amount ? String(record.advance_amount) : '',
        advance_date: record.advance_date || '',
        recovery_start_period: record.recovery_start_period ? String(record.recovery_start_period) : '',
        recovery_installments: 1,
        reason: record.reason || '',
        remarks: record.remarks || '',
      });
      setAdjustments(adjustmentsFromSaved(record.loan_adjustments || []));
      setLoans([]);
      setOutstandingSkips(skipsPayload(record.outstanding_skips || []));
      setOutstandings([]);
    }
  }, [show, record, reset, setAdjustments]);

  // Apply server errors from parent
  useEffect(() => {
    if (formErrors && Object.keys(formErrors).length > 0) {
      applyServerErrors(formErrors, setError);
    }
  }, [formErrors, setError]);

  const onFormSubmit = (values) => {
    if (approvedPayrollRunId || periodBlocked || overCap) return;
    const payload = {
      advance_amount: parseFloat(values.advance_amount),
      advance_date: values.advance_date,
      recovery_installments: 1,
      recovery_start_period: String(values.recovery_start_period),
      reason: values.reason.trim(),
      remarks: values.remarks ? values.remarks.trim() : '',
      loan_adjustments: loanAdjust.payload,
      outstanding_skips: outstandingSkips,
    };

    if (typeof onSubmit === 'function') {
      onSubmit(payload);
    }
  };

  const empName = record?.employee_details?.employee_full_name || record?.employee_name || '—';
  const empCode = record?.employee_details?.employee_id || record?.employee || '';

  const isSubmitDisabled =
    submitting ||
    Boolean(approvedPayrollRunId) ||
    periodBlocked ||
    overCap ||
    headroomState.loading ||
    adjustmentsPending;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Salary Advance"
      titleIcon="solar:money-bag-broken"
      size="xl"
      form={form}
      onSubmit={onFormSubmit}
      submitting={submitting}
      submitLabel="Update Advance"
      submitDisabled={isSubmitDisabled}
    >
      <AdvanceFormLayout
        aside={
          <AdvanceLimitAside
            ready={Boolean(employeeId && watchedPeriod)}
            prompt="Choose the pay period the advance is repaid from to see how much can be taken."
            headroomState={headroomState}
            amount={watchedAmount}
            periodName={selectedPeriodInfo?.label || selectedPeriodInfo?.period_name}
            approvedPayrollRunId={approvedPayrollRunId}
            earlyPayoutHref={buildEarlyPayoutHref()}
            onEarlyPayoutClick={handleEarlyPayoutClick}
            subject="This employee is"
          />
        }
      >
        <Row className="g-3">
          {/* Read-only Employee Context Card */}
          <Col md={12}>
            <div className="p-3 rounded border bg-light-subtle d-flex align-items-center justify-content-between">
              <div>
                <span className="text-muted fs-11 text-uppercase fw-semibold d-block">Employee</span>
                <span className="fw-semibold text-dark fs-14">{empName}</span>
                {empCode && (
                  <span className="ms-2 badge bg-primary-subtle text-primary font-monospace">
                    {empCode}
                  </span>
                )}
              </div>
              {record?.company_name && (
                <span className="badge bg-secondary-subtle text-secondary fs-12">
                  {record.company_name}
                </span>
              )}
            </div>
          </Col>

          {/* Legacy multi-installment warning */}
          {legacyInstallments && (
            <Col md={12}>
              <div className="rounded-3 border p-2 px-3 fs-13 d-flex align-items-start gap-2 bg-info-subtle border-info-subtle">
                <IconifyIcon icon="solar:info-circle-broken" className="text-info fs-18 flex-shrink-0" />
                <span>
                  This draft was raised over {record.recovery_installments} instalments. Advances are now
                  repaid in full from one pay period&apos;s salary — saving switches it to that.
                </span>
              </div>
            </Col>
          )}

          {/* Repaid From (Pay Period) */}
          <Col md={6}>
            <RHFDropdown
              name="recovery_start_period"
              type="pay_period"
              utilsApi={salaryAdvanceApi.getUtils}
              companyId={activeCompany}
              dependencies={employeeId ? { employee: employeeId } : {}}
              label="Repaid From (Pay Period)"
              placeholder="Select Pay Period..."
              required
              onValueChange={(val, option) => {
                setSelectedPeriodInfo(option);
                if (String(val) !== String(watchedPeriod)) {
                  setAdjustments({});
                  setLoans([]);
                  setOutstandingSkips([]);
                  setOutstandings([]);
                }
              }}
            />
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

          {/* Loan Adjustments Editor */}
          {loans.length > 0 && !approvedPayrollRunId && (
            <Col md={12}>
              <LoanAdjustmentsEditor
                loans={loans}
                adjustments={loanAdjust.adjustments}
                onChange={setAdjustments}
                periodName={selectedPeriodInfo?.label || selectedPeriodInfo?.period_name}
                disabled={submitting}
              />
              {formErrors.loan_adjustments && (
                <div className="text-danger mt-1 small fw-semibold">
                  {[].concat(formErrors.loan_adjustments).join(' ')}
                </div>
              )}
            </Col>
          )}

          {/* Outstanding Deductions Skip Editor */}
          {outstandings.length > 0 && !approvedPayrollRunId && (
            <Col md={12}>
              <OutstandingSkipsEditor
                items={outstandings}
                skips={outstandingSkips}
                onChange={setOutstandingSkips}
                periodName={selectedPeriodInfo?.label || selectedPeriodInfo?.period_name}
                disabled={submitting}
              />
              {formErrors.outstanding_skips && (
                <div className="text-danger mt-1 small fw-semibold">
                  {[].concat(formErrors.outstanding_skips).join(' ')}
                </div>
              )}
            </Col>
          )}

          {/* Advance Amount */}
          <Col md={12}>
            <Controller
              name="advance_amount"
              control={control}
              render={({ field, fieldState }) => (
                <AdvanceAmountField
                  value={field.value}
                  onChange={field.onChange}
                  maxRequestable={maxRequestable}
                  bindingConstraint={headroom?.binding_constraint}
                  error={fieldState.error?.message}
                  serverError={formErrors.advance_amount}
                  disabled={Boolean(approvedPayrollRunId) || periodBlocked}
                />
              )}
            />
          </Col>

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
      </AdvanceFormLayout>
    </CrudModal>
  );
}
