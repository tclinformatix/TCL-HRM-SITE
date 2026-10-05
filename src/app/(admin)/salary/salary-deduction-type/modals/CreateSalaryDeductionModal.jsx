'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { showToast } from '@/utils/toast';

const CATEGORY_OPTIONS = [
    { value: 'STATUTORY', label: 'Statutory Deduction' },
    { value: 'TAX', label: 'Tax' },
    { value: 'INSURANCE', label: 'Insurance' },
    { value: 'LOAN', label: 'Loan Repayment' },
    { value: 'ADVANCE', label: 'Salary Advance' },
    { value: 'VOLUNTARY', label: 'Voluntary Deduction' },
    { value: 'OTHER', label: 'Other' },
];

const CALCULATION_TYPES = [
    { value: 'FIXED', label: 'Fixed Amount' },
    { value: 'PERCENTAGE', label: 'Percentage of Gross Salary' },
];

const CreateSalaryDeductionModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        company: '',
        deduction_name: '',
        category: 'STATUTORY',
        calculation_type: 'FIXED',
        default_amount: '',
        max_deduction_amount: '',
        is_mandatory: false,
        is_active: true,
        description: '',
    });

    useEffect(() => {
        if (show) {
            setFormData({
                company: preselectedCompany || (companies[0]?.id ? String(companies[0].id) : ''),
                deduction_name: '',
                category: 'STATUTORY',
                calculation_type: 'FIXED',
                default_amount: '',
                max_deduction_amount: '',
                is_mandatory: false,
                is_active: true,
                description: '',
            });
        }
    }, [show, preselectedCompany, companies]);

    const handleChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();

        if (!formData.company) {
            showToast('Please select a company.', 'danger');
            return;
        }

        if (!formData.deduction_name.trim()) {
            showToast('Deduction Name is required.', 'danger');
            return;
        }

        if (!formData.category) {
            showToast('Please select a category.', 'danger');
            return;
        }

        if (formData.default_amount === '' || isNaN(Number(formData.default_amount))) {
            showToast('Please enter a valid default amount.', 'danger');
            return;
        }

        const amt = Number(formData.default_amount);
        if (amt < 0) {
            showToast('Default amount cannot be negative.', 'danger');
            return;
        }

        if (formData.calculation_type === 'PERCENTAGE' && amt > 100) {
            showToast('Percentage cannot exceed 100%.', 'danger');
            return;
        }

        let maxAmt = null;
        if (formData.max_deduction_amount !== '' && formData.max_deduction_amount !== null) {
            const parsedMax = Number(formData.max_deduction_amount);
            if (isNaN(parsedMax) || parsedMax < 0) {
                showToast('Please enter a valid maximum deduction amount.', 'danger');
                return;
            }
            maxAmt = String(parsedMax);
        }

        onSubmit({
            company: Number(formData.company),
            company_id: Number(formData.company),
            deduction_name: formData.deduction_name.trim(),
            category: formData.category,
            calculation_type: formData.calculation_type,
            default_amount: String(amt),
            max_deduction_amount: maxAmt,
            is_mandatory: Boolean(formData.is_mandatory),
            is_active: Boolean(formData.is_active),
            description: formData.description.trim(),
        });
    };

    const isSubmitDisabled =
        !formData.company ||
        !formData.deduction_name.trim() ||
        formData.default_amount === '' ||
        submitting;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Salary Deduction Type"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Create Deduction Type"
            submitIcon="solar:add-circle-broken"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Row className="g-3">
                {/* Company Selection */}
                <Col md={12}>
                    <CompanyFilter
                        options={companies}
                        value={formData.company}
                        onChange={(e) => handleChange('company', e.target.value)}
                        disabled={Boolean(preselectedCompany) && companies.length <= 1}
                        required
                        valueKey="id"
                        labelKey="name"
                    />
                </Col>

                {/* Deduction Name */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-medium">
                            Deduction Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="text"
                            placeholder="e.g. Provident Fund, Mess Fooding, Tax Deduction"
                            value={formData.deduction_name}
                            onChange={(e) => handleChange('deduction_name', e.target.value)}
                            required
                        />
                    </Form.Group>
                </Col>

                {/* Category Dropdown */}
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Category"
                        required
                        options={CATEGORY_OPTIONS}
                        value={formData.category}
                        onChange={(e) => handleChange('category', e.target.value)}
                        placeholder="Select category..."
                        showIcon={false}
                        isClearable={false}
                    />
                </Col>

                {/* Calculation Type Dropdown */}
                <Col md={6}>
                    <UniversalSearchableDropdown
                        label="Calculation Type"
                        required
                        options={CALCULATION_TYPES}
                        value={formData.calculation_type}
                        onChange={(e) => handleChange('calculation_type', e.target.value)}
                        placeholder="Select calculation type..."
                        showIcon={false}
                        isClearable={false}
                    />
                </Col>

                {/* Default Amount */}
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-medium">
                            {formData.calculation_type === 'PERCENTAGE'
                                ? 'Percentage of Gross Salary (%)'
                                : 'Default Amount (৳)'}{' '}
                            <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="number"
                            placeholder={formData.calculation_type === 'PERCENTAGE' ? 'e.g. 10' : '0.00'}
                            min="0"
                            max={formData.calculation_type === 'PERCENTAGE' ? '100' : undefined}
                            step="any"
                            value={formData.default_amount}
                            onChange={(e) => handleChange('default_amount', e.target.value)}
                            required
                        />
                    </Form.Group>
                </Col>

                {/* Max Deduction Amount */}
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-medium">
                            Maximum Deduction Cap (৳)
                        </Form.Label>
                        <Form.Control
                            type="number"
                            placeholder="Optional maximum limit (e.g. 8000.00)"
                            min="0"
                            step="any"
                            value={formData.max_deduction_amount}
                            onChange={(e) => handleChange('max_deduction_amount', e.target.value)}
                        />
                    </Form.Group>
                </Col>

                {/* Description */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-medium">
                            Description
                        </Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            placeholder="Optional description or policy details about this deduction..."
                            value={formData.description}
                            onChange={(e) => handleChange('description', e.target.value)}
                        />
                    </Form.Group>
                </Col>

                {/* Settings & Flags */}
                <Col md={6}>
                    <Form.Group className="border rounded p-2 bg-light bg-opacity-50">
                        <Form.Check
                            type="switch"
                            id="create-deduction-mandatory-switch"
                            label="Mandatory Deduction"
                            checked={formData.is_mandatory}
                            onChange={(e) => handleChange('is_mandatory', e.target.checked)}
                            className="fs-13 fw-medium"
                        />
                        <Form.Text className="text-muted fs-11 d-block mt-1">
                            Compulsory for all eligible employees in payroll.
                        </Form.Text>
                    </Form.Group>
                </Col>

                <Col md={6}>
                    <Form.Group className="border rounded p-2 bg-light bg-opacity-50">
                        <Form.Check
                            type="switch"
                            id="create-deduction-active-switch"
                            label={formData.is_active ? 'Active' : 'Inactive'}
                            checked={formData.is_active}
                            onChange={(e) => handleChange('is_active', e.target.checked)}
                            className="fs-13 fw-medium"
                        />
                        <Form.Text className="text-muted fs-11 d-block mt-1">
                            Available for assignment in salary structures.
                        </Form.Text>
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default CreateSalaryDeductionModal;
