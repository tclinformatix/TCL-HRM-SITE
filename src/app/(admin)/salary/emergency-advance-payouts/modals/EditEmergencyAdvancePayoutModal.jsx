'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import {
  AppButton,
  CrudModal,
  GlobalDropdown,
  IconifyIcon,
  RHFTextarea,
  StatusBadge,
  applyServerErrors,
  formatCurrency,
  subAnchor,
  zodResolver,
} from '@/core';
import InfoAlert from '@/components/ui/InfoAlert';
import AdvanceHeadroomPanel from '@/components/payroll/advance/AdvanceHeadroomPanel';
import { editEmergencyAdvancePayoutSchema } from '../schemas/emergencyAdvancePayoutSchema';

import PayrollPayableCard from '../components/PayrollPayableCard';
import PayoutHero from '../components/PayoutHero';
import { emergencyAdvancePayoutApi, errorText } from '../utils/emergencyAdvancePayoutApi';
import { amountProblem, payoutFigures } from '../utils/payout';
import { ROUTE_META, runStatusLabel, toPeriodOption } from '../utils/emergencyMeta';

const OVER_CAP_PROBLEM = 'Confirm the amount above the predicted maximum.';

/**
 * Edit an unresolved emergency record: pay period, amount, reason and remarks. The employee is
 * fixed. Picking a pay period reads what can be paid for it — the same route, predicted
 * maximum and details as when recording — and the server re-checks it all on save.
 */
