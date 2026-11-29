'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useForm, useWatch, Controller } from 'react-hook-form';
import { zodResolver } from '@/utils/zodResolver';

import CrudModal from '@/components/crud/CrudModal';
import {
  RHFCompanyFilter,
  RHFDropdown,
  RHFDatePicker,
  RHFTextarea,
} from '@/components/form/rhf';
import AdvanceFormLayout, { AdvanceLimitAside } from '@/components/payroll/advance/AdvanceFormLayout';
import AdvanceAmountField from '@/components/payroll/advance/AdvanceAmountField';
import useAdvanceHeadroom from '@/components/payroll/advance/useAdvanceHeadroom';
import LoanAdjustmentsEditor, { useLoanAdjustments } from '@/components/payroll/advance/LoanAdjustmentsEditor';
import OutstandingSkipsEditor from '@/components/payroll/advance/OutstandingSkipsEditor';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';
import { salaryAdvanceSchema } from '../schemas/salaryAdvanceSchema';
import { applyServerErrors } from '@/utils/applyServerErrors';
import { saveEarlyPayoutDraft } from '@/components/payroll/advance/earlyPayoutDraft';

export default function CreateSalaryAdvanceModal({
  show,
  onHide,
  onSubmit,
  companies = [],
  companyId = '',
  preselectedCompany = '',
  submitting = false,
  formErrors = {},
}) {
  const [selectedCompany, setSelectedCompany] = useState(
    companyId || preselectedCompany || ''
  );
  const activeCompany = selectedCompany || companyId || preselectedCompany;
  const [selectedPeriodInfo, setSelectedPeriodInfo] = useState(null);

  const defaultValues = useMemo(
    () => ({
      employee: '',
      advance_amount: '',
      advance_date: new Date().toISOString().split('T')[0],
      recovery_start_period: '',
      recovery_installments: 1,
      reason: '',
      remarks: '',
    }),
    []
  );

  const form = useForm({
    resolver: zodResolver(salaryAdvanceSchema),
    defaultValues,
  });

  const {
    setValue,
    reset,
    setError,
    control,
  } = form;

  const watchedEmployee = useWatch({ control, name: 'employee' });
  const watchedAmount = useWatch({ control, name: 'advance_amount' });
  const watchedPeriod = useWatch({ control, name: 'recovery_start_period' });
  const watchedReason = useWatch({ control, name: 'reason' });
  const watchedRemarks = useWatch({ control, name: 'remarks' });

  // Loan installments HR skips or reduces for the period; the projection is re-run with them.
  const loanAdjust = useLoanAdjustments({});
  const { setAdjustments } = loanAdjust;
  // Outstandings left out of the limit below. Payroll still collects them.
  const [outstandingSkips, setOutstandingSkips] = useState([]);

  // Headroom calculation
  const headroomState = useAdvanceHeadroom({
    fetcher: ({ employee, period, loans, skips }) =>
      salaryAdvanceApi.getAdvanceHeadroom({
        employeeId: employee,
        recoveryStartPeriod: period,
        loanAdjustments: loans,
        outstandingSkips: skips,
      }),
    params: {
      employee: watchedEmployee,
      period: watchedPeriod,
      loans: loanAdjust.debouncedPayload,
      skips: outstandingSkips,
    },
    enabled: Boolean(show && watchedEmployee && watchedPeriod),
  });

  const headroom = headroomState.data?.headroom;
  const maxRequestable = headroom ? Number(headroom.max_requestable) : null;
  const overCap = maxRequestable !== null && Number(watchedAmount || 0) > maxRequestable;
  const periodBlocked = Boolean(headroomState.data) && !headroom;
  const adjustmentsPending =
    JSON.stringify(loanAdjust.payload) !== JSON.stringify(loanAdjust.debouncedPayload);

  // Active loans & outstandings stay listed while a re-projection loads; a new employee or period starts over.
  const [loans, setLoans] = useState([]);
  const [outstandings, setOutstandings] = useState([]);
  useEffect(() => {
    if (headroom?.loans) setLoans(headroom.loans);
    if (headroom?.outstandings) setOutstandings(headroom.outstandings);
  }, [headroom]);

  useEffect(() => {
    setLoans([]);
    setAdjustments({});
    setOutstandings([]);
    setOutstandingSkips([]);
  }, [watchedEmployee, watchedPeriod, setAdjustments]);

  // Approved payroll run check on the period
  const approvedPayrollRunId =
    selectedPeriodInfo?.raw?.approved_payroll_run_id ||
    selectedPeriodInfo?.approved_payroll_run_id;

  const earlyPayoutRunId =
    approvedPayrollRunId || headroomState.data?.projection?.payroll_run?.id || '';

  const buildEarlyPayoutHref = () => {
    const params = new URLSearchParams();
    if (activeCompany) params.set('company', activeCompany);
    params.set('early_payout_run', earlyPayoutRunId);
    if (watchedEmployee) params.set('early_payout_employee', watchedEmployee);
    return `/salary/employee-early-payouts?${params.toString()}`;
  };

  const handleEarlyPayoutClick = () => {
    saveEarlyPayoutDraft({
      payrollRunId: earlyPayoutRunId,
      employeeId: watchedEmployee,
      reason: watchedReason,
      remarks: watchedRemarks,
    });
  };

  // Reset form when modal opens
  useEffect(() => {
    if (show) {
      setSelectedCompany(companyId || preselectedCompany || '');
      setSelectedPeriodInfo(null);
      setLoans([]);
      setAdjustments({});
      setOutstandings([]);
      setOutstandingSkips([]);
      reset(defaultValues);
    }
  }, [show, companyId, preselectedCompany, reset, defaultValues, setAdjustments]);

  // Apply server errors from parent
  useEffect(() => {
    if (formErrors && Object.keys(formErrors).length > 0) {
      applyServerErrors(formErrors, setError);
    }
  }, [formErrors, setError]);

  const onFormSubmit = (values) => {
    if (approvedPayrollRunId || periodBlocked || overCap) return;
    const payload = {
      employee: values.employee,
      advance_amount: parseFloat(values.advance_amount),
      advance_date: values.advance_date,
      recovery_installments: 1,
      recovery_start_period: String(values.recovery_start_period),
      reason: values.reason.trim(),
      remarks: values.remarks ? values.remarks.trim() : '',
      loan_adjustments: loanAdjust.payload,
      outstanding_skips: outstandingSkips,
      ...(activeCompany ? { company: activeCompany } : {}),
    };

    if (typeof onSubmit === 'function') {
      onSubmit(payload);
    }
  };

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
      title="Create Salary Advance"
      titleIcon="solar:money-bag-broken"
      size="xl"
      form={form}
      onSubmit={onFormSubmit}
      submitting={submitting}
      submitLabel="Create Advance"
      submitDisabled={isSubmitDisabled}
    >
      <AdvanceFormLayout
        aside={
          <AdvanceLimitAside
            ready={Boolean(watchedEmployee && watchedPeriod)}
            prompt="Choose the employee and the pay period the advance is repaid from to see how much they can take."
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
          {/* Company Filter */}
          {companies.length > 0 && (
            <Col md={12}>
              <RHFCompanyFilter
                options={companies}
                value={activeCompany}
                onChange={(c) => {
                  const comp = typeof c === 'object' ? c?.target?.value : c;
                  setSelectedCompany(comp);
                  setValue('employee', '');
                  setValue('recovery_start_period', '');
                }}
              />
            </Col>
          )}

          {/* Employee */}
          <Col md={12}>
            <RHFDropdown
              name="employee"
              type="employee"
              utilsApi={salaryAdvanceApi.getUtils}
              companyId={activeCompany}
              label="Employee"
              placeholder="Select Employee..."
              required
              resetFieldsOnChange={['recovery_start_period']}
            />
          </Col>

          {/* Repaid From (Pay Period) */}
          <Col md={6}>
            <RHFDropdown
              name="recovery_start_period"
              type="pay_period"
              utilsApi={salaryAdvanceApi.getUtils}
              companyId={activeCompany}
              dependencies={watchedEmployee ? { employee: watchedEmployee } : {}}
              label="Repaid From (Pay Period)"
              placeholder="Select Pay Period..."
              required
              onValueChange={(val, option) => {
                setSelectedPeriodInfo(option);
                setAdjustments({});
                setLoans([]);
                setOutstandingSkips([]);
                setOutstandings([]);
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
