'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, InputGroup } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const DEFAULT_CALC_OPTIONS = [
    { value: 'FIXED', label: 'Fixed Amount' },
    { value: 'PERCENTAGE', label: 'Percentage of Salary' },
    { value: 'PERFORMANCE', label: 'Performance Based' },
];

export default function EditBonusTypeModal({
    show,
    onHide,
    onSubmit,
    bonusType = null,
    calculationTypes = DEFAULT_CALC_OPTIONS,
    submitting = false,
}) {
    const [formData, setFormData] = useState({
        bonus_name: '',
        calculation_type: 'FIXED',
        default_amount: '',
        percentage: '',
        is_taxable: true,
        is_recurring: false,
        is_active: true,
        description: '',
    });
    const [clientErrors, setClientErrors] = useState({});

    useEffect(() => {
        if (show && bonusType) {
            setFormData({
                bonus_name: bonusType.bonus_name || '',
                calculation_type: bonusType.calculation_type || 'FIXED',
                default_amount: bonusType.default_amount !== null && bonusType.default_amount !== undefined ? String(bonusType.default_amount) : '',
                percentage: bonusType.percentage !== null && bonusType.percentage !== undefined ? String(bonusType.percentage) : '',
                is_taxable: Boolean(bonusType.is_taxable ?? true),
                is_recurring: Boolean(bonusType.is_recurring ?? false),
                is_active: Boolean(bonusType.is_active ?? true),
                description: bonusType.description || '',
            });
            setClientErrors({});
        }
    }, [show, bonusType]);

    const calcOptions = useMemo(() => {
        return calculationTypes?.length ? calculationTypes : DEFAULT_CALC_OPTIONS;
    }, [calculationTypes]);

    const handleChange = (field, value) => {
        setFormData((prev) => {
            const next = { ...prev, [field]: value };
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
        if (!validateForm()) return;

        const payload = {
            bonus_name: formData.bonus_name.trim(),
            calculation_type: formData.calculation_type,
            default_amount: formData.calculation_type === 'PERCENTAGE' ? null : (formData.default_amount ? formData.default_amount : null),
            percentage: formData.calculation_type === 'FIXED' ? null : (formData.percentage ? formData.percentage : null),
            is_taxable: Boolean(formData.is_taxable),
            is_recurring: Boolean(formData.is_recurring),
            is_active: Boolean(formData.is_active),
            description: formData.description ? formData.description.trim() : '',
        };

        const targetId = bonusType?.id || bonusType?.pk;
        onSubmit(targetId, payload);
    };

    const companyName = bonusType?.company_details?.name || bonusType?.company_name || '—';
    const isSubmitDisabled = !formData.bonus_name?.trim();

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={`Edit Bonus Type: ${bonusType?.bonus_name || ''}`}
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Form noValidate onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* Readonly Company & Code Info Banner */}
                    <Col md={12}>
                        <div className="d-flex align-items-center justify-content-between p-2 px-3 bg-light rounded border">
                            <div className="d-flex align-items-center gap-2">
                                <span className="text-muted fs-12">Company:</span>
                                <span className="fw-semibold text-dark fs-13">{companyName}</span>
                            </div>
                            {bonusType?.bonus_code && (
                                <div className="d-flex align-items-center gap-2">
                                    <span className="text-muted fs-12">Code:</span>
                                    <span className="badge bg-secondary-subtle text-secondary font-monospace border fs-12">
                                        {bonusType.bonus_code}
                                    </span>
                                </div>
                            )}
                        </div>
                    </Col>

                    {/* Bonus Name */}
                    <Col md={7}>
                        <Form.Group controlId="edit_bonus_name">
                            <Form.Label className="fw-semibold">
                                Bonus Name <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="e.g. Eid Bonus, Performance Bonus"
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

                    {/* Calculation Type */}
                    <Col md={5}>
                        <Form.Group controlId="edit_calculation_type">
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

                    {/* Conditional: Default Amount for FIXED */}
                    {formData.calculation_type === 'FIXED' && (
                        <Col md={6}>
                            <Form.Group controlId="edit_default_amount">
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
                            </Form.Group>
                        </Col>
                    )}

                    {/* Conditional: Percentage for PERCENTAGE */}
                    {formData.calculation_type === 'PERCENTAGE' && (
                        <Col md={6}>
                            <Form.Group controlId="edit_percentage">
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
                            </Form.Group>
                        </Col>
                    )}

                    {/* Optional Baseline fields for PERFORMANCE */}
                    {formData.calculation_type === 'PERFORMANCE' && (
                        <>
                            <Col md={6}>
                                <Form.Group controlId="edit_perf_amount">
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
                                <Form.Group controlId="edit_perf_pct">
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

                    {/* Policy Rules & Flags */}
                    <Col md={12}>
                        <div className="p-3 bg-light rounded-3 border">
                            <span className="fw-semibold d-block mb-2 text-dark fs-13">Configuration & Policy Rules</span>
                            <Row className="g-3">
                                <Col sm={4}>
                                    <Form.Check
                                        type="switch"
                                        id="edit_is_taxable"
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
                                        id="edit_is_recurring"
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
                                        id="edit_is_active"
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

                    {/* Description */}
                    <Col md={12}>
                        <Form.Group controlId="edit_description">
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
