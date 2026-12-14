'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Button, ButtonGroup, Col, Form, Row } from 'react-bootstrap';
import {
    AppButton,
    AppModal,
    GlobalDropdown,
    StatusBadge,
    UniversalSearchableDropdown,
    IconifyIcon,
    formatCurrency,
    readEventValue,
} from '@/core';
import InfoAlert from '@/components/ui/InfoAlert';
import AdvanceHeadroomPanel from '@/components/payroll/advance/AdvanceHeadroomPanel';

import EmployeeContextPanels from '../components/EmployeeContextPanels';
import PayrollPayableCard from '../components/PayrollPayableCard';
import PayoutHero from '../components/PayoutHero';
import BulkEmergencyForm from '../components/BulkEmergencyForm';
import { emergencyAdvancePayoutApi, errorBody, errorText } from '../utils/emergencyAdvancePayoutApi';
import { amountProblem, payoutFigures } from '../utils/payout';
import { ROUTE_META, runStatusLabel, toPeriodOption } from '../utils/emergencyMeta';

const toEmployeeOption = (emp) => ({
    value: String(emp.employee_id),
    label: `${emp.employee_id} - ${[emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
        .filter(Boolean)
        .join(' ')}`,
});

/**
 * Record that an employee (or several) needs money before payday. Nothing is paid here.
 *
 * **One employee**: employee → their last salary and advance → pay period. The period decides
 * the route, and the form's focus is two figures — what the employee is due and what is paid
 * now — with one quiet line under them. The working behind the figure (salary breakdown,
 * advance limit meters, projected payslip) folds away under Details. The figure is advice: an
 * emergency may go above it once confirmed, and payroll recovers the excess.
 *
 * **Several**: rows of employee + pay period + amount with one reason, checked on the server
 * before anything is saved, then recorded together or not at all.
 */
