'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Col, Form, InputGroup, Row, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import DateInput from '@/components/ui/DateInput';
import InfoAlert from '@/components/ui/InfoAlert';
import StatusBadge from '@/components/ui/StatusBadge';
import ActionConfirmModal from '@/components/modals/ActionConfirmModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { formatCurrency } from '@/utils/numberFormatter';

import EmployeeContextPanels from '../components/EmployeeContextPanels';
import { emergencyAdvancePayoutApi, errorText } from '../utils/emergencyAdvancePayoutApi';

const today = () => new Date().toISOString().split('T')[0];

const toEmployeeOption = (emp) => ({
    value: String(emp.employee_id),
    label: `${emp.employee_id} - ${[emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
        .filter(Boolean)
        .join(' ')}`,
});

const RUN_STATUS_LABEL = {
    APPROVED: 'Payroll approved',
    CALCULATED: 'Payroll calculated',
    FINALIZED: 'Payroll finalized',
    DRAFT: 'Payroll draft',
    PAID: 'Paid',
};

const toPeriodOption = (period) => {
    const status = period.payroll_run_status;
    const suffix = status ? RUN_STATUS_LABEL[status] || status : 'Not calculated';
    return { value: String(period.id), label: `${period.period_name} — ${suffix}` };
};

const CreateEmergencyAdvancePayoutModal = ({
    show,
    onHide,
    companies = [],
    preselectedCompany = '',
    canDisburse = false,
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
    const [amount, setAmount] = useState('');
    const [paymentDate, setPaymentDate] = useState(today());
    const [reason, setReason] = useState('');
    const [remarks, setRemarks] = useState('');
    const [confirming, setConfirming] = useState(false);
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
        setPaymentDate(today());
        setReason('');
        setRemarks('');
        setError('');
        setConfirming(false);
    }, [show, preselectedCompany, companies]);

    // Employees for the company.
    useEffect(() => {
        if (!show || !companyId) {
            setEmployees([]);
            return;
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

    // The employee's last salary and last advance, and the periods with their payroll status.
    useEffect(() => {
        setContext(null);
        setPeriods([]);
        setPeriodId('');
        setState(null);
        if (!show || !companyId || !employeeId) return;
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

    // What can be done for this period, and the amount that goes with it.
    useEffect(() => {
        setState(null);
        setAmount('');
        if (!show || !companyId || !employeeId || !periodId) return;
        let alive = true;
        setStateLoading(true);
        setError('');
        emergencyAdvancePayoutApi
            .getPeriodState(companyId, employeeId, periodId)
            .then((res) => {
                if (!alive) return;
                setState(res);
                setAmount(res?.amount != null ? String(res.amount) : '');
            })
            .catch((err) => alive && setError(errorText(err, 'Could not read the payroll for this period.')))
            .finally(() => alive && setStateLoading(false));
        return () => {
            alive = false;
        };
    }, [show, companyId, employeeId, periodId]);

    const mode = state?.mode;
    const isDisburse = mode === 'DISBURSE';
    const isNotMigrated = mode === 'NOT_MIGRATED';
    const amountValid = Number(amount) > 0;
    const canSubmit =
        Boolean(companyId && employeeId && periodId && reason.trim()) &&
        !stateLoading &&
        ((isDisburse && canDisburse && paymentDate) || (isNotMigrated && amountValid));

    const payload = () => ({
        company_id: companyId,
        employee: employeeId,
        pay_period: periodId,
        reason: reason.trim(),
        remarks: remarks.trim(),
        ...(isDisburse ? { payment_date: paymentDate } : { amount }),
    });

    const save = async () => {
        setSubmitting(true);
        setError('');
        try {
            const res = isDisburse
                ? await emergencyAdvancePayoutApi.disburse(payload())
                : await emergencyAdvancePayoutApi.create(payload());
            setConfirming(false);
            onSaved?.(res, isDisburse);
        } catch (err) {
            setConfirming(false);
            setError(errorText(err, isDisburse ? 'Disbursement failed.' : 'Could not save the record.'));
        } finally {
            setSubmitting(false);
        }
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!canSubmit) return;
        if (isDisburse) setConfirming(true);
        else save();
    };

    const employeeName = employees.find((o) => o.value === employeeId)?.label || employeeId;

    return (
        <>
            <AppModal
                show={show && !confirming}
                onHide={onHide}
                title="Emergency Advance / Early Payout"
                size="xl"
                onSubmit={handleSubmit}
                submitLabel={isDisburse ? 'Disburse' : 'Save as Not Migrated'}
                submitVariant={isDisburse ? 'success' : 'primary'}
                submitIcon={isDisburse ? 'solar:card-send-broken' : 'solar:diskette-broken'}
                submitting={submitting}
                submitDisabled={!canSubmit}
            >
                <Row className="g-3">
                    {companies.length > 1 && (
                        <Col md={6}>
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
                    <Col md={companies.length > 1 ? 6 : 12}>
                        <UniversalSearchableDropdown
                            label={<span>Employee <span className="text-danger">*</span></span>}
                            options={employees}
                            fetchOptions={fetchEmployeeOptions}
                            hasMore={Boolean(employeesNext)}
                            nextUrl={employeesNext}
                            value={employeeId}
                            onChange={(e) => setEmployeeId(e.target.value || '')}
                            placeholder={companyId ? 'Select Employee' : 'Select a company first'}
                            disabled={!companyId}
                            showIcon={false}
                        />
                    </Col>

                    {employeeId && (
                        <Col md={12}>
                            <EmployeeContextPanels context={context} loading={contextLoading} />
                        </Col>
                    )}

                    {employeeId && (
                        <Col md={6}>
                            <UniversalSearchableDropdown
                                label={<span>Pay Period <span className="text-danger">*</span></span>}
                                options={periods}
                                fetchOptions={fetchPeriodOptions}
                                hasMore={Boolean(periodsNext)}
                                nextUrl={periodsNext}
                                value={periodId}
                                onChange={(e) => setPeriodId(e.target.value || '')}
                                placeholder="Select Pay Period"
                                showIcon={false}
                            />
                        </Col>
                    )}

                    {periodId && (
                        <Col md={6}>
                            <Form.Label>Amount {isNotMigrated && <span className="text-danger">*</span>}</Form.Label>
                            {stateLoading ? (
                                <div className="d-flex align-items-center gap-2 text-muted" style={{ height: 42 }}>
                                    <Spinner size="sm" /> Reading payroll...
                                </div>
                            ) : (
                                <>
                                    <InputGroup>
                                        <InputGroup.Text>৳</InputGroup.Text>
                                        <Form.Control
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            readOnly={!state?.amount_editable}
                                            disabled={!state || mode === 'BLOCKED'}
                                            isInvalid={isNotMigrated && amount !== '' && !amountValid}
                                        />
                                    </InputGroup>
                                    {state && (
                                        <div className="d-flex align-items-center flex-wrap gap-2 mt-1 fs-12 text-muted">
                                            <StatusBadge
                                                value={state.payroll_status === 'NO_RUN' ? 'not_calculated' : state.payroll_status}
                                                status_display={state.payroll_status === 'NO_RUN' ? 'Not Calculated' : state.payroll_run?.status_display}
                                            />
                                            {isDisburse && (
                                                <span>
                                                    Net salary {formatCurrency(state.net_salary)}
                                                    {Number(state.amount_paid) > 0 && `, ${formatCurrency(state.amount_paid)} already paid`}
                                                    {' '}— from {state.payroll_run?.run_name}
                                                </span>
                                            )}
                                            {isNotMigrated && state.default_amount != null && (
                                                <span>
                                                    Salary structure default {formatCurrency(state.default_amount)}
                                                    {state.net_salary != null && ` · calculated net ${formatCurrency(state.net_salary)}`}
                                                </span>
                                            )}
                                            {isNotMigrated && state.default_amount == null && (
                                                <span>No salary structure covers this period; enter the amount.</span>
                                            )}
                                        </div>
                                    )}
                                </>
                            )}
                        </Col>
                    )}

                    {state && mode === 'BLOCKED' && (
                        <Col md={12}>
                            <InfoAlert variant="danger" icon="solar:forbidden-circle-broken" className="mb-0">
                                {state.blocked_reason}
                            </InfoAlert>
                        </Col>
                    )}
                    {isDisburse && (
                        <Col md={12}>
                            <InfoAlert variant="success" icon="solar:card-send-broken" className="mb-0">
                                Payroll for {state.pay_period?.period_name} is approved. Disbursing pays the
                                outstanding net salary now, posts the payment voucher, and records it here as
                                an early payout.
                                {!canDisburse && ' You do not have permission to disburse.'}
                            </InfoAlert>
                        </Col>
                    )}
                    {isNotMigrated && (
                        <Col md={12}>
                            <InfoAlert
                                variant={state.warning ? 'warning' : 'info'}
                                icon={state.warning ? 'solar:danger-triangle-broken' : 'solar:info-circle-broken'}
                                className="mb-0"
                                alignStart
                            >
                                {state.warning ? <div className="mb-1">{state.warning}</div> : null}
                                Nothing is paid now. The record is saved as <strong>Not Migrated</strong> and can be
                                imported as a salary advance from Salary Advance Management.
                            </InfoAlert>
                        </Col>
                    )}

                    {isDisburse && (
                        <Col md={6}>
                            <DateInput
                                label="Payment Date"
                                value={paymentDate}
                                onChange={setPaymentDate}
                            />
                        </Col>
                    )}

                    {(isDisburse || isNotMigrated) && (
                        <>
                            <Col md={12}>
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
                            <Col md={12}>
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
                        </>
                    )}

                    {error && (
                        <Col md={12}>
                            <Alert variant="danger" className="mb-0 fs-13">{error}</Alert>
                        </Col>
                    )}
                </Row>
            </AppModal>

            <ActionConfirmModal
                show={confirming}
                onHide={() => setConfirming(false)}
                onConfirm={save}
                actionName="Disburse"
                actionTimeName="Disbursing..."
                variant="success"
                icon="solar:card-send-broken"
                submitting={submitting}
                message={`Pay ${formatCurrency(amount)} to ${employeeName} for ${state?.pay_period?.period_name || 'this period'} now? The payroll record is marked paid and the payment voucher is posted to accounting.`}
            />
        </>
    );
};

export default CreateEmergencyAdvancePayoutModal;
