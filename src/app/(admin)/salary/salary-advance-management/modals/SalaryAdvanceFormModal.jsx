'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDatePicker,
  RHFDropdown,
  RHFTextarea,
  applyServerErrors,
  subAnchor,
  todayDhaka,
  zodResolver,
} from '@/core';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import AdvanceFormLayout, { AdvanceLimitAside } from '@/components/payroll/advance/AdvanceFormLayout';
import AdvanceAmountField from '@/components/payroll/advance/AdvanceAmountField';
import useAdvanceHeadroom from '@/components/payroll/advance/useAdvanceHeadroom';
import LoanAdjustmentsEditor, {
  adjustmentsFromSaved,
  useLoanAdjustments,
} from '@/components/payroll/advance/LoanAdjustmentsEditor';
import OutstandingSkipsEditor, { skipsPayload } from '@/components/payroll/advance/OutstandingSkipsEditor';
import { saveEarlyPayoutDraft } from '@/components/payroll/advance/earlyPayoutDraft';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';
import { editSalaryAdvanceSchema, salaryAdvanceSchema } from '../schemas/salaryAdvanceSchema';

/**
 * Shared Create / Edit Salary Advance Modal for HR management.
 * Parameterized by `mode` ('create' | 'edit') to eliminate duplicate headroom,
 * loan adjustment, outstanding skip, and early-payout handoff logic.
 */
