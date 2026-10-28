'use client';

import { useState, useMemo, useCallback } from 'react';
import { Card, CardBody, Col, Row, Spinner } from 'react-bootstrap';

import CompanyFilter from '@/components/ui/CompanyFilter';
import CardTabs from '@/components/ui/CardTabs';
import PageTitle from '@/components/ui/PageTitle';
import PageAccessGuard from '@/components/guards/PageAccessGuard';
import useModulePermissions from '@/hooks/useModulePermissions';
import useCompanyFilter from '@/hooks/useCompanyFilter';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import useTabState from '@/hooks/useTabState';
import { useModal } from '@/hooks/useModalView';
import { showToast } from '@/utils/toast';
import { formatCurrency } from '@/utils/numberFormatter';

import { loanCalculatorApi } from './utils/loanCalculatorApi';
import InstallmentTab from './components/InstallmentTab';
import ScheduleTab from './components/ScheduleTab';
import EligibilityTab from './components/EligibilityTab';
import SettlementTab from './components/SettlementTab';

// Applying for a loan is the loan module's own action, so it goes through its API
// and create modal - and only appears for users who hold loan-management:create.
import { loanApi } from '../loan-management/utils/loanApi';
import CreateLoanModal from '../loan-management/modals/CreateLoanModal';

const TABS = [
    { eventKey: 'installment', label: 'Installment Calculator', icon: 'solar:calculator-broken' },
    { eventKey: 'schedule', label: 'Amortization Schedule', icon: 'solar:calendar-broken' },
    { eventKey: 'eligibility', label: 'Eligibility Check', icon: 'solar:user-check-broken' },
    { eventKey: 'settlement', label: 'Early Settlement', icon: 'solar:banknote-2-broken' },
];

const today = () => new Date().toISOString().split('T')[0];

const BLANKS = {
    installment: () => ({ loan_amount: '', interest_rate: '', total_installments: '', calculation_method: 'simple' }),
    schedule: () => ({
        loan_amount: '', interest_rate: '', total_installments: '', start_date: today(), calculation_method: 'simple',
    }),
    eligibility: () => ({ employee_id: '', loan_type_id: '', requested_amount: '', total_installments: '' }),
    settlement: () => ({ loan_id: '', settlement_date: today(), penalty_rate: '0' }),
};

const FORMS = Object.keys(BLANKS);
const blankState = (value) => Object.fromEntries(FORMS.map((form) => [form, value(form)]));

