
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Alert } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import AdvanceFormLayout, { AdvanceLimitAside } from '@/components/payroll/advance/AdvanceFormLayout';
import AdvanceAmountField from '@/components/payroll/advance/AdvanceAmountField';
import useAdvanceHeadroom from '@/components/payroll/advance/useAdvanceHeadroom';
import LoanAdjustmentsEditor, { useLoanAdjustments } from '@/components/payroll/advance/LoanAdjustmentsEditor';
import OutstandingSkipsEditor from '@/components/payroll/advance/OutstandingSkipsEditor';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';

const CreateSalaryAdvanceModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
    formErrors = {}
}) => {
    const [formData, setFormData] = useState({
        employee: '',
        advance_amount: '',
        advance_date: new Date().toISOString().split('T')[0],
        recovery_start_period: '',
        reason: '',
        remarks: ''
    });

    const [showValidationErrors, setShowValidationErrors] = useState(false);

    const today = new Date().toISOString().split('T')[0];

    const constraintErrors = useMemo(() => {
        const errors = {};
        if (formData.advance_amount) {
            const amt = parseFloat(formData.advance_amount);
            if (isNaN(amt) || amt <= 0) {
                errors.advance_amount = 'Advance amount must be greater than zero.';
            }
        }
        if (formData.advance_date) {
            if (new Date(formData.advance_date) > new Date(today)) {
                errors.advance_date = 'Advance date cannot be in the future.';
            }
        }
        return errors;
    }, [formData.advance_amount, formData.advance_date, today]);

    const requiredErrors = useMemo(() => {
        const errors = {};
        if (!formData.employee) errors.employee = 'Employee is required.';
        if (!formData.advance_amount) errors.advance_amount = 'Advance amount is required.';
        if (!formData.advance_date) errors.advance_date = 'Advance date is required.';
        if (!formData.recovery_start_period) errors.recovery_start_period = 'Recovery start period is required.';
        if (!formData.reason || !formData.reason.trim()) errors.reason = 'Reason is required.';
        return errors;
    }, [formData.employee, formData.advance_amount, formData.advance_date, formData.recovery_start_period, formData.reason]);

    const validationErrors = useMemo(() => {
        return { ...requiredErrors, ...constraintErrors };
    }, [requiredErrors, constraintErrors]);

    const {
        fields,
        handleFilterChange,
        handleClearFilters,
    } = useDependencyDropdowns(
        salaryAdvanceApi.getUtils,
        {
            company: { value: preselectedCompany, queryParamKey: 'company_id' },
            employee: {
                // With syncUrl off, handleFilterChange is a no-op — the hook only
                // sees a selection through `value`. Without it the pay periods
                // below never re-fetch for the chosen employee.
                value: formData.employee,
                dependsOn: 'company',
                apiKey: 'employee',
                queryParamKey: 'employee_id',
                responseKey: 'employees',
                searchParam: 'employee_search',
                pageParam: 'employees_page',
                label: 'Employee',
                valueKey: 'employee_id',
                labelKey: (emp) => [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name].filter(Boolean).join(' ') + ' (' + emp.employee_id + ')',
            },
            pay_period: {
                dependsOn: 'company',
                // Re-fetched per employee so each period says whether that
                // employee's payroll for it is already approved.
                optionalDependsOn: 'employee',
                apiKey: 'pay_period',
                queryParamKey: 'pay_period_id',
                responseKey: 'payperiods',
                label: 'Pay Period',
                valueKey: 'id',
                labelKey: 'period_name',
            }
        },
        { syncUrl: false }
    );

    const employeeField = fields.find((f) => f.queryParamKey === 'employee_id');
    const payPeriodField = fields.find((f) => f.queryParamKey === 'pay_period_id');

    // A period whose payroll is already approved for the selected employee comes
    // back carrying that run's id. The advance form is locked and the only route
    // left is an early payout for the same run.
    const selectedPeriod = (payPeriodField?.options || []).find(
        (o) => String(o.value) === String(formData.recovery_start_period)
    );
    const approvedPayrollRunId = formData.employee ? selectedPeriod?.approved_payroll_run_id : null;

    // Loan installments HR skips or reduces for the period; the projection is re-run with them.
    const loanAdjust = useLoanAdjustments({});
    const { setAdjustments } = loanAdjust;
    // Outstandings left out of the limit below. Payroll still collects them.
    const [outstandingSkips, setOutstandingSkips] = useState([]);

    // Repaid in full from the chosen period's salary: the basic salary less what other
    // advances take from that period, and that period's projected net pay, cap the amount.
    const headroomState = useAdvanceHeadroom({
        fetcher: ({ employee, period, loans, skips }) => salaryAdvanceApi.getAdvanceHeadroom({
            employeeId: employee,
recoveryStartPeriod: period,
loanAdjustments: loans,
            outstandingSkips: skips,
        }),
        params: {
            employee: formData.employee,
            period: formData.recovery_start_period,
            loans: loanAdjust.debouncedPayload,
            skips: outstandingSkips,
        },
        enabled: show && Boolean(formData.employee && formData.recovery_start_period),
    });
    const headroom = headroomState.data?.headroom;
    const maxRequestable = headroom ? Number(headroom.max_requestable) : null;
    const overCap = maxRequestable !== null && Number(formData.advance_amount || 0) > maxRequestable;
    const periodBlocked = Boolean(headroomState.data) && !headroom;
    // A custom amount still being typed has not been projected yet.
    const adjustmentsPending = JSON.stringify(loanAdjust.payload) !== JSON.stringify(loanAdjust.debouncedPayload);

    // The loans stay listed while a re-projection loads; a new employee or period starts over.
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
    }, [formData.employee, formData.recovery_start_period, setAdjustments]);

    const buildEarlyPayoutHref = () => {
        const params = new URLSearchParams();
        if (preselectedCompany) params.set('company', preselectedCompany);
        params.set('early_payout_run', approvedPayrollRunId || headroomState.data?.projection?.payroll_run?.id || '');
        params.set('early_payout_employee', formData.employee);
        if (formData.reason?.trim()) params.set('early_payout_reason', formData.reason.trim());
        if (formData.remarks?.trim()) params.set('early_payout_remarks', formData.remarks.trim());
        return `/salary/employee-early-payouts?${params.toString()}`;
    };

    useEffect(() => {
        if (show) {
            handleClearFilters();
            setFormData({
                employee: '',
                advance_amount: '',
                advance_date: new Date().toISOString().split('T')[0],
                recovery_start_period: '',
                reason: '',
                remarks: ''
            });
            setShowValidationErrors(false);
        }
    }, [show, handleClearFilters]);

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        
        if (name === 'advance_amount') {
            if (value.includes('.')) {
                const parts = value.split('.');
                if (parts[1] && parts[1].length > 2) {
                    return;
                }
            }
        }

        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleEmployeeChange = (e) => {
        setFormData(prev => ({
            ...prev,
            employee: e.target.value
        }));
        handleFilterChange('employee_id', e.target.value);
    };

    const handleSubmit = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (approvedPayrollRunId || periodBlocked || overCap) return;
        setShowValidationErrors(true);
        if (Object.keys(validationErrors).length > 0) return;

        const payload = {
            employee: formData.employee,
            advance_amount: parseFloat(formData.advance_amount),
            advance_date: formData.advance_date,
            recovery_installments: 1,
            recovery_start_period: String(formData.recovery_start_period),
            reason: formData.reason,
            remarks: formData.remarks || '',
            loan_adjustments: loanAdjust.payload,
            outstanding_skips: outstandingSkips,
        };
        onSubmit(payload);
    };

    const isSubmitDisabled = submitting || Boolean(approvedPayrollRunId) || periodBlocked
        || overCap || headroomState.loading || adjustmentsPending;

    const amountError = constraintErrors.advance_amount || (showValidationErrors ? requiredErrors.advance_amount : null);
    const advanceDateError = constraintErrors.advance_date || (showValidationErrors ? requiredErrors.advance_date : null);

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Salary Advance"
            size="xl"
            onSubmit={handleSubmit}
            submitLabel={submitting ? "Creating..." : "Create Salary Advance"}
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Form onSubmit={handleSubmit}>
                <AdvanceFormLayout
                    aside={(
                        <AdvanceLimitAside
                            ready={Boolean(formData.employee && formData.recovery_start_period)}
                            prompt="Choose the employee and the pay period the advance is repaid from to see how much they can take."
                            headroomState={headroomState}
                            amount={formData.advance_amount}
                            periodName={selectedPeriod?.period_name}
                            approvedPayrollRunId={approvedPayrollRunId}
                            earlyPayoutHref={buildEarlyPayoutHref()}
                            subject="This employee is"
                        />
                    )}>
                <Row className="g-3">
                    {companies.length > 0 && (
                        <Col md={12}>
                            <CompanyFilter
                                options={companies}
                                value={preselectedCompany}
                                onChange={() => {}}
                                valueKey="id"
                                labelKey="name"
                                disabled
                            />
                        </Col>
                    )}

                    <Col md={12}>
                        <Form.Group className="mb-3">
                            <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                            <UniversalSearchableDropdown
                                options={employeeField?.options || []}
                                fetchOptions={employeeField?.fetchOptions}
                                value={formData.employee}
                                onChange={handleEmployeeChange}
                                placeholder="Search & Select Employee..."
                                name="employee"
                                showIcon={false}
                                isInvalid={!!formErrors.employee || (showValidationErrors && !!validationErrors.employee)}
                                hasMore={employeeField?.hasMore}
                                nextUrl={employeeField?.nextUrl}
                            />
                            {showValidationErrors && validationErrors.employee && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.employee}
                                </div>
                            )}
                            {formErrors.employee && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {formErrors.employee}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label>Repaid From (Pay Period) <span className="text-danger">*</span></Form.Label>
                            <UniversalSearchableDropdown
                                options={payPeriodField?.options || []}
                                value={formData.recovery_start_period}
                                onChange={(e) => {
                                    setFormData(prev => ({
                                        ...prev,
                                        recovery_start_period: e.target.value
                                    }));
                                    handleFilterChange('pay_period_id', e.target.value);
                                }}
                                placeholder={payPeriodField?.loading ? "Loading Pay Periods..." : "Select Pay Period"}
                                name="recovery_start_period"
                                showIcon={false}
                                disabled={payPeriodField?.loading}
                                isInvalid={!!formErrors.recovery_start_period || (showValidationErrors && !!validationErrors.recovery_start_period)}
                            />
                            {showValidationErrors && validationErrors.recovery_start_period && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.recovery_start_period}
                                </div>
                            )}
                            {formErrors.recovery_start_period && (
                                <Alert variant="danger" className="py-2 mt-2">
                                    <small>{formErrors.recovery_start_period[0]}</small>
                                </Alert>
                            )}
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label>Advance Date <span className="text-danger">*</span></Form.Label>
                            <UniversalDatePicker
                                type="date"
                                name="advance_date"
                                value={formData.advance_date}
                                onChange={handleFormChange}
                                required
                                isInvalid={!!formErrors.advance_date || !!advanceDateError}
                            />
                            {advanceDateError && (
                                <Form.Control.Feedback type="invalid" style={{ display: 'block' }}>
                                    {advanceDateError}
                                </Form.Control.Feedback>
                            )}
                            {formErrors.advance_date && (
                                <Alert variant="danger" className="py-2 mt-2">
                                    <small>{formErrors.advance_date[0]}</small>
                                </Alert>
                            )}
                        </Form.Group>
                    </Col>

                    {loans.length > 0 && !approvedPayrollRunId && (
                        <Col md={12}>
                            <LoanAdjustmentsEditor
                                loans={loans}
                                adjustments={loanAdjust.adjustments}
                                onChange={setAdjustments}
                                periodName={selectedPeriod?.period_name}
                                disabled={submitting}
                            />
                            {formErrors.loan_adjustments && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {[].concat(formErrors.loan_adjustments).join(' ')}
                                </div>
                            )}
                        </Col>
                    )}

                    {outstandings.length > 0 && !approvedPayrollRunId && (
                        <Col md={12}>
                            <OutstandingSkipsEditor
                                items={outstandings}
                                skips={outstandingSkips}
                                onChange={setOutstandingSkips}
                                periodName={selectedPeriod?.period_name}
                                disabled={submitting}
                            />
                            {formErrors.outstanding_skips && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {[].concat(formErrors.outstanding_skips).join(' ')}
                                </div>
                            )}
                        </Col>
                    )}

                    <Col md={12}>
                        <AdvanceAmountField
                            value={formData.advance_amount}
                            onChange={handleFormChange}
                            maxRequestable={maxRequestable}
                            bindingConstraint={headroom?.binding_constraint}
                            error={amountError}
                            serverError={formErrors.advance_amount}
                            disabled={Boolean(approvedPayrollRunId) || periodBlocked}
                        />
                    </Col>

                    <Col md={12}>
                        <Form.Group>
                            <Form.Label>Reason <span className="text-danger">*</span></Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                name="reason"
                                value={formData.reason}
                                onChange={handleFormChange}
                                placeholder="Enter the reason for requesting salary advance..."
                                required
                                isInvalid={!!formErrors.reason || (showValidationErrors && !!validationErrors.reason)}
                            />
                            {showValidationErrors && validationErrors.reason && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.reason}
                                </div>
                            )}
                            {formErrors.reason && (
                                <Alert variant="danger" className="py-2 mt-2">
                                    <small>{formErrors.reason[0] || formErrors.reason}</small>
                                </Alert>
                            )}
                        </Form.Group>
                    </Col>

                    <Col md={12}>
                        <Form.Group>
                            <Form.Label>Remarks</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                name="remarks"
                                value={formData.remarks}
                                onChange={handleFormChange}
                                placeholder="Additional remarks or notes..."
                            />
                        </Form.Group>
                    </Col>
                </Row>
                </AdvanceFormLayout>
            </Form>
        </AppModal>
    );
};

export default CreateSalaryAdvanceModal;
