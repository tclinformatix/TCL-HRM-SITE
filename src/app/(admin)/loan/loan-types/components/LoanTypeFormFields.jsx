'use client';

import React from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import {
    REPAYMENT_TYPE_OPTIONS,
    CALCULATION_TYPE_OPTIONS,
    INTEREST_METHOD_OPTIONS,
} from '../utils/loanTypeConstants';

export const EMPTY_LOAN_TYPE_FORM = {
    loan_name: '',
    max_loan_calculation_type: 'FIXED',
    max_loan_amount: '',
    max_loan_percentage: '',
    interest_rate: '0',
    interest_method: 'FLAT',
    max_repayment_period_months: '12',
    repayment_type: 'MONTHLY',
    allow_multiple: false,
    is_active: true,
    description: '',
};

/** Returns an error message for the first invalid field, or null. Mirrors the serializer rules. */
export const validateLoanTypeForm = (formData) => {
    if (!formData.loan_name.trim()) return 'Loan name is required.';

    if (formData.max_loan_calculation_type === 'PERCENTAGE') {
        const pct = Number(formData.max_loan_percentage);
        if (formData.max_loan_percentage === '' || isNaN(pct) || pct <= 0) {
            return 'Maximum loan percentage must be greater than zero.';
        }
        if (pct > 1000) return 'Maximum loan percentage cannot exceed 1000%.';
    } else {
        const amt = Number(formData.max_loan_amount);
        if (formData.max_loan_amount === '' || isNaN(amt) || amt <= 0) {
            return 'Maximum loan amount must be greater than zero.';
        }
    }

    const rate = Number(formData.interest_rate);
    if (formData.interest_rate === '' || isNaN(rate) || rate < 0 || rate > 100) {
        return 'Interest rate must be between 0 and 100.';
    }

    const months = Number(formData.max_repayment_period_months);
    if (!Number.isInteger(months) || months < 1) {
        return 'Repayment period must be at least 1 month.';
    }
    return null;
};

const LoanTypeFormFields = ({ formData, onChange, idPrefix = 'loan-type' }) => {
    const isPercentage = formData.max_loan_calculation_type === 'PERCENTAGE';

    return (
        <Row className="g-3">
            {/* Loan Name */}
            <Col md={12}>
                <Form.Group>
                    <Form.Label className="fs-13 fw-medium">
                        Loan Name <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                        type="text"
                        placeholder="e.g. Personal Loan, Emergency Loan"
                        value={formData.loan_name}
                        onChange={(e) => onChange('loan_name', e.target.value)}
                        required
                    />
                    <Form.Text className="text-muted fs-11">
                        The loan code is generated automatically.
                    </Form.Text>
                </Form.Group>
            </Col>

            {/* Max Limit */}
            <Col md={6}>
                <UniversalSearchableDropdown
                    label="Maximum Limit Type"
                    required
                    options={CALCULATION_TYPE_OPTIONS}
                    value={formData.max_loan_calculation_type}
                    onChange={(e) => onChange('max_loan_calculation_type', e.target.value)}
                    showIcon={false}
                    isClearable={false}
                />
            </Col>
            <Col md={6}>
                <Form.Group>
                    <Form.Label className="fs-13 fw-medium">
                        {isPercentage ? 'Maximum Loan (% of Salary)' : 'Maximum Loan Amount (৳)'}{' '}
                        <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                        type="number"
                        min="0"
                        max={isPercentage ? '1000' : undefined}
                        step="any"
                        placeholder={isPercentage ? 'e.g. 200' : '0.00'}
                        value={isPercentage ? formData.max_loan_percentage : formData.max_loan_amount}
                        onChange={(e) =>
                            onChange(isPercentage ? 'max_loan_percentage' : 'max_loan_amount', e.target.value)
                        }
                        required
                    />
                    {isPercentage && (
                        <Form.Text className="text-muted fs-11">
                            e.g. 200 allows up to twice the employee&apos;s salary.
                        </Form.Text>
                    )}
                </Form.Group>
            </Col>

            {/* Interest */}
            <Col md={6}>
                <Form.Group>
                    <Form.Label className="fs-13 fw-medium">
                        Interest Rate (% per year) <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                        type="number"
                        min="0"
                        max="100"
                        step="any"
                        value={formData.interest_rate}
                        onChange={(e) => onChange('interest_rate', e.target.value)}
                        required
                    />
                </Form.Group>
            </Col>
            <Col md={6}>
                <UniversalSearchableDropdown
                    label="Interest Method"
                    required
                    options={INTEREST_METHOD_OPTIONS}
                    value={formData.interest_method}
                    onChange={(e) => onChange('interest_method', e.target.value)}
                    showIcon={false}
                    isClearable={false}
                />
                <Form.Text className="text-muted fs-11">
                    Only used once interest is enabled for the company in Loan Settings. Flat charges
                    interest on the original principal for the whole term; reducing balance charges it
                    on what is still owed.
                </Form.Text>
            </Col>

            {/* Repayment */}
            <Col md={6}>
                <Form.Group>
                    <Form.Label className="fs-13 fw-medium">
                        Max Repayment Period (months) <span className="text-danger">*</span>
                    </Form.Label>
                    <Form.Control
                        type="number"
                        min="1"
                        step="1"
                        value={formData.max_repayment_period_months}
                        onChange={(e) => onChange('max_repayment_period_months', e.target.value)}
                        required
                    />
                </Form.Group>
            </Col>
            <Col md={6}>
                <UniversalSearchableDropdown
                    label="Repayment Type"
                    required
                    options={REPAYMENT_TYPE_OPTIONS}
                    value={formData.repayment_type}
                    onChange={(e) => onChange('repayment_type', e.target.value)}
                    showIcon={false}
                    isClearable={false}
                />
            </Col>

            {/* Description */}
            <Col md={12}>
                <Form.Group>
                    <Form.Label className="fs-13 fw-medium">Description</Form.Label>
                    <Form.Control
                        as="textarea"
                        rows={3}
                        placeholder="Optional description or eligibility notes..."
                        value={formData.description}
                        onChange={(e) => onChange('description', e.target.value)}
                    />
                </Form.Group>
            </Col>

            {/* Flags */}
            <Col md={6}>
                <Form.Group className="border rounded p-2 bg-light bg-opacity-50">
                    <Form.Check
                        type="switch"
                        id={`${idPrefix}-multiple-switch`}
                        label="Allow Multiple Loans"
                        checked={formData.allow_multiple}
                        onChange={(e) => onChange('allow_multiple', e.target.checked)}
                        className="fs-13 fw-medium"
                    />
                    <Form.Text className="text-muted fs-11 d-block mt-1">
                        An employee may hold more than one loan of this type at once.
                    </Form.Text>
                </Form.Group>
            </Col>
            <Col md={6}>
                <Form.Group className="border rounded p-2 bg-light bg-opacity-50">
                    <Form.Check
                        type="switch"
                        id={`${idPrefix}-active-switch`}
                        label={formData.is_active ? 'Active' : 'Inactive'}
                        checked={formData.is_active}
                        onChange={(e) => onChange('is_active', e.target.checked)}
                        className="fs-13 fw-medium"
                    />
                    <Form.Text className="text-muted fs-11 d-block mt-1">
                        Available for new loan applications.
                    </Form.Text>
                </Form.Group>
            </Col>
        </Row>
    );
};

export default LoanTypeFormFields;
