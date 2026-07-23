import React, { useState, useEffect } from 'react';
import { Row, Col, Form, InputGroup, Alert, Spinner } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { salaryAdvanceApi } from '../utils/salaryAdvanceApi';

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

    const [payPeriods, setPayPeriods] = useState([]);
    const [loadingPayPeriods, setLoadingPayPeriods] = useState(false);

    useEffect(() => {
        if (show && preselectedCompany) {
            let active = true;
            (async () => {
                setLoadingPayPeriods(true);
                try {
                    const res = await salaryAdvanceApi.getUtils({ company_id: preselectedCompany });
                    if (active) {
                        setPayPeriods(res.payperiods || []);
                    }
                } catch (e) {
                    console.error('Error fetching pay periods:', e);
                } finally {
                    if (active) {
                        setLoadingPayPeriods(false);
                    }
                }
            })();
            return () => {
                active = false;
            };
        } else if (!show) {
            setPayPeriods([]);
        }
    }, [show, preselectedCompany]);

    const today = new Date().toISOString().split('T')[0];

    useEffect(() => {
        if (show) {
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
    }, [show]);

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

    const handleFetchEmployees = async (search = '', page = 1, nextUrl = null) => {
        if (!preselectedCompany) return { results: [], next: null };
        
        let params = {
            company_id: preselectedCompany,
            employee: 'true',
        };

        if (nextUrl) {
            try {
                const url = new URL(nextUrl);
                params.employees_page = url.searchParams.get('employees_page') || page;
            } catch (e) {
                params.employees_page = page;
            }
        } else {
            params.employees_page = page;
        }

        if (search) {
            params.employee_search = search;
        }

        const res = await salaryAdvanceApi.getUtils(params);
        return {
            results: (res.employees?.results || []).map(emp => ({
                value: emp.employee_id,
                label: [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name].filter(Boolean).join(' ') + ' (' + emp.employee_id + ')'
            })),
            next: res.employees?.next
        };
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
                                fetchOptions={handleFetchEmployees}
                                value={formData.employee}
                                onChange={handleEmployeeChange}
                                placeholder="Search & Select Employee..."
                                name="employee"
                                showIcon={false}
                                isInvalid={!!formErrors.employee}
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
                                options={payPeriods.map(period => ({
                                    value: period.id,
                                    label: period.period_name
                                }))}
                                value={formData.recovery_start_period}
                                onChange={(e) => setFormData(prev => ({
                                    ...prev,
                                    recovery_start_period: e.target.value
                                }))}
                                placeholder={loadingPayPeriods ? "Loading Pay Periods..." : "Select Pay Period"}
                                name="recovery_start_period"
                                showIcon={false}
                                disabled={loadingPayPeriods}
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
