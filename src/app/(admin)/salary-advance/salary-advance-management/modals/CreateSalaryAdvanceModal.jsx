import React, { useState, useEffect } from 'react';
import { Row, Col, Form, InputGroup, Alert, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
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
            employee: {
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

    const today = new Date().toISOString().split('T')[0];

    useEffect(() => {
        if (show) {
            handleClearFilters();
            setFormData({
                employee: '',
                advance_amount: '',
                advance_date: new Date().toISOString().split('T')[0],
                recovery_start_period: '',
                recovery_installments: 1,
                reason: '',
                remarks: ''
            });
        }
    }, [show, handleClearFilters]);

    const handleFormChange = (e) => {
        const { name, value } = e.target;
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
        onSubmit(formData);
    };

    const isSubmitDisabled = submitting || !formData.employee || !formData.advance_amount || !formData.recovery_start_period;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Salary Advance"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel={submitting ? "Creating..." : "Create Salary Advance"}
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
                            <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                            <UniversalSearchableDropdown
                                fetchOptions={employeeField?.fetchOptions}
                                value={formData.employee}
                                onChange={handleEmployeeChange}
                                placeholder="Search & Select Employee..."
                                name="employee"
                                showIcon={false}
                                isInvalid={!!formErrors.employee}
                                hasMore={employeeField?.hasMore}
                                nextUrl={employeeField?.nextUrl}
                            />
                            {formErrors.employee && (
                                <Form.Control.Feedback type="invalid" style={{ display: 'block' }}>
                                    {formErrors.employee}
                                </Form.Control.Feedback>
                            )}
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
                            <Form.Control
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

export default CreateSalaryAdvanceModal;
