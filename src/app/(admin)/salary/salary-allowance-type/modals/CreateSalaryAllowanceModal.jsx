'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { showToast } from '@/utils/toast';

const CALCULATION_TYPES = [
    { value: 'FIXED', label: 'Fixed Amount' },
    { value: 'PERCENTAGE', label: 'Percentage of Base Salary' },
];

const CreateSalaryAllowanceModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        company: '',
        allowance_name: '',
        calculation_type: 'FIXED',
        default_amount: '',
        is_taxable: true,
        is_mandatory: false,
        is_active: true,
        description: '',
    });

    useEffect(() => {
        if (show) {
            setFormData({
                company: preselectedCompany || (companies[0]?.id ? String(companies[0].id) : ''),
                allowance_name: '',
                calculation_type: 'FIXED',
                default_amount: '',
                is_taxable: true,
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

        if (!formData.allowance_name.trim()) {
            showToast('Allowance Name is required.', 'danger');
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

        onSubmit({
            company: Number(formData.company),
            company_id: Number(formData.company),
            allowance_name: formData.allowance_name.trim(),
            calculation_type: formData.calculation_type,
            default_amount: String(amt),
            is_taxable: Boolean(formData.is_taxable),
            is_mandatory: Boolean(formData.is_mandatory),
            is_active: Boolean(formData.is_active),
            description: formData.description.trim(),
        });
    };

    const isSubmitDisabled =
        !formData.company ||
        !formData.allowance_name.trim() ||
        formData.default_amount === '' ||
        submitting;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Salary Allowance Type"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Create Allowance Type"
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

                {/* Allowance Name */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-medium">
                            Allowance Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="text"
                            placeholder="e.g. House Rent, Mobile Allowance, Medical Allowance"
                            value={formData.allowance_name}
                            onChange={(e) => handleChange('allowance_name', e.target.value)}
                            required
                        />
                    </Form.Group>
                </Col>

                {/* Calculation Type */}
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
                                ? 'Percentage of Base Salary (%)'
                                : 'Default Amount (৳)'}{' '}
                            <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="number"
                            placeholder={formData.calculation_type === 'PERCENTAGE' ? 'e.g. 40' : '0.00'}
                            min="0"
                            max={formData.calculation_type === 'PERCENTAGE' ? '100' : undefined}
                            step="any"
                            value={formData.default_amount}
                            onChange={(e) => handleChange('default_amount', e.target.value)}
                            required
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
                            placeholder="Optional description or details about this allowance..."
                            value={formData.description}
                            onChange={(e) => handleChange('description', e.target.value)}
                        />
                    </Form.Group>
                </Col>

                {/* Settings & Flags */}
                <Col md={4}>
                    <Form.Group className="border rounded p-2 bg-light bg-opacity-50">
                        <Form.Check
                            type="switch"
                            id="create-allowance-taxable-switch"
                            label="Taxable Allowance"
                            checked={formData.is_taxable}
                            onChange={(e) => handleChange('is_taxable', e.target.checked)}
                            className="fs-13 fw-medium"
                        />
                        <Form.Text className="text-muted fs-11 d-block mt-1">
                            Subject to payroll income tax withholding.
                        </Form.Text>
                    </Form.Group>
                </Col>

                <Col md={4}>
                    <Form.Group className="border rounded p-2 bg-light bg-opacity-50">
                        <Form.Check
                            type="switch"
                            id="create-allowance-mandatory-switch"
                            label="Mandatory Allowance"
                            checked={formData.is_mandatory}
                            onChange={(e) => handleChange('is_mandatory', e.target.checked)}
                            className="fs-13 fw-medium"
                        />
                        <Form.Text className="text-muted fs-11 d-block mt-1">
                            Compulsory for all employees in grade.
                        </Form.Text>
                    </Form.Group>
                </Col>

                <Col md={4}>
                    <Form.Group className="border rounded p-2 bg-light bg-opacity-50">
                        <Form.Check
                            type="switch"
                            id="create-allowance-active-switch"
                            label={formData.is_active ? 'Active' : 'Inactive'}
                            checked={formData.is_active}
                            onChange={(e) => handleChange('is_active', e.target.checked)}
                            className="fs-13 fw-medium"
                        />
                        <Form.Text className="text-muted fs-11 d-block mt-1">
                            Available for assignment in payroll.
                        </Form.Text>
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default CreateSalaryAllowanceModal;