const employeeLabel = (emp) => [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
    .filter(Boolean).join(' ') + ' (' + emp.employee_id + ')';

const loanLabel = (loan) => {
    const name = [loan.employee__employee_first_name, loan.employee__employee_middle_name, loan.employee__employee_last_name]
        .filter(Boolean).join(' ');
    return `${name} (${loan.employee__employee_id}) — ${loan.loan_type__loan_name} (${formatCurrency(loan.remaining_balance)} remaining)`;
};

const LoanCalculatorPage = () => {
    const { loading: permissionsLoading, can } = useModulePermissions('loan-calculator', ['view', 'calculate']);
    const { can: loanCan } = useModulePermissions('loan-management', ['create']);

    const [activeTab, setActiveTab] = useTabState('tab', 'installment');
    const [loading, setLoading] = useState(false);

    const applyModal = useModal();
    const [applySeed, setApplySeed] = useState(null);
    const [applySubmitting, setApplySubmitting] = useState(false);
    const [applyErrors, setApplyErrors] = useState({});

    const [data, setData] = useState(() => blankState((form) => BLANKS[form]()));
    const [errors, setErrors] = useState(() => blankState(() => ({})));
    const [results, setResults] = useState(() => blankState(() => null));

    // ── Company context ───────────────────────────────────────────────────────
    const { companies, companyId, loading: companyLoading, handleCompanyChange } = useCompanyFilter(
        () => loanCalculatorApi.getUtils({ static: 'true' }).then((r) => r.companies || []),
    );

    const companyOptions = useMemo(
        () => (companies || []).map((c) => ({ value: String(c.id), label: c.name || c.company_name })),
        [companies],
    );

    // ── Lookups ───────────────────────────────────────────────────────────────
    // All three selects come from the calculator's own utils endpoint, so the page
    // needs only loan-calculator permissions, and each gets server-side search and
    // paging. The loan-type options carry the type's own limits, which is what the
    // ceiling warnings below read - no extra request per loan type.
    const { fields, handleFilterChange } = useDependencyDropdowns(
        loanCalculatorApi.getUtils,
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
                labelKey: employeeLabel,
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
            loan: {
                dependsOn: 'company',
                apiKey: 'loan',
                queryParamKey: 'loan_id',
                responseKey: 'loans',
                searchParam: 'loan_search',
                pageParam: 'loans_page',
                label: 'Loan',
                valueKey: 'id',
                labelKey: loanLabel,
            },
        },
        { syncUrl: false },
    );

    const fieldFor = (key) => fields.find((f) => f.queryParamKey === key);
    const employeeField = fieldFor('employee_id');
    const loanTypeField = fieldFor('loan_type_id');
    const loanField = fieldFor('loan_id');

    const selectedLoanType = useMemo(
        () => (loanTypeField?.options || [])
            .find((o) => String(o.value) === String(data.eligibility.loan_type_id)) || null,
        [loanTypeField?.options, data.eligibility.loan_type_id],
    );

    // ── Form plumbing ─────────────────────────────────────────────────────────
    const handleChange = (form, name, value) => {
        setData((prev) => ({ ...prev, [form]: { ...prev[form], [name]: value } }));
        setErrors((prev) => (prev[form][name] ? { ...prev, [form]: { ...prev[form], [name]: '' } } : prev));
    };

    const onInput = (form) => (e) => handleChange(form, e.target.name, e.target.value);

    // Lookup selects also have to tell the dropdown hook, which tracks its own value.
    const onSelect = (form) => (name, value) => {
        handleChange(form, name, value);
        handleFilterChange(name, value);
    };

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
    const run = async (form, request) => {
        setLoading(true);
        try {
            const result = await request();
            setResults((prev) => ({ ...prev, [form]: result }));
        } catch (err) {
            showToast(err.message || 'The calculation could not be completed.', 'danger');
        } finally {
            setLoading(false);
        }
    };

    const calculateInstallment = () => {
        const form = data.installment;
        if (!validate('installment', {
            loan_amount: amountRule(form.loan_amount),
            interest_rate: rateRule(form.interest_rate),
            total_installments: installmentsRule(form.total_installments),
        })) return;
        run('installment', () => loanCalculatorApi.calculateInstallment(form));
    };

    const generateSchedule = () => {
        const form = data.schedule;
        if (!validate('schedule', {
            loan_amount: amountRule(form.loan_amount),
            interest_rate: rateRule(form.interest_rate),
            total_installments: installmentsRule(form.total_installments),
            start_date: !form.start_date ? 'Pick a start date.' : '',
        })) return;
        run('schedule', () => loanCalculatorApi.generateSchedule(form));
    };

    const maxInstallments = selectedLoanType?.max_repayment_period_months;
    // PERCENTAGE types have no fixed ceiling here - it depends on the employee's
    // salary, which the eligibility check itself works out.
    const maxAmount = selectedLoanType?.max_loan_calculation_type === 'PERCENTAGE'
        ? null
        : selectedLoanType?.max_loan_amount;

    const checkEligibility = () => {
        const form = data.eligibility;
        const requested = parseFloat(form.requested_amount);
        const tenure = parseInt(form.total_installments, 10);

        if (!validate('eligibility', {
            employee_id: !form.employee_id ? 'Select an employee.' : '',
            loan_type_id: !form.loan_type_id ? 'Select a loan type.' : '',
            requested_amount: amountRule(form.requested_amount)
                || (maxAmount && requested > parseFloat(maxAmount)
                    ? `This loan type allows at most ${formatCurrency(maxAmount)}.` : ''),
            // Mirrors CreateLoanModal's ceiling, so the calculator cannot propose
            // a tenure the application form would reject.
            total_installments: installmentsRule(form.total_installments)
                || (maxInstallments && tenure > parseInt(maxInstallments, 10)
                    ? `This loan type allows at most ${maxInstallments} installments.` : ''),
        })) return;
        run('eligibility', () => loanCalculatorApi.checkEligibility(form));
    };

    const calculateSettlement = () => {
        const form = data.settlement;
        if (!validate('settlement', {
            loan_id: !form.loan_id ? 'Select a loan.' : '',
            settlement_date: !form.settlement_date ? 'Pick a settlement date.' : '',
        })) return;
        run('settlement', () => loanCalculatorApi.earlySettlement(form.loan_id, {
            settlement_date: form.settlement_date,
            penalty_rate: form.penalty_rate || '0',
        }));
    };

    const clearForm = (form) => {
        setData((prev) => ({ ...prev, [form]: BLANKS[form]() }));
        setErrors((prev) => ({ ...prev, [form]: {} }));
        setResults((prev) => ({ ...prev, [form]: null }));
    };

    // ── Apply for this loan ───────────────────────────────────────────────────
    // Hands the checked figures to the loan module's own create modal rather
    // than opening a second creation path: its ceilings, its suggestive recovery
    // date, its submit — so nothing here can create a loan the list page would
    // consider invalid.
    const eligibilityResult = results.eligibility;
    const openApplyModal = useCallback(() => {
        const form = data.eligibility;
        setApplySeed({
            employee: form.employee_id,
            loan_type: String(form.loan_type_id),
            loan_amount: String(eligibilityResult?.recommended_amount ?? form.requested_amount),
            total_installments: String(eligibilityResult?.details?.total_installments ?? form.total_installments),
            interest_rate: selectedLoanType?.interest_rate ?? 0,
        });
        setApplyErrors({});
        applyModal.show();
    }, [data.eligibility, eligibilityResult, selectedLoanType, applyModal]);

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

    const tabProps = (form, onCalculate) => ({
        data: data[form],
        errors: errors[form],
        result: results[form],
        onInput: onInput(form),
        onCalculate,
        onClear: () => clearForm(form),
        loading,
        canCalculate: can.calculate,
    });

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
                        {activeTab === 'installment' && (
                            <InstallmentTab {...tabProps('installment', calculateInstallment)} />
                        )}
                        {activeTab === 'schedule' && (
                            <ScheduleTab {...tabProps('schedule', generateSchedule)} />
                        )}
                        {activeTab === 'eligibility' && (
                            <EligibilityTab
                                {...tabProps('eligibility', checkEligibility)}
                                onSelect={onSelect('eligibility')}
                                employeeField={employeeField}
                                loanTypeField={loanTypeField}
                                selectedLoanType={selectedLoanType}
                                canApply={Boolean(loanCan?.create)}
                                onApply={openApplyModal}
                            />
                        )}
                        {activeTab === 'settlement' && (
                            <SettlementTab
                                {...tabProps('settlement', calculateSettlement)}
                                onSelect={onSelect('settlement')}
                                loanField={loanField}
                            />
                        )}
                    </CardBody>
                </Card>

                {/* Mounted only for users who may apply: its dropdowns load from
                    loan-management's utils on mount, which would 403 for anyone else. */}
                {loanCan?.create && (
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
                )}
            </>
        </PageAccessGuard>
    );
};

export default LoanCalculatorPage;
