'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { Card, CardBody, CardHeader, CardTitle, Col, Row, Form, Alert, Badge, Spinner, Table } from 'react-bootstrap';

import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import CompanyFilter from '@/components/ui/CompanyFilter';
import CardTabs from '@/components/ui/CardTabs';
import PageTitle from '@/components/ui/PageTitle';
import AppButton from '@/components/ui/AppButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import useModulePermissions from '@/hooks/useModulePermissions';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import useTabState from '@/hooks/useTabState';
import { useModal } from '@/hooks/useModalView';
import { showToast } from '@/utils/toast';
import { formatCurrency } from '@/utils/numberFormatter';
import formatDate from '@/utils/formatDate';
import BaseURL from '@/components/utils/BaseURL';
import { secureTokenManager } from '@/utils/secureTokenManager';
import { handleApiError } from '@/utils/api';

import { loanApi } from '../loan-management/utils/loanApi';
import CreateLoanModal from '../loan-management/modals/CreateLoanModal';

const API_BASE_URL = BaseURL;

const TABS = [
    { eventKey: 'installment', label: 'Installment Calculator', icon: 'solar:calculator-broken' },
    { eventKey: 'schedule', label: 'Amortization Schedule', icon: 'solar:calendar-broken' },
    { eventKey: 'eligibility', label: 'Eligibility Check', icon: 'solar:user-check-broken' },
    { eventKey: 'settlement', label: 'Early Settlement', icon: 'solar:banknote-2-broken' },
];

const CALCULATION_METHODS = [
    { value: 'simple', label: 'Flat Rate (Simple Interest)' },
    { value: 'compound', label: 'Reducing Balance (EMI)' },
];

/** Both methods read `interest_rate` as an annual percentage; they differ in how it accrues. */
const METHOD_HELP = {
    simple: 'Interest is charged on the original amount for the full tenure and split evenly across installments.',
    compound: 'Each installment charges interest only on the balance still outstanding.',
};