export default function SalaryAdvanceFormModal({
  mode = 'create',
  show,
  onHide,
  onSubmit,
  companies = [],
  companyId = '',
  preselectedCompany = '',
  record = null,
  submitting = false,
  formErrors = {},
  guideId,
}) {
  const isEdit = mode === 'edit';
  const [selectedPeriodInfo, setSelectedPeriodInfo] = useState(null);
  const previousPeriodRef = useRef('');

  const initialCompany = isEdit
    ? String(companyId || record?.company_id || record?.company || '')
    : String(companyId || preselectedCompany || '');

  const defaultValues = useMemo(
    () =>
      isEdit
        ? {
            company: initialCompany,
            employee: record?.employee ? String(record.employee) : '',
            advance_amount: record?.advance_amount ? String(record.advance_amount) : '',
            advance_date: record?.advance_date || '',
            recovery_start_period: record?.recovery_start_period
              ? String(record.recovery_start_period)
              : '',
            recovery_installments: 1,
            reason: record?.reason || '',
            remarks: record?.remarks || '',
          }
        : {
            company: initialCompany,
            employee: '',
            advance_amount: '',
            advance_date: todayDhaka(),
            recovery_start_period: '',
            recovery_installments: 1,
            reason: '',
            remarks: '',
          },
    [isEdit, initialCompany, record]
  );

  const form = useForm({
    resolver: zodResolver(isEdit ? editSalaryAdvanceSchema : salaryAdvanceSchema),
    defaultValues,
  });

  const { setValue, reset, setError, control } = form;

  const watchedCompany = useWatch({ control, name: 'company' });
  const watchedEmployee = useWatch({ control, name: 'employee' });
  const watchedAmount = useWatch({ control, name: 'advance_amount' });
  const watchedPeriod = useWatch({ control, name: 'recovery_start_period' });
  const watchedReason = useWatch({ control, name: 'reason' });
  const watchedRemarks = useWatch({ control, name: 'remarks' });

  const activeCompany = String(watchedCompany || initialCompany || '');
  const activeEmployeeId = isEdit
    ? record?.employee || record?.employee_details?.id || ''
    : watchedEmployee;
  const legacyInstallments = isEdit && Number(record?.recovery_installments || 1) > 1;

  // Loan installments HR skips or reduces for the period; the projection re-runs with them.
  const loanAdjust = useLoanAdjustments({});
  const { setAdjustments } = loanAdjust;
  const [outstandingSkips, setOutstandingSkips] = useState([]);

  const headroomState = useAdvanceHeadroom({
    fetcher: ({ employee, period, exclude, loans, skips }) =>
      salaryAdvanceApi.getAdvanceHeadroom({
        employeeId: employee,
        recoveryStartPeriod: period,
        ...(exclude ? { excludeAdvance: exclude } : {}),
        loanAdjustments: loans,
        outstandingSkips: skips,
      }),
    params: {
      employee: activeEmployeeId,
      period: watchedPeriod,
      exclude: isEdit ? record?.id : undefined,
      loans: loanAdjust.debouncedPayload,
      skips: outstandingSkips,
    },
    enabled: Boolean(show && activeEmployeeId && watchedPeriod),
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

  // Reset form and adjustment states whenever modal opens
  useEffect(() => {
    if (!show) return;
    if (isEdit && !record) return;

    setSelectedPeriodInfo(null);
    previousPeriodRef.current = defaultValues.recovery_start_period || '';
    reset(defaultValues);
    setLoans([]);
    setOutstandings([]);

    if (isEdit && record) {
      setAdjustments(adjustmentsFromSaved(record.loan_adjustments || []));
      setOutstandingSkips(skipsPayload(record.outstanding_skips || []));
    } else {
      setAdjustments({});
      setOutstandingSkips([]);
    }
  }, [show, isEdit, record, defaultValues, reset, setAdjustments]);

  // In create mode, selecting another employee starts adjustments over cleanly
  const previousEmployeeRef = useRef('');
  useEffect(() => {
    if (isEdit) return;
    const nextEmp = String(watchedEmployee || '');
    if (previousEmployeeRef.current !== nextEmp) {
      previousEmployeeRef.current = nextEmp;
      setLoans([]);
      setAdjustments({});
      setOutstandings([]);
      setOutstandingSkips([]);
    }
  }, [isEdit, watchedEmployee, setAdjustments]);

  // Apply external server validation errors
  useEffect(() => {
    if (formErrors && Object.keys(formErrors).length > 0) {
      applyServerErrors(formErrors, setError);
    }
  }, [formErrors, setError]);

  const approvedPayrollRunId =
    selectedPeriodInfo?.raw?.approved_payroll_run_id ||
    selectedPeriodInfo?.approved_payroll_run_id;

  const earlyPayoutRunId =
    approvedPayrollRunId || headroomState.data?.projection?.payroll_run?.id || '';

  const resolvedPeriodName =
    selectedPeriodInfo?.label ||
    selectedPeriodInfo?.period_name ||
    (isEdit ? record?.recovery_period_name || record?.recovery_start_period_name : '');

  const buildEarlyPayoutHref = () => {
    const params = new URLSearchParams();
    if (activeCompany) params.set('company', activeCompany);
    if (earlyPayoutRunId) params.set('early_payout_run', earlyPayoutRunId);
    if (activeEmployeeId) params.set('early_payout_employee', String(activeEmployeeId));
    return `/salary/employee-early-payouts?${params.toString()}`;
  };

  const handleEarlyPayoutClick = () => {
    saveEarlyPayoutDraft({
      payrollRunId: earlyPayoutRunId,
      employeeId: activeEmployeeId,
      reason: watchedReason,
      remarks: watchedRemarks,
    });
  };

  const handlePeriodChange = (val, option) => {
    const nextPeriod = String(val || '');
    setSelectedPeriodInfo(option || null);
    if (previousPeriodRef.current !== nextPeriod) {
      previousPeriodRef.current = nextPeriod;
      setAdjustments({});
      setLoans([]);
      setOutstandingSkips([]);
      setOutstandings([]);
    }
  };

  const onFormSubmit = (values) => {
    if (approvedPayrollRunId || periodBlocked || overCap) return;
    const payload = {
      ...(isEdit ? {} : { employee: values.employee }),
      advance_amount: parseFloat(values.advance_amount),
      advance_date: values.advance_date,
      recovery_installments: 1,
      recovery_start_period: String(values.recovery_start_period),
      reason: values.reason.trim(),
      remarks: values.remarks ? values.remarks.trim() : '',
      loan_adjustments: loanAdjust.payload,
      outstanding_skips: outstandingSkips,
      ...(!isEdit && activeCompany ? { company: activeCompany } : {}),
    };

    if (typeof onSubmit === 'function') {
      onSubmit(payload, form);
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
      title={isEdit ? 'Edit Salary Advance' : 'Create Salary Advance'}
      titleIcon="solar:money-bag-broken"
      size="xl"
      form={form}
      onSubmit={onFormSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Update Advance' : 'Create Advance'}
      submitDisabled={isSubmitDisabled}
      guideId={guideId}
    >
      <AdvanceFormLayout
        aside={
          <AdvanceLimitAside
            ready={Boolean(activeEmployeeId && watchedPeriod)}
            prompt={
              isEdit
                ? 'Choose the pay period the advance is repaid from to see how much can be taken.'
                : 'Choose the employee and the pay period the advance is repaid from to see how much they can take.'
            }
            headroomState={headroomState}
            amount={watchedAmount}
            periodName={resolvedPeriodName}
            approvedPayrollRunId={approvedPayrollRunId}
            earlyPayoutHref={buildEarlyPayoutHref()}
            onEarlyPayoutClick={handleEarlyPayoutClick}
            subject="This employee is"
          />
        }
      >
        <Row className="g-3">
          {/* Company */}
          <RHFCompanyField
            name="company"
            isEdit={isEdit}
            record={record}
            utilsApi={salaryAdvanceApi.getUtils}
            companies={companies}
            wrapCol={true}
            col={12}
            resetFieldsOnChange={['employee', 'recovery_start_period']}
            onValueChange={() => {
              if (!isEdit) {
                setSelectedPeriodInfo(null);
                setValue('employee', '');
                setValue('recovery_start_period', '');
              }
            }}
          />

          {/* Employee Context */}
          {isEdit ? (
            <Col md={12}>
              <div className="p-3 rounded border bg-body-tertiary d-flex align-items-center justify-content-between">
                <div>
                  <span className="text-muted fs-11 text-uppercase fw-semibold d-block">
                    Employee
                  </span>
                  <span className="fw-semibold text-body-emphasis fs-14">{empName}</span>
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
          ) : (
            <Col md={12} {...subAnchor(guideId, 'field.employee')}>
              <RHFDropdown
                name="employee"
                type="employee"
                utilsApi={salaryAdvanceApi.getUtils}
                companyId={activeCompany}
                label="Employee"
                placeholder="Select Employee..."
                required
                resetFieldsOnChange={['recovery_start_period']}
                onValueChange={() => {
                  setSelectedPeriodInfo(null);
                  previousPeriodRef.current = '';
                }}
              />
            </Col>
          )}

          {/* Legacy multi-installment notice in edit mode */}
          {legacyInstallments && (
            <Col md={12}>
              <div className="rounded-3 border p-2 px-3 fs-13 d-flex align-items-start gap-2 bg-info-subtle border-info-subtle">
                <IconifyIcon
                  icon="solar:info-circle-broken"
                  className="text-info fs-18 flex-shrink-0"
                />
                <span>
                  This draft was raised over {record.recovery_installments} instalments. Advances
                  are now repaid in full from one pay period&apos;s salary — saving switches it to
                  that.
                </span>
              </div>
            </Col>
          )}

          {/* Repaid From (Pay Period) */}
          <Col md={6} {...subAnchor(guideId, 'field.recovery_start_period')}>
            <RHFDropdown
              name="recovery_start_period"
              type="pay_period"
              utilsApi={salaryAdvanceApi.getUtils}
              companyId={activeCompany}
              dependencies={activeEmployeeId ? { employee: activeEmployeeId } : {}}
              label="Repaid From (Pay Period)"
              placeholder="Select Pay Period..."
              required
              onValueChange={handlePeriodChange}
              onOptionResolved={(opt) => {
                if (opt) setSelectedPeriodInfo(opt);
              }}
            />
          </Col>

          {/* Advance Date */}
          <Col md={6} {...subAnchor(guideId, 'field.advance_date')}>
            <RHFDatePicker
              name="advance_date"
              label="Advance Date"
              placeholder="YYYY-MM-DD"
              max={todayDhaka()}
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
                periodName={resolvedPeriodName}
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
                periodName={resolvedPeriodName}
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
          <Col md={12} {...subAnchor(guideId, 'field.advance_amount')}>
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
          <Col md={12} {...subAnchor(guideId, 'field.reason')}>
            <RHFTextarea
              name="reason"
              label="Reason for Advance"
              placeholder="Specify reason for advance..."
              rows={2}
              required
            />
          </Col>

          {/* Remarks */}
          <Col md={12} {...subAnchor(guideId, 'field.remarks')}>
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
