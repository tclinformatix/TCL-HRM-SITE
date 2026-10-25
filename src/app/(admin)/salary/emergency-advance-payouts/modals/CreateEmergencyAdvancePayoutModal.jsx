'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import InfoAlert from '@/components/ui/InfoAlert';
import StatusBadge from '@/components/ui/StatusBadge';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import AdvanceFormLayout, { AdvanceLimitAside } from '@/components/payroll/advance/AdvanceFormLayout';
import AdvanceHeadroomPanel from '@/components/payroll/advance/AdvanceHeadroomPanel';
import AdvanceAmountField from '@/components/payroll/advance/AdvanceAmountField';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { formatCurrency } from '@/utils/numberFormatter';

import EmployeeContextPanels from '../components/EmployeeContextPanels';
import PayrollPayableCard from '../components/PayrollPayableCard';
import { emergencyAdvancePayoutApi, errorText } from '../utils/emergencyAdvancePayoutApi';
import { ROUTE_META, runStatusLabel } from '../utils/emergencyMeta';

const toEmployeeOption = (emp) => ({
    value: String(emp.employee_id),
    label: `${emp.employee_id} - ${[emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
        .filter(Boolean)
        .join(' ')}`,
});

const toPeriodOption = (period) => ({
    value: String(period.id),
    label: `${period.period_name} — ${runStatusLabel(period.payroll_run_status)}`,
});

/**
 * Record that an employee needs money before payday. Nothing is paid here.
 *
 * Employee → their last salary and advance → pay period. The period decides the route,
 * and the aside shows what that route can pay: the outstanding net salary when payroll is
 * approved, otherwise the advance limit (basic-salary and projected-net-pay caps) with the
 * projected payslip — the same panel the salary advance form uses. The amount is held to
 * that figure here and again on the server.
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
    }, [show, preselectedCompany, companies]);

    useEffect(() => {
        if (!show || !companyId) {
            setEmployees([]);
            return undefined;
        }
        let alive = true;
        emergencyAdvancePayoutApi
            .getUtils({ company_id: companyId, employee: 'true' })
            .then((res) => {
                if (!alive) return;
                setEmployees((res?.employees?.results || []).map(toEmployeeOption));
                setEmployeesNext(res?.employees?.next || null);
            })
            .catch(() => alive && setEmployees([]));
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
            .catch(() => alive && setPeriods([]));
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
    const max = state?.max_amount != null ? Number(state.max_amount) : null;
    const amountNumber = Number(amount || 0);
    const amountValid = amountNumber > 0 && (max === null || amountNumber <= max);
    const canSubmit = Boolean(companyId && employeeId && periodId && route && !blocked && reason.trim())
        && amountValid && !stateLoading;
    const periodName = state?.pay_period?.period_name;

    const handleSubmit = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!canSubmit) return;
        setSubmitting(true);
        setError('');
        try {
            const res = await emergencyAdvancePayoutApi.create({
                company_id: companyId,
                employee: employeeId,
                pay_period: periodId,
                amount,
                reason: reason.trim(),
                remarks: remarks.trim(),
            });
            onSaved?.(res);
        } catch (err) {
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

    let aside;
    if (!periodId || (stateLoading && !state)) {
        aside = (
            <AdvanceLimitAside
                ready={false}
                headroomState={headroomState}
                prompt={stateLoading ? 'Reading payroll…' : 'Pick an employee and a pay period to see what can be paid.'}
            />
        );
    } else if (blocked) {
        aside = (
            <div className="rounded-3 border p-3 bg-danger-subtle border-danger-subtle">
                <div className="d-flex gap-2 align-items-start">
                    <IconifyIcon icon="solar:forbidden-circle-bold-duotone" className="fs-22 text-danger flex-shrink-0" />
                    <div>
                        <div className="fw-semibold text-body-emphasis fs-14">Nothing can be recorded for this period</div>
                        <div className="fs-12 text-muted mt-1">{state.blocked_reason}</div>
                    </div>
                </div>
            </div>
        );
    } else if (route === 'PAYROLL') {
        aside = (
            <PayrollPayableCard payroll={state.payroll} periodName={periodName} amount={amount} warnings={state.warnings} />
        );
    } else {
        aside = <AdvanceHeadroomPanel state={headroomState} amount={amount} periodName={periodName} subject="The employee is" />;
    }

    const routeMeta = ROUTE_META[route];

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Record Emergency Request"
            size="xl"
            onSubmit={handleSubmit}
            submitLabel="Record Request"
            submitIcon="solar:diskette-broken"
            submitting={submitting}
            submitDisabled={!canSubmit}
        >
            <Row className="g-3 mb-3">
                {companies.length > 1 && (
                    <Col md={5}>
                        <CompanyFilter
                            options={companies}
                            value={companyId}
                            onChange={(e) => {
                                setCompanyId(e.target.value);
                                setEmployeeId('');
                            }}
                            valueKey="id"
                            labelKey="name"
                        />
                    </Col>
                )}
                <Col md={companies.length > 1 ? 7 : 12}>
                    <UniversalSearchableDropdown
                        label={<span>Employee <span className="text-danger">*</span></span>}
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
                <AdvanceFormLayout aside={aside}>
                    <Row className="g-3">
                        <Col xs={12}>
                            <UniversalSearchableDropdown
                                label={<span>Pay Period <span className="text-danger">*</span></span>}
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
                                    {routeMeta && (
                                        <span className={`badge bg-${routeMeta.variant}-subtle text-${routeMeta.variant} border border-${routeMeta.variant}-subtle d-inline-flex align-items-center gap-1`}>
                                            <IconifyIcon icon={routeMeta.icon} />
                                            Resolves through {routeMeta.label.toLowerCase()}
                                        </span>
                                    )}
                                </div>
                            )}
                        </Col>

                        {route && !blocked && (
                            <Col xs={12}>
                                <AdvanceAmountField
                                    label="Amount Needed"
                                    name="amount"
                                    value={amount}
                                    onChange={(e) => setAmount(e.target.value)}
                                    maxRequestable={max}
                                    bindingConstraint={state?.headroom_evaluation?.headroom?.binding_constraint}
                                    capMessage={route === 'PAYROLL'
                                        ? `Up to ${formatCurrency(max)} — what is left of the approved salary.`
                                        : undefined}
                                />
                            </Col>
                        )}

                        {route === 'ADVANCE' && !blocked && state.warnings?.map((text) => (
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
                                            Recording moves no money and posts nothing to accounting. The request stays
                                            <strong> Unresolved</strong> until it is paid from payroll or by a salary advance.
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
                </AdvanceFormLayout>
            )}
        </AppModal>
    );
};

export default CreateEmergencyAdvancePayoutModal;