const postJson = async (path, body) => {
    const response = await fetch(`${API_BASE_URL}${path}`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${secureTokenManager.getToken('access_token')}`,
        },
        body: JSON.stringify(body),
    });
    return handleApiError(response);
};

const ResultTile = ({ label, value, variant = 'dark' }) => (
    <div className="rounded-3 p-3 border h-100" style={{ background: 'var(--bs-tertiary-bg)' }}>
        <span className="text-muted mb-1 fs-11 fw-semibold text-uppercase d-block" style={{ letterSpacing: '0.05em' }}>
            {label}
        </span>
        <h4 className={`mb-0 fw-bold font-monospace fs-18 text-${variant}`}>{value}</h4>
    </div>
);

const EmptyState = ({ icon, title, message }) => (
    <div className="text-center py-5">
        <IconifyIcon icon={icon} className="fs-1 text-muted mb-2 d-block" />
        <h5 className="text-muted fs-15">{title}</h5>
        <p className="text-muted fs-13 mb-0">{message}</p>
    </div>
);

const LoanCalculatorPage = () => {
    const { loading: permissionsLoading, can } = useModulePermissions('loan-calculator', ['view', 'calculate']);
    const { can: loanCan } = useModulePermissions('loan-management', ['create']);

    const [activeTab, setActiveTab] = useTabState('tab', 'installment');
    const [loading, setLoading] = useState(false);

    const [loans, setLoans] = useState([]);

    const applyModal = useModal();
    const [applySeed, setApplySeed] = useState(null);
    const [applySubmitting, setApplySubmitting] = useState(false);
    const [applyErrors, setApplyErrors] = useState({});

    const [installmentData, setInstallmentData] = useState({
        loan_amount: '', interest_rate: '', total_installments: '', calculation_method: 'simple',
    });
    const [scheduleData, setScheduleData] = useState({
        loan_amount: '',
        interest_rate: '',
        total_installments: '',
        start_date: new Date().toISOString().split('T')[0],
        calculation_method: 'simple',
    });
    const [eligibilityData, setEligibilityData] = useState({
        employee_id: '', loan_type_id: '', requested_amount: '', total_installments: '',
    });
    const [settlementData, setSettlementData] = useState({
        loan_id: '', settlement_date: new Date().toISOString().split('T')[0], penalty_rate: '0',
    });

    const [errors, setErrors] = useState({ installment: {}, schedule: {}, eligibility: {}, settlement: {} });

    const [installmentResult, setInstallmentResult] = useState(null);
    const [scheduleResult, setScheduleResult] = useState(null);
    const [eligibilityResult, setEligibilityResult] = useState(null);
    const [settlementResult, setSettlementResult] = useState(null);

    // ── Company context ───────────────────────────────────────────────────────
    // Every lookup below is company-scoped. The page used to send no company at
    // all and take whatever the backend defaulted to.
    const { companies, companyId, loading: companyLoading, handleCompanyChange } = useCompanyFilter(
        () => loanApi.getUtils({ static: 'true' }).then((r) => r.companies || []),
    );

    const companyOptions = useMemo(
        () => (companies || []).map((c) => ({ value: String(c.id), label: c.name || c.company_name })),
        [companies],
    );

    // ── Lookups ───────────────────────────────────────────────────────────────
    // Employee and loan-type selects go through the same dependency-dropdown
    // hook CreateLoanModal uses, so they get server-side search and paging
    // rather than silently showing only the first page of a company's staff.
    // The option objects carry the loan type's own fields (max_loan_amount,
    // max_repayment_period_months, interest_rate), which is what the ceiling
    // warnings below read — no extra request per loan type.
    const { fields, handleFilterChange } = useDependencyDropdowns(
        loanApi.getUtils,
        {
            company: { value: companyId, queryParamKey: 'company_id' },
            employee: {
                dependsOn: 'company',
                apiKey: 'employee',
                queryParamKey: 'employee_id',
                responseKey: 'employees',
                searchParam: 'employee_search',
                pageParam: 'employees_page',
                label: 'Employee',
                valueKey: 'employee_id',
                labelKey: (emp) => [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
                    .filter(Boolean).join(' ') + ' (' + emp.employee_id + ')',
            },
            loan_type: {
                dependsOn: 'company',
                apiKey: 'loan_type',
                queryParamKey: 'loan_type_id',
                responseKey: 'loan_types',
                label: 'Loan Type',
                valueKey: 'id',
                labelKey: (type) => `${type.loan_name} (${type.loan_code})`,
            },
        },
        { syncUrl: false },
    );

    const employeeField = fields.find((f) => f.queryParamKey === 'employee_id');
    const loanTypeField = fields.find((f) => f.queryParamKey === 'loan_type_id');

    const selectedLoanType = useMemo(
        () => (loanTypeField?.options || [])
            .find((o) => String(o.value) === String(eligibilityData.loan_type_id)) || null,
        [loanTypeField?.options, eligibilityData.loan_type_id],
    );

    useEffect(() => {
        if (!companyId) return;
        let cancelled = false;

        (async () => {
            try {
                // `loan/fetch/` — the live route. This used to call
                // `employee-loans/fetch-all/`, whose URL include is commented out
                // in service_payroll/urls.py, so it 404'd on every load behind an
                // empty catch and the Active Loan dropdown was always blank.
                const page = await loanApi.get({ companyId, status: 'ACTIVE', pageSize: 200 });
                if (!cancelled) setLoans(page?.results || []);
            } catch (err) {
                if (!cancelled) showToast(err.message || 'Failed to load active loans.', 'danger');
            }
        })();

        return () => { cancelled = true; };
    }, [companyId]);

    const loanOptions = useMemo(() => loans.map((l) => ({
        value: String(l.id),
        label: `${l.employee_details?.employee_full_name || l.employee_name || l.employee} — ${l.loan_type_name} (${formatCurrency(l.remaining_balance)} remaining)`,
    })), [loans]);

    // ── Form plumbing ─────────────────────────────────────────────────────────
    const setters = {
        installment: setInstallmentData,
        schedule: setScheduleData,
        eligibility: setEligibilityData,
        settlement: setSettlementData,
    };
    const data = {
        installment: installmentData,
        schedule: scheduleData,
        eligibility: eligibilityData,
        settlement: settlementData,
    };

    const handleChange = (form, name, value) => {
        setters[form]((prev) => ({ ...prev, [name]: value }));
        setErrors((prev) => (prev[form][name] ? { ...prev, [form]: { ...prev[form], [name]: '' } } : prev));
    };

    const onInput = (form) => (e) => handleChange(form, e.target.name, e.target.value);

    const validate = (form, rules) => {
        const found = {};
        Object.entries(rules).forEach(([field, message]) => { if (message) found[field] = message; });
        setErrors((prev) => ({ ...prev, [form]: found }));
        return Object.keys(found).length === 0;
    };

    const amountRule = (v) => (!v || parseFloat(v) <= 0 ? 'Enter an amount greater than 0.' : '');
    const rateRule = (v) => (v === '' || parseFloat(v) < 0 ? 'Enter a rate of 0 or more.' : '');
    const installmentsRule = (v) => (!v || parseInt(v, 10) <= 0 ? 'Enter at least 1 installment.' : '');

    // ── Actions ───────────────────────────────────────────────────────────────
    const run = async (form, fn) => {
        setLoading(true);
        try {
            await fn();
        } catch (err) {
            showToast(err.message || 'The calculation could not be completed.', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const calculateInstallment = () => {
        if (!validate('installment', {
            loan_amount: amountRule(installmentData.loan_amount),
            interest_rate: rateRule(installmentData.interest_rate),
            total_installments: installmentsRule(installmentData.total_installments),
        })) return;

        run('installment', async () => {
            setInstallmentResult(
                await postJson('/api/service_payroll/calculator/calculate-installment/', installmentData),
            );
        });
    };

    const generateSchedule = () => {
        if (!validate('schedule', {
            loan_amount: amountRule(scheduleData.loan_amount),
            interest_rate: rateRule(scheduleData.interest_rate),
            total_installments: installmentsRule(scheduleData.total_installments),
            start_date: !scheduleData.start_date ? 'Pick a start date.' : '',
        })) return;

        run('schedule', async () => {
            setScheduleResult(
                await postJson('/api/service_payroll/calculator/generate-schedule/', scheduleData),
            );
        });
    };

    const maxInstallments = selectedLoanType?.max_repayment_period_months;
    const maxAmount = selectedLoanType?.max_loan_amount;

    const checkEligibility = () => {
        const requested = parseFloat(eligibilityData.requested_amount);
        const tenure = parseInt(eligibilityData.total_installments, 10);

        if (!validate('eligibility', {
            employee_id: !eligibilityData.employee_id ? 'Select an employee.' : '',
            loan_type_id: !eligibilityData.loan_type_id ? 'Select a loan type.' : '',
            requested_amount: amountRule(eligibilityData.requested_amount)
                || (maxAmount && requested > parseFloat(maxAmount)
                    ? `This loan type allows at most ${formatCurrency(maxAmount)}.` : ''),
            // Mirrors CreateLoanModal's ceiling, so the calculator cannot propose
            // a tenure the application form would reject.
            total_installments: installmentsRule(eligibilityData.total_installments)
                || (maxInstallments && tenure > parseInt(maxInstallments, 10)
                    ? `This loan type allows at most ${maxInstallments} installments.` : ''),
        })) return;

        run('eligibility', async () => {
            setEligibilityResult(
                await postJson('/api/service_payroll/calculator/check-eligibility/', eligibilityData),
            );
        });
    };

    const calculateSettlement = () => {
        if (!validate('settlement', {
            loan_id: !settlementData.loan_id ? 'Select a loan.' : '',
            settlement_date: !settlementData.settlement_date ? 'Pick a settlement date.' : '',
        })) return;

        run('settlement', async () => {
            setSettlementResult(await postJson(
                `/api/service_payroll/calculator/${settlementData.loan_id}/early-settlement/`,
                {
                    settlement_date: settlementData.settlement_date,
                    penalty_rate: settlementData.penalty_rate || '0',
                },
            ));
        });
    };

    const clearForm = (form) => {
        const blanks = {
            installment: { loan_amount: '', interest_rate: '', total_installments: '', calculation_method: 'simple' },
            schedule: {
                loan_amount: '',
                interest_rate: '',
                total_installments: '',
                start_date: new Date().toISOString().split('T')[0],
                calculation_method: 'simple',
            },
            eligibility: { employee_id: '', loan_type_id: '', requested_amount: '', total_installments: '' },
            settlement: {
                loan_id: '',
                settlement_date: new Date().toISOString().split('T')[0],
                penalty_rate: '0',
            },
        };
        setters[form](blanks[form]);
        setErrors((prev) => ({ ...prev, [form]: {} }));
        ({
            installment: setInstallmentResult,
            schedule: setScheduleResult,
            eligibility: setEligibilityResult,
            settlement: setSettlementResult,
        })[form](null);
    };

    // ── Apply for this loan ───────────────────────────────────────────────────
    // Hands the checked figures to the loan module's own create modal rather
    // than opening a second creation path: its ceilings, its suggestive recovery
    // date, its submit — so nothing here can create a loan the list page would
    // consider invalid.
    const openApplyModal = useCallback(() => {
        setApplySeed({
            employee: eligibilityData.employee_id,
            loan_type: String(eligibilityData.loan_type_id),
            loan_amount: String(eligibilityResult?.recommended_amount ?? eligibilityData.requested_amount),
            total_installments: String(
                eligibilityResult?.details?.total_installments ?? eligibilityData.total_installments,
            ),
            interest_rate: selectedLoanType?.interest_rate ?? 0,
        });
        setApplyErrors({});
        applyModal.show();
    }, [eligibilityData, eligibilityResult, selectedLoanType, applyModal]);

    const handleApplySubmit = async (formData) => {
        setApplySubmitting(true);
        setApplyErrors({});
        try {
            await loanApi.create(formData);
            showToast('Loan application created successfully.', 'success');
            applyModal.hide();
        } catch (err) {
            showToast(err.message || 'Failed to create the loan application.', 'danger');
            try {
                const parsed = JSON.parse(err.message);
                if (parsed && typeof parsed === 'object') setApplyErrors(parsed);
            } catch { /* the message was not a field-error payload */ }
        } finally {
            setApplySubmitting(false);
        }
    };

    // ── Render ────────────────────────────────────────────────────────────────
    if (permissionsLoading) {
        return (
            <>
                <PageTitle title="Loan Calculator" />
                <Card><CardBody className="text-center py-5">
                    <Spinner animation="border" variant="primary" />
                    <span className="ms-2">Checking permissions…</span>
                </CardBody></Card>
            </>
        );
    }

    const methodField = (form) => (
        <>
            <Form.Label>Calculation Method</Form.Label>
            <Form.Select name="calculation_method" value={data[form].calculation_method} onChange={onInput(form)}>
                {CALCULATION_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </Form.Select>
            <Form.Text className="text-muted fs-12">{METHOD_HELP[data[form].calculation_method]}</Form.Text>
        </>
    );

    const numberField = (form, name, label, extra = {}) => (
        <Form.Group className="mb-3">
            <Form.Label>{label} <span className="text-danger">*</span></Form.Label>
            <Form.Control
                type="number"
                name={name}
                value={data[form][name]}
                onChange={onInput(form)}
                isInvalid={!!errors[form][name]}
                {...extra}
            />
            <Form.Control.Feedback type="invalid">{errors[form][name]}</Form.Control.Feedback>
        </Form.Group>
    );

    const actionRow = (onCalculate, form, label, icon) => (
        <div className="d-flex gap-2">
            <AppButton variant="primary" onClick={onCalculate} loading={loading} disabled={loading || !can.calculate} icon={icon}>
                {label}
            </AppButton>
            <AppButton variant="light" onClick={() => clearForm(form)} disabled={loading} icon="solar:restart-broken">
                Clear
            </AppButton>
        </div>
    );

    return (
        <PageAccessGuard featureName="loan-calculator" requiredAction="view">
            <>
                <PageTitle title="Loan Calculator" />

                <Row className="mb-3">
                    <Col md={4}>
                        <CompanyFilter
                            options={companyOptions}
                            value={companyId}
                            onChange={(e) => handleCompanyChange(e?.target?.value ?? e)}
                            disabled={companyLoading}
                        />
                    </Col>
                </Row>

                <Card className="border shadow-none" style={{ borderRadius: '8px' }}>
                    <CardTabs tabs={TABS} activeKey={activeTab} onSelect={setActiveTab} />
                    <CardBody className="p-3">

                        {/* ── Installment ─────────────────────────────────── */}
                        {activeTab === 'installment' && (
                            <Row className="g-3">
                                <Col lg={5}>
                                    <Card className="border shadow-none h-100">
                                        <CardHeader><CardTitle as="h5" className="fs-15 mb-0">Loan Installment Calculator</CardTitle></CardHeader>
                                        <CardBody>
                                            {numberField('installment', 'loan_amount', 'Loan Amount', { step: '0.01', min: '0', placeholder: 'e.g. 100000' })}
                                            {numberField('installment', 'interest_rate', 'Annual Interest Rate (%)', { step: '0.01', min: '0', max: '100', placeholder: 'e.g. 12' })}
                                            {numberField('installment', 'total_installments', 'Total Installments', { min: '1', max: '600', placeholder: 'e.g. 24' })}
                                            <Form.Group className="mb-3">{methodField('installment')}</Form.Group>
                                            {actionRow(calculateInstallment, 'installment', 'Calculate', 'solar:calculator-broken')}
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col lg={7}>
                                    <Card className="border shadow-none h-100">
                                        <CardHeader><CardTitle as="h5" className="fs-15 mb-0">Calculation Result</CardTitle></CardHeader>
                                        <CardBody>
                                            {installmentResult ? (
                                                <>
                                                    <Row className="g-3 mb-3">
                                                        <Col md={6}><ResultTile label="Monthly Installment" value={formatCurrency(installmentResult.installment_amount)} variant="primary" /></Col>
                                                        <Col md={6}><ResultTile label="Total Payable" value={formatCurrency(installmentResult.total_payable)} variant="success" /></Col>
                                                        <Col md={6}><ResultTile label="Total Interest" value={formatCurrency(installmentResult.total_interest)} variant="warning" /></Col>
                                                        <Col md={6}><ResultTile label="Effective Rate" value={`${Number(installmentResult.effective_rate || 0).toFixed(2)}%`} /></Col>
                                                    </Row>
                                                    <div className="border rounded p-3 fs-13" style={{ background: 'var(--bs-tertiary-bg)' }}>
                                                        <div className="d-flex justify-content-between"><span className="text-muted">Loan Amount</span><span className="font-monospace">{formatCurrency(installmentResult.loan_amount)}</span></div>
                                                        <div className="d-flex justify-content-between"><span className="text-muted">Annual Rate</span><span className="font-monospace">{Number(installmentResult.interest_rate || 0).toFixed(2)}%</span></div>
                                                        <div className="d-flex justify-content-between"><span className="text-muted">Installments</span><span className="font-monospace">{installmentResult.total_installments}</span></div>
                                                        <div className="d-flex justify-content-between"><span className="text-muted">Method</span><span className="text-capitalize">{installmentResult.calculation_method}</span></div>
                                                    </div>
                                                </>
                                            ) : (
                                                <EmptyState icon="solar:calculator-broken" title="No calculation yet" message="Enter the loan details and press Calculate." />
                                            )}
                                        </CardBody>
                                    </Card>
                                </Col>
                            </Row>
                        )}

                        {/* ── Schedule ────────────────────────────────────── */}
                        {activeTab === 'schedule' && (
                            <Row className="g-3">
                                <Col lg={4}>
                                    <Card className="border shadow-none h-100">
                                        <CardHeader><CardTitle as="h5" className="fs-15 mb-0">Generate Amortization Schedule</CardTitle></CardHeader>
                                        <CardBody>
                                            {numberField('schedule', 'loan_amount', 'Loan Amount', { step: '0.01', min: '0' })}
                                            {numberField('schedule', 'interest_rate', 'Annual Interest Rate (%)', { step: '0.01', min: '0', max: '100' })}
                                            {numberField('schedule', 'total_installments', 'Total Installments', { min: '1', max: '600' })}
                                            <Form.Group className="mb-3">
                                                <Form.Label>Start Date <span className="text-danger">*</span></Form.Label>
                                                <UniversalDatePicker
                                                    type="date"
                                                    name="start_date"
                                                    value={scheduleData.start_date}
                                                    onChange={onInput('schedule')}
                                                    isInvalid={!!errors.schedule.start_date}
                                                />
                                                {errors.schedule.start_date && (
                                                    <div className="invalid-feedback d-block">{errors.schedule.start_date}</div>
                                                )}
                                            </Form.Group>
                                            <Form.Group className="mb-3">{methodField('schedule')}</Form.Group>
                                            {actionRow(generateSchedule, 'schedule', 'Generate', 'solar:calendar-broken')}
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col lg={8}>
                                    <Card className="border shadow-none h-100">
                                        <CardHeader><CardTitle as="h5" className="fs-15 mb-0">Amortization Schedule</CardTitle></CardHeader>
                                        <CardBody>
                                            {scheduleResult ? (
                                                <>
                                                    <Row className="g-3 mb-3">
                                                        <Col md={3}><ResultTile label="Total Payable" value={formatCurrency(scheduleResult.summary.total_payable)} variant="primary" /></Col>
                                                        <Col md={3}><ResultTile label="Total Interest" value={formatCurrency(scheduleResult.summary.total_interest)} variant="warning" /></Col>
                                                        <Col md={3}><ResultTile label="Monthly Installment" value={formatCurrency(scheduleResult.summary.monthly_installment)} variant="success" /></Col>
                                                        <Col md={3}><ResultTile label="Installments" value={scheduleResult.schedule.length} variant="info" /></Col>
                                                    </Row>
                                                    <div className="table-responsive border rounded" style={{ maxHeight: '420px', overflowY: 'auto' }}>
                                                        <Table hover size="sm" className="mb-0 align-middle fs-13">
                                                            <thead className="table-light position-sticky top-0">
                                                                <tr>
                                                                    <th style={{ width: '56px' }}>#</th>
                                                                    <th>Due Date</th>
                                                                    <th className="text-end">Installment</th>
                                                                    <th className="text-end">Principal</th>
                                                                    <th className="text-end">Interest</th>
                                                                    <th className="text-end">Balance</th>
                                                                </tr>
                                                            </thead>
                                                            <tbody>
                                                                {scheduleResult.schedule.map((item) => (
                                                                    <tr key={item.installment_number}>
                                                                        <td className="text-muted">{item.installment_number}</td>
                                                                        <td>{formatDate(item.due_date, '—')}</td>
                                                                        <td className="text-end font-monospace fw-semibold">{formatCurrency(item.installment_amount)}</td>
                                                                        <td className="text-end font-monospace">{formatCurrency(item.principal_amount)}</td>
                                                                        <td className="text-end font-monospace text-warning">{formatCurrency(item.interest_amount)}</td>
                                                                        <td className="text-end font-monospace">{formatCurrency(item.balance_after)}</td>
                                                                    </tr>
                                                                ))}
                                                            </tbody>
                                                        </Table>
                                                    </div>
                                                </>
                                            ) : (
                                                <EmptyState icon="solar:calendar-broken" title="No schedule generated" message="Enter the loan details and press Generate." />
                                            )}
                                        </CardBody>
                                    </Card>
                                </Col>
                            </Row>
                        )}

                        {/* ── Eligibility ─────────────────────────────────── */}
                        {activeTab === 'eligibility' && (
                            <Row className="g-3">
                                <Col lg={5}>
                                    <Card className="border shadow-none h-100">
                                        <CardHeader><CardTitle as="h5" className="fs-15 mb-0">Loan Eligibility Check</CardTitle></CardHeader>
                                        <CardBody>
                                            <Form.Group className="mb-3">
                                                <UniversalSearchableDropdown
                                                    label="Employee"
                                                    required
                                                    name="employee_id"
                                                    options={employeeField?.options || []}
                                                    fetchOptions={employeeField?.fetchOptions}
                                                    hasMore={employeeField?.hasMore}
                                                    nextUrl={employeeField?.nextUrl}
                                                    disabled={employeeField?.disabled}
                                                    value={eligibilityData.employee_id}
                                                    onChange={(e) => {
                                                        handleChange('eligibility', 'employee_id', e.target.value);
                                                        handleFilterChange('employee_id', e.target.value);
                                                    }}
                                                    placeholder="Search and select employee"
                                                    isInvalid={!!errors.eligibility.employee_id}
                                                />
                                                {errors.eligibility.employee_id && (
                                                    <div className="invalid-feedback d-block">{errors.eligibility.employee_id}</div>
                                                )}
                                            </Form.Group>

                                            <Form.Group className="mb-3">
                                                <UniversalSearchableDropdown
                                                    label="Loan Type"
                                                    required
                                                    name="loan_type_id"
                                                    options={loanTypeField?.options || []}
                                                    fetchOptions={loanTypeField?.fetchOptions}
                                                    hasMore={loanTypeField?.hasMore}
                                                    nextUrl={loanTypeField?.nextUrl}
                                                    disabled={loanTypeField?.disabled}
                                                    value={eligibilityData.loan_type_id}
                                                    onChange={(e) => {
                                                        handleChange('eligibility', 'loan_type_id', e.target.value);
                                                        handleFilterChange('loan_type_id', e.target.value);
                                                    }}
                                                    placeholder="Select loan type"
                                                    isInvalid={!!errors.eligibility.loan_type_id}
                                                />
                                                {errors.eligibility.loan_type_id && (
                                                    <div className="invalid-feedback d-block">{errors.eligibility.loan_type_id}</div>
                                                )}
                                            </Form.Group>

                                            {selectedLoanType && (
                                                <div className="border rounded p-2 mb-3 fs-12" style={{ background: 'var(--bs-tertiary-bg)' }}>
                                                    <Row className="g-2">
                                                        <Col xs={4}><span className="text-muted d-block">Max Amount</span><strong>{formatCurrency(maxAmount)}</strong></Col>
                                                        <Col xs={4}><span className="text-muted d-block">Max Period</span><strong>{maxInstallments} months</strong></Col>
                                                        <Col xs={4}><span className="text-muted d-block">Interest</span><strong>{selectedLoanType.interest_rate}%</strong></Col>
                                                    </Row>
                                                </div>
                                            )}

                                            {numberField('eligibility', 'requested_amount', 'Requested Amount', { step: '0.01', min: '0' })}
                                            {numberField('eligibility', 'total_installments', 'Total Installments', { min: '1', max: maxInstallments || 600 })}

                                            {actionRow(checkEligibility, 'eligibility', 'Check Eligibility', 'solar:user-check-broken')}
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col lg={7}>
                                    <Card className="border shadow-none h-100">
                                        <CardHeader><CardTitle as="h5" className="fs-15 mb-0">Eligibility Result</CardTitle></CardHeader>
                                        <CardBody>
                                            {eligibilityResult ? (
                                                <>
                                                    <div className="text-center mb-3">
                                                        <IconifyIcon
                                                            icon={eligibilityResult.eligible ? 'solar:check-circle-bold' : 'solar:close-circle-bold'}
                                                            className={`fs-1 d-block mx-auto ${eligibilityResult.eligible ? 'text-success' : 'text-danger'}`}
                                                        />
                                                        <h5 className={`mt-2 ${eligibilityResult.eligible ? 'text-success' : 'text-danger'}`}>
                                                            {eligibilityResult.eligible ? 'Eligible for Loan' : 'Not Eligible'}
                                                        </h5>
                                                    </div>

                                                    <Row className="g-3 mb-3">
                                                        <Col md={4}><ResultTile label="Recommended Amount" value={formatCurrency(eligibilityResult.recommended_amount)} variant="primary" /></Col>
                                                        <Col md={4}><ResultTile label="Estimated Installment" value={formatCurrency(eligibilityResult.estimated_installment)} /></Col>
                                                        <Col md={4}><ResultTile label="Monthly Obligations" value={formatCurrency(eligibilityResult.total_monthly_obligations)} variant="warning" /></Col>
                                                    </Row>

                                                    <div className="border rounded overflow-hidden mb-3">
                                                        <div className="px-3 py-2 border-bottom fw-bold fs-13">Eligibility Checks</div>
                                                        {(eligibilityResult.checks || []).map((check, index) => (
                                                            <div key={index} className="d-flex align-items-start justify-content-between gap-3 px-3 py-2 border-bottom">
                                                                <div>
                                                                    <div className="fw-medium fs-13">{check.check}</div>
                                                                    <small className="text-muted">{check.message}</small>
                                                                </div>
                                                                <Badge bg={check.passed ? 'success-subtle' : 'danger-subtle'} className={`text-${check.passed ? 'success' : 'danger'} fw-semibold flex-shrink-0`}>
                                                                    {check.passed ? 'Passed' : 'Failed'}
                                                                </Badge>
                                                            </div>
                                                        ))}
                                                    </div>

                                                    {eligibilityResult.eligible && loanCan?.create && (
                                                        <AppButton variant="primary" icon="solar:file-check-broken" onClick={openApplyModal}>
                                                            Apply for This Loan
                                                        </AppButton>
                                                    )}
                                                    {eligibilityResult.eligible && !loanCan?.create && (
                                                        <Alert variant="light" className="mb-0 fs-13">
                                                            This employee is eligible. You do not have permission to raise the application yourself.
                                                        </Alert>
                                                    )}
                                                </>
                                            ) : (
                                                <EmptyState icon="solar:user-check-broken" title="No eligibility check" message="Select an employee and a loan type to check eligibility." />
                                            )}
                                        </CardBody>
                                    </Card>
                                </Col>
                            </Row>
                        )}

                        {/* ── Settlement ──────────────────────────────────── */}
                        {activeTab === 'settlement' && (
                            <Row className="g-3">
                                <Col lg={5}>
                                    <Card className="border shadow-none h-100">
                                        <CardHeader><CardTitle as="h5" className="fs-15 mb-0">Early Settlement Calculator</CardTitle></CardHeader>
                                        <CardBody>
                                            <Form.Group className="mb-3">
                                                <UniversalSearchableDropdown
                                                    label="Active Loan"
                                                    required
                                                    options={loanOptions}
                                                    value={settlementData.loan_id}
                                                    onChange={(e) => handleChange('settlement', 'loan_id', e?.target?.value ?? e)}
                                                    placeholder="Select an active loan"
                                                    isInvalid={!!errors.settlement.loan_id}
                                                />
                                                {errors.settlement.loan_id && (
                                                    <div className="invalid-feedback d-block">{errors.settlement.loan_id}</div>
                                                )}
                                            </Form.Group>

                                            <Form.Group className="mb-3">
                                                <Form.Label>Settlement Date <span className="text-danger">*</span></Form.Label>
                                                <UniversalDatePicker
                                                    type="date"
                                                    name="settlement_date"
                                                    value={settlementData.settlement_date}
                                                    onChange={onInput('settlement')}
                                                    isInvalid={!!errors.settlement.settlement_date}
                                                />
                                                {errors.settlement.settlement_date && (
                                                    <div className="invalid-feedback d-block">{errors.settlement.settlement_date}</div>
                                                )}
                                            </Form.Group>

                                            <Form.Group className="mb-3">
                                                <Form.Label>Penalty Rate (%)</Form.Label>
                                                <Form.Control
                                                    type="number"
                                                    name="penalty_rate"
                                                    value={settlementData.penalty_rate}
                                                    onChange={onInput('settlement')}
                                                    step="0.01"
                                                    min="0"
                                                    max="100"
                                                />
                                            </Form.Group>

                                            {actionRow(calculateSettlement, 'settlement', 'Calculate', 'solar:banknote-2-broken')}
                                        </CardBody>
                                    </Card>
                                </Col>
                                <Col lg={7}>
                                    <Card className="border shadow-none h-100">
                                        <CardHeader><CardTitle as="h5" className="fs-15 mb-0">Settlement Calculation</CardTitle></CardHeader>
                                        <CardBody>
                                            {settlementResult ? (
                                                <>
                                                    <Row className="g-3 mb-3">
                                                        <Col md={4}><ResultTile label="Remaining Principal" value={formatCurrency(settlementResult.remaining_principal)} /></Col>
                                                        <Col md={4}><ResultTile label="Accrued Interest" value={formatCurrency(settlementResult.accrued_interest)} variant="warning" /></Col>
                                                        <Col md={4}><ResultTile label="Penalty" value={formatCurrency(settlementResult.penalty_amount)} variant="danger" /></Col>
                                                    </Row>
                                                    <ResultTile label="Total Settlement Amount" value={formatCurrency(settlementResult.total_settlement_amount)} variant="primary" />
                                                    <div className="text-muted fs-12 mt-2">
                                                        Settlement date {formatDate(settlementResult.settlement_date, '—')} ·
                                                        {' '}{settlementResult.days_since_last_payment} days since the last payment.
                                                    </div>
                                                </>
                                            ) : (
                                                <EmptyState icon="solar:banknote-2-broken" title="No settlement calculation" message="Select a loan and press Calculate." />
                                            )}
                                        </CardBody>
                                    </Card>
                                </Col>
                            </Row>
                        )}
                    </CardBody>
                </Card>

                <CreateLoanModal
                    show={applyModal.open}
                    onHide={applyModal.hide}
                    onSubmit={handleApplySubmit}
                    companies={companies}
                    preselectedCompany={companyId}
                    submitting={applySubmitting}
                    formErrors={applyErrors}
                    initialValues={applySeed}
                />
            </>
        </PageAccessGuard>
    );
};

export default LoanCalculatorPage;
