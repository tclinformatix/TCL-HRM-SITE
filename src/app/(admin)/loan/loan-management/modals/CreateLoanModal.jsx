
import UniversalDatePicker from '@/components/form/UniversalDatePicker'
import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, InputGroup, Alert, Card } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { loanApi } from '../utils/loanApi';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { formatCurrency } from '@/utils/numberFormatter';


const CreateLoanModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
    formErrors = {},
    // Optional seed values, e.g. from the loan calculator's eligibility result:
    // { employee, loan_type, loan_amount, total_installments, interest_rate }.
    // Merged over the blank form when the modal opens; everything else — the
    // ceilings, the suggestive recovery date, submission — behaves as if the
    // fields had been typed.
    initialValues = null,
}) => {
    const [formData, setFormData] = useState({
        employee: '',
        loan_type: '',
        loan_amount: '',
        loan_date: new Date().toISOString().split('T')[0],
        total_installments: '',
        interest_rate: 0,
        reason: '',
        remarks: '',
        repayment_start_date: ''
    });

    const [selectedLoanTypeInfo, setSelectedLoanTypeInfo] = useState(null);
    const [showValidationErrors, setShowValidationErrors] = useState(false);

    const constraintErrors = useMemo(() => {
        const errors = {};
        if (selectedLoanTypeInfo) {
            if (formData.loan_amount) {
                const amt = parseFloat(formData.loan_amount);
                const maxAmt = parseFloat(selectedLoanTypeInfo.max_loan_amount);
                if (!isNaN(amt) && !isNaN(maxAmt) && amt > maxAmt) {
                    errors.loan_amount = `Loan amount cannot exceed the maximum allowed: ${formatCurrency(maxAmt)}`;
                }
            }
            if (formData.total_installments) {
                const inst = parseInt(formData.total_installments);
                const maxMonths = parseInt(selectedLoanTypeInfo.max_repayment_period_months);
                if (!isNaN(inst) && !isNaN(maxMonths) && inst > maxMonths) {
                    errors.total_installments = `Total installments cannot exceed maximum allowed: ${maxMonths} months`;
                }
            }
        }
        if (formData.repayment_start_date && formData.loan_date) {
            if (new Date(formData.repayment_start_date) < new Date(formData.loan_date)) {
                errors.repayment_start_date = 'Repayment start date cannot be before loan date.';
            }
        }
        return errors;
    }, [formData.loan_amount, formData.total_installments, formData.repayment_start_date, formData.loan_date, selectedLoanTypeInfo]);

    const requiredErrors = useMemo(() => {
        const errors = {};
        if (!formData.employee) errors.employee = 'Employee is required.';
        if (!formData.loan_type) errors.loan_type = 'Loan type is required.';
        if (!formData.loan_amount) errors.loan_amount = 'Loan amount is required.';
        if (!formData.total_installments) errors.total_installments = 'Total installments is required.';
        if (!formData.repayment_start_date) errors.repayment_start_date = 'Repayment start date is required.';
        if (!String(formData.reason || '').trim()) errors.reason = 'Reason is required.';
        return errors;
    }, [formData.employee, formData.loan_type, formData.loan_amount, formData.total_installments, formData.repayment_start_date, formData.reason]);

    const validationErrors = useMemo(() => {
        return { ...requiredErrors, ...constraintErrors };
    }, [requiredErrors, constraintErrors]);

    const {
        fields,
        handleFilterChange,
        handleClearFilters,
    } = useDependencyDropdowns(
        loanApi.getUtils,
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
            loan_type: {
                dependsOn: 'company',
                apiKey: 'loan_type',
                queryParamKey: 'loan_type_id',
                responseKey: 'loan_types',
                label: 'Loan Type',
                valueKey: 'id',
                labelKey: (type) => `${type.loan_name} (${type.loan_code})`,
            }
        },
        { syncUrl: false }
    );

    const employeeField = fields.find((f) => f.queryParamKey === 'employee_id');
    const loanTypeField = fields.find((f) => f.queryParamKey === 'loan_type_id');

    useEffect(() => {
        if (show) {
            handleClearFilters();
            setFormData({
                employee: '',
                loan_type: '',
                loan_amount: '',
                loan_date: new Date().toISOString().split('T')[0],
                total_installments: '',
                interest_rate: 0,
                reason: '',
                remarks: '',
                repayment_start_date: '',
                ...(initialValues || {}),
            });
            setSelectedLoanTypeInfo(null);
            setShowValidationErrors(false);
            // The dependency dropdowns need telling too, or the employee/loan
            // type selects render blank over a form that does hold values.
            if (initialValues?.employee) handleFilterChange('employee_id', initialValues.employee);
            if (initialValues?.loan_type) handleFilterChange('loan_type_id', initialValues.loan_type);
        }
        // `initialValues` is intentionally not a dependency: it is a seed read
        // once at open, and re-running on a new object identity would discard
        // whatever the user has typed since.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [show, handleClearFilters]);

    // Resolve the seeded loan type once its options have loaded, so the ceiling
    // warnings and the reference-parameters card work on a prefilled form.
    useEffect(() => {
        if (!show || selectedLoanTypeInfo || !formData.loan_type) return;
        const match = (loanTypeField?.options || [])
            .find((o) => String(o.value) === String(formData.loan_type));
        if (match) setSelectedLoanTypeInfo(match);
    }, [show, selectedLoanTypeInfo, formData.loan_type, loanTypeField?.options]);

    useEffect(() => {
        const fetchSuggestiveRecovery = async () => {
            if (formData.employee && formData.loan_type) {
                try {
                    const res = await loanApi.getSuggestiveRecovery(formData.loan_type, formData.employee);
                    const targetDate = res?.suggestive_recovery_start_date || res?.repayment_start_date || res?.suggested_repayment_start_date || res?.date || res?.suggested_date;
                    if (targetDate) {
                        setFormData(prev => ({
                            ...prev,
                            repayment_start_date: targetDate.split('T')[0]
                        }));
                    }
                } catch (err) {
                    console.error('Failed to fetch suggestive recovery start date:', err);
                }
            }
        };
        fetchSuggestiveRecovery();
    }, [formData.employee, formData.loan_type]);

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

    const handleLoanTypeChange = (e) => {
        const val = e.target.value;
        const opts = loanTypeField?.options || [];
        const typeInfo = opts.find(o => String(o.value) === String(val));

        setSelectedLoanTypeInfo(typeInfo || null);
        setFormData(prev => ({
            ...prev,
            loan_type: val,
            interest_rate: typeInfo ? (typeInfo.interest_rate ?? 0) : 0
        }));
        handleFilterChange('loan_type_id', val);
    };



    const calculateInstallmentAmount = () => {
        if (formData.loan_amount && formData.total_installments) {
            const amt = parseFloat(formData.loan_amount);
            const inst = parseInt(formData.total_installments);
            const rate = parseFloat(formData.interest_rate) || 0;
            if (!isNaN(amt) && !isNaN(inst) && inst > 0) {
                const totalAmt = amt * (1 + (rate / 100));
                return (totalAmt / inst).toFixed(2);
            }
        }
        return '0.00';
    };

    const handleSubmit = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        setShowValidationErrors(true);
        if (Object.keys(validationErrors).length > 0) return;
        onSubmit(formData);
    };

    const isSubmitDisabled = submitting;

    const amountError = constraintErrors.loan_amount || (showValidationErrors ? requiredErrors.loan_amount : null);
    const installmentsError = constraintErrors.total_installments || (showValidationErrors ? requiredErrors.total_installments : null);
    const repaymentStartDateError = constraintErrors.repayment_start_date || (showValidationErrors ? requiredErrors.repayment_start_date : null);

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Loan Request"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel={submitting ? "Creating..." : "Create Loan"}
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
                                onChange={() => { }}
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

                    <Col md={12}>
                        <Form.Group className="mb-3">
                            <Form.Label>Loan Type <span className="text-danger">*</span></Form.Label>
                            <UniversalSearchableDropdown
                                options={loanTypeField?.options || []}
                                value={formData.loan_type}
                                onChange={handleLoanTypeChange}
                                placeholder={loanTypeField?.loading ? "Loading Loan Types..." : "Select Loan Type"}
                                name="loan_type"
                                showIcon={false}
                                disabled={loanTypeField?.loading}
                                isInvalid={!!formErrors.loan_type || (showValidationErrors && !!validationErrors.loan_type)}
                            />
                            {showValidationErrors && validationErrors.loan_type && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.loan_type}
                                </div>
                            )}
                            {formErrors.loan_type && (
                                <Alert variant="danger" className="py-2 mt-2">
                                    <small>{formErrors.loan_type[0]}</small>
                                </Alert>
                            )}
                        </Form.Group>
                    </Col>

                    {selectedLoanTypeInfo && (
                        <Col md={12}>
                            <Card className="border border-info bg-light bg-opacity-25 mb-1">
                                <Card.Body className="py-2 px-3">
                                    <h6 className="text-info fw-bold mb-1 fs-12 uppercase">Loan Type Reference Parameters:</h6>
                                    <Row className="g-2 text-dark fs-12">
                                        <Col md={3}>
                                            <strong>Max Loan Amount:</strong><br />
                                            {formatCurrency(selectedLoanTypeInfo.max_loan_amount)}
                                        </Col>
                                        <Col md={3}>
                                            <strong>Max Period:</strong><br />
                                            {selectedLoanTypeInfo.max_repayment_period_months} months
                                        </Col>
                                        <Col md={3}>
                                            <strong>Interest Rate:</strong><br />
                                            {selectedLoanTypeInfo.interest_rate}%
                                        </Col>
                                        <Col md={3}>
                                            <strong>Repayment Type:</strong><br />
                                            {selectedLoanTypeInfo.repayment_type}
                                        </Col>
                                    </Row>
                                </Card.Body>
                            </Card>
                        </Col>
                    )}

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label>Loan Amount <span className="text-danger">*</span></Form.Label>
                            <InputGroup>
                                <InputGroup.Text>৳</InputGroup.Text>
                                <Form.Control
                                    type="number"
                                    step="0.01"
                                    name="loan_amount"
                                    value={formData.loan_amount}
                                    onChange={handleFormChange}
                                    required
                                    isInvalid={!!formErrors.loan_amount || !!amountError}
                                />
                            </InputGroup>
                            {amountError && (
                                <Form.Control.Feedback type="invalid" style={{ display: 'block' }}>
                                    {amountError}
                                </Form.Control.Feedback>
                            )}
                            {formErrors.loan_amount && (
                                <Alert variant="danger" className="py-2 mt-2">
                                    <small>{formErrors.loan_amount[0]}</small>
                                </Alert>
                            )}
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label>Loan Date <span className="text-danger">*</span></Form.Label>
                            <UniversalDatePicker
                                type="date"
                                name="loan_date"
                                value={formData.loan_date}
                                onChange={handleFormChange}
                                required
                                isInvalid={!!formErrors.loan_date}
                            />
                            {formErrors.loan_date && (
                                <Alert variant="danger" className="py-2 mt-2">
                                    <small>{formErrors.loan_date[0]}</small>
                                </Alert>
                            )}
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label>Total Installments <span className="text-danger">*</span></Form.Label>
                            <Form.Control
                                type="number"
                                min="1"
                                name="total_installments"
                                value={formData.total_installments}
                                onChange={handleFormChange}
                                required
                                isInvalid={!!formErrors.total_installments || !!installmentsError}
                            />
                            {formData.loan_amount && formData.total_installments && !validationErrors.total_installments && (
                                <Form.Text className="text-muted fw-bold">
                                    Estimated Installment: ৳{calculateInstallmentAmount()} / month
                                </Form.Text>
                            )}
                            {installmentsError && (
                                <Form.Control.Feedback type="invalid" style={{ display: 'block' }}>
                                    {installmentsError}
                                </Form.Control.Feedback>
                            )}
                            {formErrors.total_installments && (
                                <Alert variant="danger" className="py-2 mt-2">
                                    <small>{formErrors.total_installments[0]}</small>
                                </Alert>
                            )}
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group className="mb-3">
                            <Form.Label>Repayment Start Date <span className="text-danger">*</span></Form.Label>
                            <UniversalDatePicker
                                type="date"
                                name="repayment_start_date"
                                value={formData.repayment_start_date}
                                onChange={handleFormChange}
                                required
                                isInvalid={!!formErrors.repayment_start_date || !!repaymentStartDateError}
                            />
                            {repaymentStartDateError && (
                                <Form.Control.Feedback type="invalid" style={{ display: 'block' }}>
                                    {repaymentStartDateError}
                                </Form.Control.Feedback>
                            )}
                            {formErrors.repayment_start_date && (
                                <Alert variant="danger" className="py-2 mt-2">
                                    <small>{formErrors.repayment_start_date[0]}</small>
                                </Alert>
                            )}
                        </Form.Group>
                    </Col>

                    <Col md={6}>
                        <Form.Group>
                            <Form.Label>Interest Rate (%)</Form.Label>
                            <Form.Control
                                type="number"
                                name="interest_rate"
                                value={formData.interest_rate}
                                disabled
                            />
                            <Form.Text className="text-muted">
                                Pre-configured by selected loan type
                            </Form.Text>
                        </Form.Group>
                    </Col>

                    <Col md={12}>
                        <Form.Group>
                            <Form.Label>Reason <span className="text-danger">*</span></Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                name="reason"
                                value={formData.reason}
                                onChange={handleFormChange}
                                placeholder="Why is this loan being requested?"
                                isInvalid={!!formErrors.reason || (showValidationErrors && !!requiredErrors.reason)}
                            />
                            {showValidationErrors && requiredErrors.reason && (
                                <Form.Control.Feedback type="invalid" style={{ display: 'block' }}>
                                    {requiredErrors.reason}
                                </Form.Control.Feedback>
                            )}
                            {formErrors.reason && (
                                <Alert variant="danger" className="py-2 mt-2">
                                    <small>{formErrors.reason[0]}</small>
                                </Alert>
                            )}
                        </Form.Group>
                    </Col>

                    <Col md={12}>
                        <Form.Group>
                            <Form.Label>Remarks</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                name="remarks"
                                value={formData.remarks}
                                onChange={handleFormChange}
                                placeholder="Add notes..."
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default CreateLoanModal;
