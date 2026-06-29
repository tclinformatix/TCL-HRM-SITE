'use client';

import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { Modal, Form, Row, Col, InputGroup, Spinner, Alert } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton';
import SearchableEmployeeDropdown from './SearchableEmployeeDropdown';
import { useState } from 'react';

/**
 * EditLoanModal Component
 * Modal for editing existing loan requests (only PENDING status)
 */
const EditLoanModal = ({
    show,
    onHide,
    employees,
    loanTypes,
    formData,
    setFormData,
    formErrors,
    submitting,
    onSubmit,
    handleFormChange,
    formatCurrency,
    calculateInstallmentAmount,
    today
}) => {
    const [editModalError, setEditModalError] = useState('');
    return (
        <Modal show={show} onHide={onHide} size="lg" centered>
            <Modal.Header closeButton>
                <Modal.Title>
                    <IconifyIcon icon="solar:pen-2-broken" className="me-2" />
                    Edit Loan
                </Modal.Title>
            </Modal.Header>
            <Modal.Body>
                {editModalError && (
                    <Alert variant="danger" dismissible onClose={() => setEditModalError('')} className="mb-3">
                        {editModalError}
                    </Alert>
                )}
                <Form>
                    <Row className="g-3">
                        {/* Employee Selection (Disabled) */}
                        <Col md={12}>
                            <Form.Group className="mb-3">
                                <Form.Label>Employee <span className="text-danger">*</span></Form.Label>
                                <SearchableEmployeeDropdown
                                    employees={employees}
                                    value={formData.employee}
                                    onChange={handleFormChange}
                                    placeholder="Select Employee"
                                    name="employee"
                                    isInvalid={!!formErrors.employee}
                                    disabled={true}
                                />
                                {formErrors.employee && (
                                    <Form.Control.Feedback type="invalid" style={{ display: 'block' }}>
                                        {formErrors.employee}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>

                        {/* Loan Type (Disabled) */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Loan Type <span className="text-danger">*</span></Form.Label>
                                <Form.Select
                                    name="loan_type"
                                    value={formData.loan_type}
                                    onChange={handleFormChange}
                                    isInvalid={!!formErrors.loan_type}
                                    disabled={true}
                                    required
                                >
                                    <option value="">Select Loan Type</option>
                                    {loanTypes.map(type => (
                                        <option key={type.id} value={type.id}>
                                            {type.loan_name} ({type.interest_rate}% interest)
                                        </option>
                                    ))}
                                </Form.Select>
                                {formErrors.loan_type && (
                                    <Form.Control.Feedback type="invalid">
                                        {formErrors.loan_type}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>

                        {/* Loan Amount */}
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
                                        isInvalid={!!formErrors.loan_amount}
                                        required
                                    />
                                </InputGroup>
                                {formErrors.loan_amount && (
                                    <div className="invalid-feedback d-block">
                                        {Array.isArray(formErrors.loan_amount) 
                                            ? formErrors.loan_amount[0] 
                                            : formErrors.loan_amount}
                                    </div>
                                )}
                            </Form.Group>
                        </Col>

                        {/* Interest Rate */}
                        {/* <Col md={6}>
                            <Form.Group>
                                <Form.Label>Interest Rate <span className="text-danger">*</span></Form.Label>
                                <InputGroup>
                                    <InputGroup.Text>%</InputGroup.Text>
                                    <Form.Control
                                        type="number"
                                        step="0.01"
                                        name="interest_rate"
                                        value={formData.interest_rate}
                                        onChange={handleFormChange}
                                        isInvalid={!!formErrors.interest_rate}
                                        required
                                    />
                                </InputGroup>
                                {formErrors.interest_rate && (
                                    <div className="invalid-feedback d-block">
                                        {Array.isArray(formErrors.interest_rate) 
                                            ? formErrors.interest_rate[0] 
                                            : formErrors.interest_rate}
                                    </div>
                                )}
                            </Form.Group>
                        </Col> */}

                        {/* Loan Date */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Loan Date <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="date"
                                    name="loan_date"
                                    value={formData.loan_date}
                                    onChange={handleFormChange}
                                    isInvalid={!!formErrors.loan_date}
                                    max={today}
                                    required
                                />
                                <Form.Text className="text-muted">
                                    Loan date cannot be in the future
                                </Form.Text>
                                {formErrors.loan_date && (
                                    <Form.Control.Feedback type="invalid">
                                        {Array.isArray(formErrors.loan_date) 
                                            ? formErrors.loan_date[0] 
                                            : formErrors.loan_date}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>

                        {/* Total Installments */}
                        <Col md={6}>
                            <Form.Group>
                                <Form.Label>Total Installments <span className="text-danger">*</span></Form.Label>
                                <Form.Control
                                    type="number"
                                    min="1"
                                    name="total_installments"
                                    value={formData.total_installments}
                                    onChange={handleFormChange}
                                    isInvalid={!!formErrors.total_installments}
                                    required
                                />
                                {formData.loan_amount && formData.total_installments && (
                                    <Form.Text className="text-muted">
                                        Installment Amount: {formatCurrency(calculateInstallmentAmount())}
                                    </Form.Text>
                                )}
                                {formErrors.total_installments && (
                                    <Form.Control.Feedback type="invalid">
                                        {Array.isArray(formErrors.total_installments) 
                                            ? formErrors.total_installments[0] 
                                            : formErrors.total_installments}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>

                        {/* Repayment Start Date */}
                        <Col md={12}>
                            <Form.Group>
                                <Form.Label>
                                    Repayment Start Date <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="date"
                                    name="repayment_start_date"
                                    value={formData.repayment_start_date}
                                    onChange={handleFormChange}
                                    isInvalid={!!formErrors.repayment_start_date}
                                    min={formData.loan_date || undefined}
                                    required
                                />
                                <Form.Text className="text-muted">
                                    When should the repayment start?
                                </Form.Text>
                                {formErrors.repayment_start_date && (
                                    <Form.Control.Feedback type="invalid">
                                        {Array.isArray(formErrors.repayment_start_date) 
                                            ? formErrors.repayment_start_date[0] 
                                            : formErrors.repayment_start_date}
                                    </Form.Control.Feedback>
                                )}
                            </Form.Group>
                        </Col>

                        {/* Remarks */}
                        <Col md={12}>
                            <Form.Group>
                                <Form.Label>Remarks</Form.Label>
                                <Form.Control
                                    as="textarea"
                                    rows={3}
                                    name="remarks"
                                    value={formData.remarks}
                                    onChange={handleFormChange}
                                    placeholder="Additional notes about this loan..."
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                </Form>
            </Modal.Body>
            <Modal.Footer>
                <AppButton variant="secondary" onClick={onHide}>
                    Cancel
                </AppButton>
                <AppButton
                    variant="primary"
                    onClick={onSubmit}
                    disabled={submitting || !formData.loan_amount || !formData.total_installments || !formData.repayment_start_date}
                >
                    {submitting ? (
                        <>
                            <Spinner animation="border" size="sm" className="me-1" />
                            Updating...
                        </>
                    ) : (
                        <>
                            <IconifyIcon icon="solar:check-circle-broken" className="me-1" />
                            Update Loan
                        </>
                    )}
                </AppButton>
            </Modal.Footer>
        </Modal>
    );
};

export default EditLoanModal;