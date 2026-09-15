
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React, { useState, useEffect } from 'react';
import { Row, Col, Form, InputGroup, Alert } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import EarlyPayoutEligibleNotice from '@/components/payroll/EarlyPayoutEligibleNotice';

const EditSalaryAdvanceModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
    formErrors = {},
    record = null
}) => {
    const [formData, setFormData] = useState({
        employee: '',
        employee_name: '',
        advance_amount: '',
        advance_date: '',
        recovery_start_period: '',
        recovery_installments: 1,
        reason: '',
        remarks: ''
    });

    const {
        fields,
        handleFilterChange,
        handleClearFilters,
    } = useDependencyDropdowns(
        salaryAdvanceApi.getUtils,
        {
            company: { value: preselectedCompany, queryParamKey: 'company_id' },
            employee: { value: formData.employee, queryParamKey: 'employee_id' },
            pay_period: {
                dependsOn: 'company',
                // Sent so each period says whether this employee's payroll for
                // it is already approved.
                optionalDependsOn: 'employee',
                value: formData.recovery_start_period,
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

    const payPeriodField = fields.find((f) => f.queryParamKey === 'pay_period_id');

    // Same rule as the create form: a period whose payroll is already approved
    // for this employee locks the form and points to an early payout instead.
    const selectedPeriod = (payPeriodField?.options || []).find(
        (o) => String(o.value) === String(formData.recovery_start_period)
    );
    const approvedPayrollRunId = formData.employee ? selectedPeriod?.approved_payroll_run_id : null;

    const buildEarlyPayoutHref = () => {
        const params = new URLSearchParams();
        if (preselectedCompany) params.set('company', preselectedCompany);
        params.set('early_payout_run', approvedPayrollRunId);
        params.set('early_payout_employee', formData.employee);
        if (formData.reason?.trim()) params.set('early_payout_reason', formData.reason.trim());
        if (formData.remarks?.trim()) params.set('early_payout_remarks', formData.remarks.trim());
        return `/salary/employee-early-payouts?${params.toString()}`;
    };

    const today = new Date().toISOString().split('T')[0];

    useEffect(() => {
        if (show) {
            handleClearFilters();
        }
    }, [show, handleClearFilters]);

    useEffect(() => {
        if (show && record) {
            setFormData({
                employee: record.employee || '',
                employee_name: record.employee_full_name || record.employee_name || '',
                advance_amount: record.advance_amount || '',
                advance_date: record.advance_date || '',
                recovery_start_period: record.recovery_start_period || '',
                recovery_installments: record.recovery_installments || 1,
                reason: record.reason || '',
                remarks: record.remarks || ''
            });
        }
    }, [show, record]);

    const handleFormChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const calculateInstallmentAmount = () => {
        if (formData.advance_amount && formData.recovery_installments) {
            const amt = parseFloat(formData.advance_amount);
            const inst = parseInt(formData.recovery_installments);
            if (!isNaN(amt) && !isNaN(inst) && inst > 0) {
                return (amt / inst).toFixed(2);
            }
        }
        return '0.00';
    };

    const handleSubmit = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (approvedPayrollRunId) return;
        onSubmit(formData);
    };

    const isSubmitDisabled = submitting || Boolean(approvedPayrollRunId) || !formData.advance_amount || !formData.recovery_start_period;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Salary Advance"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel={submitting ? "Updating..." : "Update Salary Advance"}
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Form onSubmit={handleSubmit}>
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
                            <Form.Label>Employee</Form.Label>
                            <Form.Control
                                type="text"
                                value={formData.employee_name ? `${formData.employee_name} (${formData.employee})` : formData.employee}
                                disabled
                            />
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label>Advance Amount <span className="text-danger">*</span></Form.Label>
                            <InputGroup>
                                <InputGroup.Text>৳</InputGroup.Text>
                                <Form.Control
                                    type="number"
                                    step="0.01"
                                    name="advance_amount"
                                    value={formData.advance_amount}
                                    onChange={handleFormChange}
                                    required
                                />
                            </InputGroup>
                            {formErrors.advance_amount && (
                                <Alert variant="danger" className="py-2 mt-2">
                                    <small>{formErrors.advance_amount[0]}</small>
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
                                max={today}
                                required
                            />
                            <Form.Text className="text-muted">
                                Advance date cannot be in the future
                            </Form.Text>
                            {formErrors.advance_date && (
                                <Alert variant="danger" className="py-2 mt-2">
                                    <small>{formErrors.advance_date[0]}</small>
                                </Alert>
                            )}
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <Form.Label>Recovery Start Period <span className="text-danger">*</span></Form.Label>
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
                                isInvalid={!!formErrors.recovery_start_period}
                            />
                            {formErrors.recovery_start_period && (
                                <Alert variant="danger" className="py-2 mt-2">
                                    <small>{formErrors.recovery_start_period[0]}</small>
                                </Alert>
                            )}
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label>Recovery Installments <span className="text-danger">*</span></Form.Label>
                            <Form.Control
                                type="number"
                                min="1"
                                name="recovery_installments"
                                value={formData.recovery_installments}
                                onChange={handleFormChange}
                                required
                            />
                            {formData.advance_amount && formData.recovery_installments && (
                                <Form.Text className="text-muted fw-bold">
                                    Installment Amount: ৳{calculateInstallmentAmount()}
                                </Form.Text>
                            )}
                            {formErrors.recovery_installments && (
                                <Alert variant="danger" className="py-2 mt-2">
                                    <small>{formErrors.recovery_installments[0]}</small>
                                </Alert>
                            )}
                        </Form.Group>
                    </Col>

                    {approvedPayrollRunId && (
                        <Col md={12}>
                            <EarlyPayoutEligibleNotice
                                periodName={selectedPeriod?.period_name}
                                href={buildEarlyPayoutHref()}
                                subject="This employee is"
                            />
                        </Col>
                    )}

                    <Col md={12}>
                        <Form.Group>
                            <Form.Label>Reason for Advance</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                name="reason"
                                value={formData.reason}
                                onChange={handleFormChange}
                                placeholder="Specify the reason for salary advance..."
                            />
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
                                placeholder="Additional notes..."
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default EditSalaryAdvanceModal;
