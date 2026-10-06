'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, InputGroup } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const DEFAULT_CALC_OPTIONS = [
    { value: 'FIXED', label: 'Fixed Amount' },
    { value: 'PERCENTAGE', label: 'Percentage of Salary' },
    { value: 'PERFORMANCE', label: 'Performance Based' },
];

const INITIAL_FORM_STATE = {
    company: '',
    bonus_name: '',
    calculation_type: 'FIXED',
    default_amount: '',
    percentage: '',
    is_taxable: true,
    is_recurring: false,
    is_active: true,
    description: '',
};

export default function CreateBonusTypeModal({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    calculationTypes = DEFAULT_CALC_OPTIONS,
    submitting = false,
}) {
    const [formData, setFormData] = useState(INITIAL_FORM_STATE);
    const [validated, setValidated] = useState(false);
    const [clientErrors, setClientErrors] = useState({});

    useEffect(() => {
        if (show) {
            setFormData({
                ...INITIAL_FORM_STATE,
                company: preselectedCompany || (companies[0]?.id ? String(companies[0].id) : ''),
            });
            setValidated(false);
            setClientErrors({});
        }
    }, [show, preselectedCompany, companies]);

    const calcOptions = useMemo(() => {
        return calculationTypes?.length ? calculationTypes : DEFAULT_CALC_OPTIONS;
    }, [calculationTypes]);

    const handleChange = (field, value) => {
        setFormData((prev) => {
            const next = { ...prev, [field]: value };
            // Clear opposite field when switching calculation types
            if (field === 'calculation_type') {
                if (value === 'FIXED') {
                    next.percentage = '';
                } else if (value === 'PERCENTAGE') {
                    next.default_amount = '';
                }
            }
            return next;
        });

        if (clientErrors[field]) {
            setClientErrors((prev) => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
        }
    };

    const validateForm = () => {
        const errors = {};

        if (!formData.company) {
            errors.company = 'Company is required.';
        }

        if (!formData.bonus_name?.trim()) {
            errors.bonus_name = 'Bonus Name is required.';
        }

        if (!formData.calculation_type) {
            errors.calculation_type = 'Calculation Type is required.';
        }

        if (formData.calculation_type === 'FIXED') {
            if (!formData.default_amount || isNaN(Number(formData.default_amount)) || Number(formData.default_amount) < 0) {
                errors.default_amount = 'Please enter a valid amount (>= 0).';
            }
        } else if (formData.calculation_type === 'PERCENTAGE') {
            const pct = Number(formData.percentage);
            if (formData.percentage === '' || isNaN(pct) || pct < 0 || pct > 100) {
                errors.percentage = 'Please enter a valid percentage between 0 and 100.';
            }
        }

        setClientErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setValidated(true);

        if (!validateForm()) return;

        onSubmit({
            company: formData.company,
            bonus_name: formData.bonus_name.trim(),
            calculation_type: formData.calculation_type,
            default_amount: formData.calculation_type === 'PERCENTAGE' ? null : (formData.default_amount ? formData.default_amount : null),
            percentage: formData.calculation_type === 'FIXED' ? null : (formData.percentage ? formData.percentage : null),
            is_taxable: Boolean(formData.is_taxable),
            is_recurring: Boolean(formData.is_recurring),
            is_active: Boolean(formData.is_active),
            description: formData.description ? formData.description.trim() : '',
        });
    };

    const isSubmitDisabled = !formData.bonus_name?.trim() || !formData.company;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Bonus Type"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Create Bonus Type"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Form noValidate onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* 1. Company Selection */}
                    <Col md={12}>
                        <CompanyFilter
                            options={companies}
                            value={formData.company}
                            onChange={(e) => handleChange('company', e.target.value)}
                            disabled={Boolean(preselectedCompany)}
                            required
                            label="Company"
                            valueKey="id"
                            labelKey="name"
                        />
                        {clientErrors.company && (
                            <div className="text-danger fs-12 mt-1">{clientErrors.company}</div>
                        )}
                    </Col>

                    {/* 2. Bonus Name */}
                    <Col md={7}>
                        <Form.Group controlId="create_bonus_name">
                            <Form.Label className="fw-semibold">
                                Bonus Name <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="e.g. Eid Bonus, Performance Bonus, Annual Bonus"
                                value={formData.bonus_name}
                                onChange={(e) => handleChange('bonus_name', e.target.value)}
                                isInvalid={!!clientErrors.bonus_name}
                                required
                            />
                            {clientErrors.bonus_name && (
                                <Form.Control.Feedback type="invalid">
                                    {clientErrors.bonus_name}
                                </Form.Control.Feedback>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 3. Calculation Type */}
                    <Col md={5}>
                        <Form.Group controlId="create_calculation_type">
                            <UniversalSearchableDropdown
                                label="Calculation Type"
                                required
                                options={calcOptions}
                                value={formData.calculation_type}
                                onChange={(e) => handleChange('calculation_type', e.target.value)}
                                placeholder="Select Calculation Type"
                                isClearable={false}
                                showIcon={false}
                            />
                            {clientErrors.calculation_type && (
                                <div className="text-danger fs-12 mt-1">{clientErrors.calculation_type}</div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 4. Conditional: Default Amount for FIXED */}
                    {formData.calculation_type === 'FIXED' && (
                        <Col md={6}>
                            <Form.Group controlId="create_default_amount">
                                <Form.Label className="fw-semibold">
                                    Default Amount (BDT) <span className="text-danger">*</span>
                                </Form.Label>
                                <InputGroup hasValidation>
                                    <InputGroup.Text className="bg-light font-monospace fw-semibold">৳</InputGroup.Text>
                                    <Form.Control
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        placeholder="0.00"
                                        value={formData.default_amount}
                                        onChange={(e) => handleChange('default_amount', e.target.value)}
                                        isInvalid={!!clientErrors.default_amount}
                                        required
                                    />
                                    {clientErrors.default_amount && (
                                        <Form.Control.Feedback type="invalid">
                                            {clientErrors.default_amount}
                                        </Form.Control.Feedback>
                                    )}
                                </InputGroup>
                                <Form.Text className="text-muted fs-11">
                                    Fixed cash disbursement amount per eligible employee.
                                </Form.Text>
                            </Form.Group>
                        </Col>
                    )}

                    {/* 5. Conditional: Percentage for PERCENTAGE */}
                    {formData.calculation_type === 'PERCENTAGE' && (
                        <Col md={6}>
                            <Form.Group controlId="create_percentage">
                                <Form.Label className="fw-semibold">
                                    Percentage of Base Salary (%) <span className="text-danger">*</span>
                                </Form.Label>
                                <InputGroup hasValidation>
                                    <Form.Control
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        max="100"
                                        placeholder="e.g. 50"
                                        value={formData.percentage}
                                        onChange={(e) => handleChange('percentage', e.target.value)}
                                        isInvalid={!!clientErrors.percentage}
                                        required
                                    />
                                    <InputGroup.Text className="bg-light fw-semibold">%</InputGroup.Text>
                                    {clientErrors.percentage && (
                                        <Form.Control.Feedback type="invalid">
                                            {clientErrors.percentage}
                                        </Form.Control.Feedback>
                                    )}
                                </InputGroup>
                                <Form.Text className="text-muted fs-11">
                                    Calculated dynamically as a percentage of each employee's salary.
                                </Form.Text>
                            </Form.Group>
                        </Col>
                    )}

                    {/* 6. Optional Baseline fields for PERFORMANCE */}
                    {formData.calculation_type === 'PERFORMANCE' && (
                        <>
                            <Col md={6}>
                                <Form.Group controlId="create_perf_amount">
                                    <Form.Label className="fw-semibold">Baseline Amount (Optional)</Form.Label>
                                    <InputGroup>
                                        <InputGroup.Text className="bg-light font-monospace fw-semibold">৳</InputGroup.Text>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            placeholder="0.00"
                                            value={formData.default_amount}
                                            onChange={(e) => handleChange('default_amount', e.target.value)}
                                        />
                                    </InputGroup>
                                </Form.Group>
                            </Col>
                            <Col md={6}>
                                <Form.Group controlId="create_perf_pct">
                                    <Form.Label className="fw-semibold">Baseline Percentage (Optional)</Form.Label>
                                    <InputGroup>
                                        <Form.Control
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            max="100"
                                            placeholder="e.g. 100"
                                            value={formData.percentage}
                                            onChange={(e) => handleChange('percentage', e.target.value)}
                                        />
                                        <InputGroup.Text className="bg-light fw-semibold">%</InputGroup.Text>
                                    </InputGroup>
                                </Form.Group>
                            </Col>
                        </>
                    )}

                    {/* 7. Settings / Flags Section */}
                    <Col md={12}>
                        <div className="p-3 bg-light rounded-3 border">
                            <span className="fw-semibold d-block mb-2 text-dark fs-13">Configuration & Policy Rules</span>
                            <Row className="g-3">
                                <Col sm={4}>
                                    <Form.Check
                                        type="switch"
                                        id="create_is_taxable"
                                        label="Taxable"
                                        checked={formData.is_taxable}
                                        onChange={(e) => handleChange('is_taxable', e.target.checked)}
                                    />
                                    <small className="text-muted fs-11 d-block mt-1">
                                        Subject to payroll tax withholding
                                    </small>
                                </Col>
                                <Col sm={4}>
                                    <Form.Check
                                        type="switch"
                                        id="create_is_recurring"
                                        label="Recurring"
                                        checked={formData.is_recurring}
                                        onChange={(e) => handleChange('is_recurring', e.target.checked)}
                                    />
                                    <small className="text-muted fs-11 d-block mt-1">
                                        Repeats every payroll cycle automatically
                                    </small>
                                </Col>
                                <Col sm={4}>
                                    <Form.Check
                                        type="switch"
                                        id="create_is_active"
                                        label="Active"
                                        checked={formData.is_active}
                                        onChange={(e) => handleChange('is_active', e.target.checked)}
                                    />
                                    <small className="text-muted fs-11 d-block mt-1">
                                        Available for assignment and calculation
                                    </small>
                                </Col>
                            </Row>
                        </div>
                    </Col>

                    {/* 8. Description */}
                    <Col md={12}>
                        <Form.Group controlId="create_description">
                            <Form.Label className="fw-semibold">Description / Notes</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                placeholder="Enter operational notes or policy guidelines for this bonus type..."
                                value={formData.description}
                                onChange={(e) => handleChange('description', e.target.value)}
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
}
