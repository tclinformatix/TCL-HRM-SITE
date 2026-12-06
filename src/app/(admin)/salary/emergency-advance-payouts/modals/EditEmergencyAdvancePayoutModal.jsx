'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import InfoAlert from '@/components/ui/InfoAlert';
import StatusBadge from '@/components/ui/StatusBadge';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import AdvanceHeadroomPanel from '@/components/payroll/advance/AdvanceHeadroomPanel';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';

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
const EditEmergencyAdvancePayoutModal = ({ show, onHide, onSubmit, record, submitting = false }) => {
    const companyId = record?.company_id ? String(record.company_id) : '';
    const employeeId = record?.employee_id ? String(record.employee_id) : '';
    const originalPeriodId = record?.pay_period != null ? String(record.pay_period) : '';

    const [periods, setPeriods] = useState([]);
    const [periodsNext, setPeriodsNext] = useState(null);
    const [periodId, setPeriodId] = useState('');
    const [state, setState] = useState(null);
    const [stateLoading, setStateLoading] = useState(false);
    const [stateError, setStateError] = useState('');
    const [stateNonce, setStateNonce] = useState(0);
    const [amount, setAmount] = useState('');
    const [reason, setReason] = useState('');
    const [remarks, setRemarks] = useState('');
    const [acknowledged, setAcknowledged] = useState(false);
    // The first read of the record's own period keeps its saved amount; any other period
    // starts from what the system suggests, as on create.
    const keepSavedAmount = useRef(true);

    const currentOption = useMemo(
        () => (originalPeriodId ? { value: originalPeriodId, label: record?.pay_period_name || `#${originalPeriodId}` } : null),
        [originalPeriodId, record?.pay_period_name]
    );
    const withCurrent = useCallback(
        (options) => (currentOption && !options.some((o) => o.value === currentOption.value)
            ? [currentOption, ...options]
            : options),
        [currentOption]
    );

    useEffect(() => {
        if (!show || !record) return;
        keepSavedAmount.current = true;
        setPeriodId(originalPeriodId);
        setAmount(record.amount != null ? String(record.amount) : '');
        setReason(record.reason || '');
        setRemarks(record.remarks || '');
        setAcknowledged(Boolean(record.over_cap_acknowledged));
    }, [show, record, originalPeriodId]);

    useEffect(() => {
        if (!show || !companyId || !employeeId) return undefined;
        let alive = true;
        setPeriods(withCurrent([]));
        emergencyAdvancePayoutApi
            .getUtils({ company_id: companyId, employee_id: employeeId, pay_period: 'true', scope: 'create' })
            .then((res) => {
                if (!alive) return;
                setPeriods(withCurrent((res?.payperiods?.results || []).map(toPeriodOption)));
                setPeriodsNext(res?.payperiods?.next || null);
            })
            .catch(() => alive && setPeriods(withCurrent([])));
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
                if (!keep) setAmount(res?.suggested_amount != null ? String(res.suggested_amount) : '');
            })
            .catch((err) => alive && setStateError(errorText(err, 'Could not read the payroll for this period.')))
            .finally(() => alive && setStateLoading(false));
        return () => {
            alive = false;
        };
    }, [show, companyId, employeeId, periodId, originalPeriodId, record?.id, stateNonce]);

    const handlePeriodChange = (e) => {
        const next = e.target.value || '';
        if (next === periodId) return;
        keepSavedAmount.current = false;
        setAcknowledged(false);
        setPeriodId(next);
    };

    const route = state?.route;
    const blocked = Boolean(state?.blocked_reason);
    const cap = state ? (state.cap ?? state.max_amount ?? null) : null;
    const figures = useMemo(() => payoutFigures({ route, amount, cap }), [route, amount, cap]);
    const problem = amountProblem({ amount, figures, acknowledged });
    const paidOut = Number(state?.adopt_advance?.disbursed_amount || 0);
    const belowPaidOut = paidOut > 0 && amount !== '' && Number(amount) < paidOut
        ? `Salary advance #${state.adopt_advance.id} has already paid out ${formatCurrency(paidOut)}; record at least that.`
        : null;
    const periodChanged = Boolean(periodId) && periodId !== originalPeriodId;
    const canSubmit = Boolean(periodId && route && !blocked && reason.trim())
        && !problem && !belowPaidOut && !stateLoading;
    const periodName = state?.pay_period?.period_name;

    useEffect(() => { if (state && !figures.isOver) setAcknowledged(false); }, [state, figures.isOver]);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!canSubmit) return;
        onSubmit({
            ...(periodChanged ? { pay_period: periodId } : {}),
            amount,
            reason: reason.trim(),
            remarks: remarks.trim(),
            acknowledge_over_cap: figures.isOver && acknowledged,
        });
    };

    const headroomState = {
        data: state?.headroom_evaluation || null,
        loading: stateLoading,
        error: stateError || null,
        reload: () => setStateNonce((n) => n + 1),
    };

    const details = !state || blocked ? null : route === 'PAYROLL'
        ? <PayrollPayableCard payroll={state.payroll} periodName={periodName} amount={amount} warnings={[]} />
        : <AdvanceHeadroomPanel state={headroomState} amount={amount} periodName={periodName} subject="The employee is" />;

    const routeMeta = ROUTE_META[route];

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Emergency Request"
            size="lg"
            fullscreen="md-down"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitIcon="solar:diskette-broken"
            submitting={submitting}
            submitDisabled={!canSubmit}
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
                <Col md={7}>
                    <UniversalSearchableDropdown
                        label={<Form.Label>Pay Period <span className="text-danger">*</span></Form.Label>}
                        options={periods}
                        fetchOptions={fetchPeriodOptions}
                        serverSearch
                        hasMore={Boolean(periodsNext)}
                        nextUrl={periodsNext}
                        value={periodId}
                        onChange={handlePeriodChange}
                        placeholder="Select the salary this is against"
                        showIcon={false}
                    />
                    {state && (
                        <div className="d-flex align-items-center flex-wrap gap-2 mt-2 fs-12">
                            <StatusBadge
                                value={state.payroll.status === 'NO_RUN' ? 'not_calculated' : state.payroll.status}
                                status_display={runStatusLabel(state.payroll.status)}
                            />
                            {routeMeta && !blocked && (
                                <span className={`badge bg-${routeMeta.variant}-subtle text-${routeMeta.variant} border border-${routeMeta.variant}-subtle d-inline-flex align-items-center gap-1`}>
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
                    <Col xs={12}><div className="text-muted fs-13">Reading payroll…</div></Col>
                )}
                {stateError && (
                    <Col xs={12}><Alert variant="danger" className="mb-0 fs-13">{stateError}</Alert></Col>
                )}

                {blocked && (
                    <Col xs={12}>
                        <div className="rounded-3 border p-3 bg-danger-subtle border-danger-subtle">
                            <div className="d-flex gap-2 align-items-start">
                                <IconifyIcon icon="solar:forbidden-circle-bold-duotone" className="fs-22 text-danger flex-shrink-0" />
                                <div>
                                    <div className="fw-semibold text-body-emphasis fs-14">The record cannot be moved to this period</div>
                                    <div className="fs-12 text-muted mt-1">{state.blocked_reason}</div>
                                </div>
                            </div>
                        </div>
                    </Col>
                )}

                {route && !blocked && (
                    <Col xs={12}>
                        <PayoutHero
                            route={route}
                            figures={figures}
                            amount={amount}
                            onAmountChange={setAmount}
                            acknowledged={acknowledged}
                            onAcknowledge={setAcknowledged}
                            runName={state.payroll?.run?.run_name}
                            recoveryPeriodName={state.recovery_period?.period_name}
                            excessRecoveryPeriodName={state.excess_recovery_period?.period_name}
                            error={amount !== '' && problem && problem !== OVER_CAP_PROBLEM ? problem : belowPaidOut}
                            details={details}
                            applied={state.suggested_from === 'ADVANCE' ? state.adopt_advance : null}
                        />
                    </Col>
                )}

                {route && !blocked && state.warnings?.map((text) => (
                    <Col xs={12} key={text}>
                        <InfoAlert variant="warning" icon="solar:danger-triangle-broken" className="mb-0" alignStart>
                            {text}
                        </InfoAlert>
                    </Col>
                ))}

                <Col xs={12}>
                    <Form.Group>
                        <Form.Label>Reason <span className="text-danger">*</span></Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={2}
                            placeholder="Why does the employee need the money now?"
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                        />
                    </Form.Group>
                </Col>
                <Col xs={12}>
                    <Form.Group>
                        <Form.Label>Remarks (Optional)</Form.Label>
                        <Form.Control as="textarea" rows={2} value={remarks} onChange={(e) => setRemarks(e.target.value)} />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default EditEmergencyAdvancePayoutModal;