const CreateEmergencyAdvancePayoutModal = ({
    show,
    onHide,
    companies = [],
    preselectedCompany = '',
    onSaved,
}) => {
    const [companyId, setCompanyId] = useState('');
    const [employees, setEmployees] = useState([]);
    const [employeesNext, setEmployeesNext] = useState(null);
    const [employeeId, setEmployeeId] = useState('');
    const [context, setContext] = useState(null);
    const [contextLoading, setContextLoading] = useState(false);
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
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState('');
    const [acknowledged, setAcknowledged] = useState(false);
    const [mode, setMode] = useState('single');
    const [bulk, setBulk] = useState(null);

    useEffect(() => {
        if (!show) return;
        setCompanyId(preselectedCompany || (companies[0]?.id ? String(companies[0].id) : ''));
        setEmployeeId('');
        setPeriodId('');
        setContext(null);
        setState(null);
        setAmount('');
        setReason('');
        setRemarks('');
        setError('');
        setAcknowledged(false);
        setMode('single');
    }, [show, preselectedCompany, companies]);

    useEffect(() => {
        if (!show || !companyId) {
            setEmployees([]);
            setEmployeesNext(null);
            return undefined;
        }
        let alive = true;
        setEmployeesNext(null);
        emergencyAdvancePayoutApi
            .getUtils({ company_id: companyId, employee: 'true' })
            .then((res) => {
                if (!alive) return;
                setEmployees((res?.employees?.results || []).map(toEmployeeOption));
                setEmployeesNext(res?.employees?.next || null);
            })
            .catch(() => {
                if (!alive) return;
                setEmployees([]);
                setEmployeesNext(null);
            });
        return () => {
            alive = false;
        };
    }, [show, companyId]);

    // Searched on the server: a company's employees are never all loaded.
    const fetchEmployeeOptions = useCallback(
        async (search, page) => {
            if (!companyId) return { results: [], next: null };
            const res = await emergencyAdvancePayoutApi.getUtils({
                company_id: companyId,
                employee: 'true',
                employee_search: (search || '').trim(),
                employees_page: page,
            });
            return {
                results: (res?.employees?.results || []).map(toEmployeeOption),
                next: res?.employees?.next || null,
            };
        },
        [companyId]
    );

    useEffect(() => {
        setContext(null);
        setPeriods([]);
        setPeriodsNext(null);
        setPeriodId('');
        setState(null);
        if (!show || !companyId || !employeeId) return undefined;
        let alive = true;
        setContextLoading(true);
        emergencyAdvancePayoutApi
            .getEmployeeContext(companyId, employeeId)
            .then((res) => alive && setContext(res))
            .catch((err) => alive && setError(errorText(err, 'Could not load the employee summary.')))
            .finally(() => alive && setContextLoading(false));
        emergencyAdvancePayoutApi
            .getUtils({ company_id: companyId, employee_id: employeeId, pay_period: 'true', scope: 'create' })
            .then((res) => {
                if (!alive) return;
                setPeriods((res?.payperiods?.results || []).map(toPeriodOption));
                setPeriodsNext(res?.payperiods?.next || null);
            })
            .catch(() => {
                if (!alive) return;
                setPeriods([]);
                setPeriodsNext(null);
            });
        return () => {
            alive = false;
        };
    }, [show, companyId, employeeId]);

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
        setAmount('');
        if (!show || !companyId || !employeeId || !periodId) return undefined;
        let alive = true;
        setStateLoading(true);
        emergencyAdvancePayoutApi
            .getCreationState(companyId, employeeId, periodId)
            .then((res) => {
                if (!alive) return;
                setState(res);
                setAmount(res?.suggested_amount != null ? String(res.suggested_amount) : '');
            })
            .catch((err) => alive && setStateError(errorText(err, 'Could not read the payroll for this period.')))
            .finally(() => alive && setStateLoading(false));
        return () => {
            alive = false;
        };
    }, [show, companyId, employeeId, periodId, stateNonce]);

    const route = state?.route;
    const blocked = Boolean(state?.blocked_reason);
    const cap = state ? (state.cap ?? state.max_amount ?? null) : null;
    const figures = useMemo(() => payoutFigures({ route, amount, cap }), [route, amount, cap]);
    const problem = amountProblem({ amount, figures, acknowledged });
    // An advance being taken over cannot be recorded below what it has already paid out.
    const paidOut = Number(state?.adopt_advance?.disbursed_amount || 0);
    const belowPaidOut = paidOut > 0 && amount !== '' && Number(amount) < paidOut
        ? `Salary advance #${state.adopt_advance.id} has already paid out ${formatCurrency(paidOut)}; record at least that.`
        : null;
    const singleReady = Boolean(companyId && employeeId && periodId && route && !blocked && reason.trim())
        && !problem && !belowPaidOut && !stateLoading;
    const canSubmit = mode === 'bulk' ? Boolean(bulk?.canSubmit) : singleReady;
    const periodName = state?.pay_period?.period_name;

    useEffect(() => { if (!figures.isOver) setAcknowledged(false); }, [figures.isOver]);

    const handleSubmit = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!canSubmit) return;
        setSubmitting(true);
        setError('');
        try {
            if (mode === 'bulk') {
                await bulk.submit();
                return;
            }
            const res = await emergencyAdvancePayoutApi.create({
                company_id: companyId,
                employee: employeeId,
                pay_period: periodId,
                amount,
                acknowledge_over_cap: figures.isOver && acknowledged,
                reason: reason.trim(),
                remarks: remarks.trim(),
            });
            onSaved?.(res);
        } catch (err) {
            if (mode === 'bulk') return; // the bulk form shows its own errors, row by row
            if (errorBody(err).code === 'over_cap') setAcknowledged(false);
            setError(errorText(err, 'Could not record the request.'));
        } finally {
            setSubmitting(false);
        }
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
    const companyPicker = companies.length > 1 && (
        <Col md={5}>
            <GlobalDropdown
                type="company"
                options={companies}
                value={companyId}
                onChange={(val) => {
                    setCompanyId(readEventValue(val));
                    setEmployeeId('');
                }}
                label="Company"
                placeholder="Select Company"
                required
                isClearable={false}
                valueKey="id"
                labelKey="name"
            />
        </Col>
    );

    const submitLabel = mode === 'bulk'
        ? `Record ${bulk?.count || 0} Request${bulk?.count === 1 ? '' : 's'}`
        : 'Record Request';

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Record Emergency Request"
            size="lg"
            fullscreen="md-down"
            onSubmit={handleSubmit}
            submitLabel={submitLabel}
            submitIcon="solar:diskette-broken"
            submitting={submitting}
            submitDisabled={!canSubmit}
        >
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
                <ButtonGroup size="sm" aria-label="How many employees">
                    {/* AppButtons, not ToggleButtons: the theme fills a checked btn-check but
                        leaves its text grey, which is unreadable on the primary fill. */}
                    {[['single', 'One employee', 'solar:user-broken'], ['bulk', 'Several at once', 'solar:users-group-rounded-broken']]
                        .map(([value, label, icon]) => (
                            <AppButton
                                key={value}
                                id={`emergency-mode-${value}`}
                                variant={mode === value ? 'primary' : 'outline-primary'}
                                icon={icon}
                                aria-pressed={mode === value}
                                onClick={() => setMode(value)}
                            >
                                {label}
                            </AppButton>
                        ))}
                </ButtonGroup>
                <span className="fs-12 text-muted">Recording moves no money; it is paid out from the record.</span>
            </div>

            {mode === 'bulk' ? (
                <>
                    {companyPicker && <Row className="g-3 mb-3">{companyPicker}</Row>}
                    <BulkEmergencyForm
                        companyId={companyId}
                        onReady={setBulk}
                        onSaved={(res) => onSaved?.(res)}
                    />
                </>
            ) : (
                <>
                    <Row className="g-3 mb-3">
                        {companyPicker}
                        <Col md={companies.length > 1 ? 7 : 12}>
                            <UniversalSearchableDropdown
                                label={<Form.Label>Employee <span className="text-danger">*</span></Form.Label>}
                                options={employees}
                                fetchOptions={fetchEmployeeOptions}
                                serverSearch
                                hasMore={Boolean(employeesNext)}
                                nextUrl={employeesNext}
                                value={employeeId}
                                onChange={(e) => setEmployeeId(e.target.value || '')}
                                placeholder={companyId ? 'Search by name or ID' : 'Select a company first'}
                                disabled={!companyId}
                                showIcon={false}
                            />
                        </Col>
                        {employeeId && (
                            <Col xs={12}>
                                <EmployeeContextPanels context={context} loading={contextLoading} />
                            </Col>
                        )}
                    </Row>

                    {employeeId && (
                        <Row className="g-3">
                            <Col xs={12}>
                                <UniversalSearchableDropdown
                                    label={<Form.Label>Pay Period <span className="text-danger">*</span></Form.Label>}
                                    options={periods}
                                    fetchOptions={fetchPeriodOptions}
                                    serverSearch
                                    hasMore={Boolean(periodsNext)}
                                    nextUrl={periodsNext}
                                    value={periodId}
                                    onChange={(e) => setPeriodId(e.target.value || '')}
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

                            {periodId && stateLoading && !state && (
                                <Col xs={12}><div className="text-muted fs-13">Reading payroll…</div></Col>
                            )}
                            {stateError && (
                                <Col xs={12}>
                                    <Alert
                                        variant="danger"
                                        className="mb-0 fs-13 d-flex align-items-center justify-content-between gap-2 flex-wrap"
                                    >
                                        <span>{stateError}</span>
                                        <Button
                                            type="button"
                                            size="sm"
                                            variant="outline-danger"
                                            onClick={() => setStateNonce((n) => n + 1)}
                                            disabled={stateLoading}
                                            className="d-inline-flex align-items-center gap-1"
                                        >
                                            <IconifyIcon icon="solar:refresh-broken" />
                                            Retry
                                        </Button>
                                    </Alert>
                                </Col>
                            )}

                            {blocked && (
                                <Col xs={12}>
                                    <div className="rounded-3 border p-3 bg-danger-subtle border-danger-subtle">
                                        <div className="d-flex gap-2 align-items-start">
                                            <IconifyIcon icon="solar:forbidden-circle-bold-duotone" className="fs-22 text-danger flex-shrink-0" />
                                            <div>
                                                <div className="fw-semibold text-body-emphasis fs-14">Nothing can be recorded for this period</div>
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
                                        error={amount !== '' && problem && problem !== 'Confirm the amount above the predicted maximum.' ? problem : belowPaidOut}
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

                            {route && !blocked && (
                                <>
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
                                            <Form.Control
                                                as="textarea"
                                                rows={2}
                                                value={remarks}
                                                onChange={(e) => setRemarks(e.target.value)}
                                            />
                                        </Form.Group>
                                    </Col>
                                    <Col xs={12}>
                                        <div className="d-flex gap-2 align-items-start fs-12 text-muted">
                                            <IconifyIcon icon="solar:shield-check-broken" className="fs-16 text-success flex-shrink-0" />
                                            <span>
                                                {route === 'PAYROLL'
                                                    ? 'Paid from the approved payroll when the record is resolved.'
                                                    : 'Resolving raises the advance already approved — no approval workflow for an emergency — ready to disburse.'}
                                            </span>
                                        </div>
                                    </Col>
                                </>
                            )}

                            {error && (
                                <Col xs={12}>
                                    <Alert variant="danger" className="mb-0 fs-13">{error}</Alert>
                                </Col>
                            )}
                        </Row>
                    )}
                </>
            )}
        </AppModal>
    );
};

export default CreateEmergencyAdvancePayoutModal;