export default function EditEmergencyAdvancePayoutModal({
  show,
  onHide,
  onSubmit,
  record = null,
  submitting = false,
  formErrors = {},
  guideId,
}) {
  const companyId =
    record?.company_id || record?.company ? String(record.company_id || record.company) : '';
  const employeeId = record?.employee_id ? String(record.employee_id) : '';
  const originalPeriodId = record?.pay_period != null ? String(record.pay_period) : '';

  const [periods, setPeriods] = useState([]);
  const [periodsNext, setPeriodsNext] = useState(null);
  const [state, setState] = useState(null);
  const [stateLoading, setStateLoading] = useState(false);
  const [stateError, setStateError] = useState('');
  const [stateNonce, setStateNonce] = useState(0);
  // The first read of the record's own period keeps its saved amount; any other period
  // starts from what the system suggests, as on create.
  const keepSavedAmount = useRef(true);

  const defaultValues = useMemo(
    () => ({
      pay_period: originalPeriodId,
      amount: record?.amount != null ? String(record.amount) : '',
      reason: record?.reason || '',
      remarks: record?.remarks || '',
      acknowledge_over_cap: Boolean(record?.over_cap_acknowledged),
    }),
    [record, originalPeriodId]
  );

  const form = useForm({
    resolver: zodResolver(editEmergencyAdvancePayoutSchema),
    defaultValues,
  });

  const {
    reset,
    setError,
    setValue,
    control,
    formState: { errors },
  } = form;
  const periodId = useWatch({ control, name: 'pay_period' }) || '';
  const amount = useWatch({ control, name: 'amount' }) ?? '';
  const reason = useWatch({ control, name: 'reason' }) || '';
  const acknowledged = Boolean(useWatch({ control, name: 'acknowledge_over_cap' }));

  const currentOption = useMemo(
    () =>
      originalPeriodId
        ? { value: originalPeriodId, label: record?.pay_period_name || `#${originalPeriodId}` }
        : null,
    [originalPeriodId, record?.pay_period_name]
  );
  const withCurrent = useCallback(
    (options) =>
      currentOption && !options.some((o) => o.value === currentOption.value)
        ? [currentOption, ...options]
        : options,
    [currentOption]
  );

  useEffect(() => {
    if (!show || !record) return;
    keepSavedAmount.current = true;
    reset({
      pay_period: originalPeriodId,
      amount: record.amount != null ? String(record.amount) : '',
      reason: record.reason || '',
      remarks: record.remarks || '',
      acknowledge_over_cap: Boolean(record.over_cap_acknowledged),
    });
  }, [show, record, originalPeriodId, reset]);

  useEffect(() => {
    if (formErrors && Object.keys(formErrors).length > 0) {
      applyServerErrors(formErrors, setError);
    }
  }, [formErrors, setError]);

  useEffect(() => {
    if (!show || !companyId || !employeeId) return undefined;
    let alive = true;
    setPeriods(withCurrent([]));
    setPeriodsNext(null);
    emergencyAdvancePayoutApi
      .getUtils({ company_id: companyId, employee_id: employeeId, pay_period: 'true', scope: 'create' })
      .then((res) => {
        if (!alive) return;
        setPeriods(withCurrent((res?.payperiods?.results || []).map(toPeriodOption)));
        setPeriodsNext(res?.payperiods?.next || null);
      })
      .catch(() => {
        if (!alive) return;
        setPeriods(withCurrent([]));
        setPeriodsNext(null);
      });
    return () => {
      alive = false;
    };
  }, [show, companyId, employeeId, withCurrent]);

  const fetchPeriodOptions = useCallback(
    async (search, page) => {
      if (!companyId || !employeeId) return { results: [], next: null };
      const res = await emergencyAdvancePayoutApi.getUtils({
        company_id: companyId,
        employee_id: employeeId,
        pay_period: 'true',
        scope: 'create',
        pay_period_search: (search || '').trim(),
        payperiods_page: page,
      });
      return {
        results: (res?.payperiods?.results || []).map(toPeriodOption),
        next: res?.payperiods?.next || null,
      };
    },
    [companyId, employeeId]
  );

  // The route and what it can pay. Re-read only when the period changes, never while typing.
  useEffect(() => {
    setState(null);
    setStateError('');
    if (!show || !companyId || !employeeId || !periodId || !record?.id) return undefined;
    const keep = keepSavedAmount.current && periodId === originalPeriodId;
    let alive = true;
    setStateLoading(true);
    emergencyAdvancePayoutApi
      .getCreationState(companyId, employeeId, periodId, record.id)
      .then((res) => {
        if (!alive) return;
        setState(res);
        if (!keep) {
          setValue('amount', res?.suggested_amount != null ? String(res.suggested_amount) : '', {
            shouldValidate: true,
          });
        }
      })
      .catch((err) => alive && setStateError(errorText(err, 'Could not read the payroll for this period.')))
      .finally(() => alive && setStateLoading(false));
    return () => {
      alive = false;
    };
  }, [show, companyId, employeeId, periodId, originalPeriodId, record?.id, stateNonce, setValue]);

  const handlePeriodChange = (e) => {
    const next = e.target.value || '';
    if (next === periodId) return;
    keepSavedAmount.current = false;
    setValue('acknowledge_over_cap', false, { shouldDirty: true });
    setValue('pay_period', next, { shouldValidate: true, shouldDirty: true });
  };

  const route = state?.route;
  const blocked = Boolean(state?.blocked_reason);
  const cap = state ? (state.cap ?? state.max_amount ?? null) : null;
  const figures = useMemo(() => payoutFigures({ route, amount, cap }), [route, amount, cap]);
  const problem = amountProblem({ amount, figures, acknowledged });
  const paidOut = Number(state?.adopt_advance?.disbursed_amount || 0);
  const belowPaidOut =
    paidOut > 0 && amount !== '' && Number(amount) < paidOut
      ? `Salary advance #${state.adopt_advance.id} has already paid out ${formatCurrency(paidOut)}; record at least that.`
      : null;
  const periodChanged = Boolean(periodId) && periodId !== originalPeriodId;
  const canSubmit =
    Boolean(periodId && route && !blocked && reason.trim()) &&
    !problem &&
    !belowPaidOut &&
    !stateLoading;
  const periodName = state?.pay_period?.period_name;

  useEffect(() => {
    if (state && !figures.isOver) {
      setValue('acknowledge_over_cap', false);
    }
  }, [state, figures.isOver, setValue]);

  const onFormSubmit = (values) => {
    if (!canSubmit) return;
    const payload = {
      ...(periodChanged ? { pay_period: periodId } : {}),
      amount: values.amount,
      reason: values.reason.trim(),
      remarks: values.remarks ? values.remarks.trim() : '',
      acknowledge_over_cap: figures.isOver && Boolean(values.acknowledge_over_cap),
    };
    if (typeof onSubmit === 'function') {
      onSubmit(payload, form);
    }
  };

  const headroomState = {
    data: state?.headroom_evaluation || null,
    loading: stateLoading,
    error: stateError || null,
    reload: () => setStateNonce((n) => n + 1),
  };

  const details =
    !state || blocked ? null : route === 'PAYROLL' ? (
      <PayrollPayableCard payroll={state.payroll} periodName={periodName} amount={amount} warnings={[]} />
    ) : (
      <AdvanceHeadroomPanel
        state={headroomState}
        amount={amount}
        periodName={periodName}
        subject="The employee is"
      />
    );

  const routeMeta = ROUTE_META[route];

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Emergency Request"
      titleIcon="solar:danger-triangle-broken"
      size="lg"
      fullscreen="md-down"
      form={form}
      onSubmit={onFormSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
      submitIcon="solar:diskette-broken"
      submitDisabled={!canSubmit || submitting}
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={5}>
          <Form.Label>Employee</Form.Label>
          <Form.Control
            value={[record?.employee_id, record?.employee_name].filter(Boolean).join(' - ')}
            readOnly
            disabled
          />
        </Col>
        <Col md={7} {...subAnchor(guideId, 'field.pay_period')}>
          <GlobalDropdown
            name="pay_period"
            type="pay_period"
            label={
              <Form.Label>
                Pay Period <span className="text-danger">*</span>
              </Form.Label>
            }
            utilsApi={emergencyAdvancePayoutApi.getUtils}
            companyId={companyId}
            dependencies={{ employee_id: employeeId }}
            extraParams={{ scope: 'create' }}
            labelKey={(p) => toPeriodOption(p).label}
            value={periodId}
            onChange={(val) => handlePeriodChange({ target: { value: val || '' } })}
            isInvalid={Boolean(errors.pay_period)}
            placeholder="Select the salary this is against"
          />
          {errors.pay_period?.message && (
            <Form.Control.Feedback type="invalid" className="d-block">
              {errors.pay_period.message}
            </Form.Control.Feedback>
          )}
          {state && (
            <div className="d-flex align-items-center flex-wrap gap-2 mt-2 fs-12">
              <StatusBadge
                value={state.payroll.status === 'NO_RUN' ? 'not_calculated' : state.payroll.status}
                status_display={runStatusLabel(state.payroll.status)}
              />
              {routeMeta && !blocked && (
                <span
                  className={`badge bg-${routeMeta.variant}-subtle text-${routeMeta.variant} border border-${routeMeta.variant}-subtle d-inline-flex align-items-center gap-1`}
                >
                  <IconifyIcon icon={routeMeta.icon} />
                  Resolves through {routeMeta.label.toLowerCase()}
                </span>
              )}
            </div>
          )}
        </Col>

        {periodChanged && (
          <Col xs={12}>
            <InfoAlert variant="info" icon="solar:info-circle-broken" className="mb-0" alignStart>
              Moving from {record?.pay_period_name || 'the current period'} — the amount now starts from
              what can be paid for the new period.
            </InfoAlert>
          </Col>
        )}

        {periodId && stateLoading && !state && (
          <Col xs={12}>
            <div className="text-muted fs-13">Reading payroll…</div>
          </Col>
        )}
        {stateError && (
          <Col xs={12}>
            <Alert
              variant="danger"
              className="mb-0 fs-13 d-flex align-items-center justify-content-between gap-2 flex-wrap"
            >
              <span>{stateError}</span>
              <AppButton
                size="sm"
                variant="outline-danger"
                icon="solar:refresh-broken"
                onClick={() => setStateNonce((n) => n + 1)}
                disabled={stateLoading}
              >
                Retry
              </AppButton>
            </Alert>
          </Col>
        )}

        {blocked && (
          <Col xs={12}>
            <div className="rounded-3 border p-3 bg-danger-subtle border-danger-subtle">
              <div className="d-flex gap-2 align-items-start">
                <IconifyIcon
                  icon="solar:forbidden-circle-bold-duotone"
                  className="fs-22 text-danger flex-shrink-0"
                />
                <div>
                  <div className="fw-semibold text-body-emphasis fs-14">
                    The record cannot be moved to this period
                  </div>
                  <div className="fs-12 text-muted mt-1">{state.blocked_reason}</div>
                </div>
              </div>
            </div>
          </Col>
        )}

        {route && !blocked && (
          <Col xs={12} {...subAnchor(guideId, 'field.amount')}>
            <PayoutHero
              route={route}
              figures={figures}
              amount={amount}
              onAmountChange={(val) =>
                setValue('amount', val, { shouldValidate: true, shouldDirty: true })
              }
              acknowledged={acknowledged}
              onAcknowledge={(val) =>
                setValue('acknowledge_over_cap', Boolean(val), { shouldDirty: true })
              }
              runName={state.payroll?.run?.run_name}
              recoveryPeriodName={state.recovery_period?.period_name}
              excessRecoveryPeriodName={state.excess_recovery_period?.period_name}
              error={
                (amount !== '' && problem && problem !== OVER_CAP_PROBLEM
                  ? problem
                  : belowPaidOut) ||
                errors.amount?.message ||
                null
              }
              details={details}
              applied={state.suggested_from === 'ADVANCE' ? state.adopt_advance : null}
            />
          </Col>
        )}

        {route &&
          !blocked &&
          state.warnings?.map((text) => (
            <Col xs={12} key={text}>
              <InfoAlert
                variant="warning"
                icon="solar:danger-triangle-broken"
                className="mb-0"
                alignStart
              >
                {text}
              </InfoAlert>
            </Col>
          ))}

        <Col xs={12} {...subAnchor(guideId, 'field.reason')}>
          <RHFTextarea
            name="reason"
            label="Reason"
            placeholder="Why does the employee need the money now?"
            rows={2}
            required
          />
        </Col>

        <Col xs={12} {...subAnchor(guideId, 'field.remarks')}>
          <RHFTextarea
            name="remarks"
            label="Remarks (Optional)"
            placeholder="Additional notes..."
            rows={2}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
