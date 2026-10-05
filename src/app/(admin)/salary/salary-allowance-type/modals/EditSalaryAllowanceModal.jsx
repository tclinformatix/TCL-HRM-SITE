'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { showToast } from '@/utils/toast';

const CALCULATION_TYPES = [
    { value: 'FIXED', label: 'Fixed Amount' },
    { value: 'PERCENTAGE', label: 'Percentage of Base Salary' },
];

const EditSalaryAllowanceModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        allowance_name: '',
        calculation_type: 'FIXED',
        default_amount: '',
        is_taxable: true,
        is_mandatory: false,
        is_active: true,
        description: '',
    });

    useEffect(() => {
        if (show && record) {
            setFormData({
                allowance_name: record.allowance_name || '',
                calculation_type: record.calculation_type || 'FIXED',
                default_amount:
                    record.default_amount !== undefined && record.default_amount !== null
                        ? String(record.default_amount)
                        : '',
                is_taxable:
                    record.is_taxable !== undefined ? Boolean(record.is_taxable) : true,
                is_mandatory:
                    record.is_mandatory !== undefined ? Boolean(record.is_mandatory) : false,
                is_active:
                    record.is_active !== undefined ? Boolean(record.is_active) : true,
                description: record.description || '',
            });
        }
    }, [show, record]);

    const handleChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();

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
        !formData.allowance_name.trim() ||
        formData.default_amount === '' ||
        submitting;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={`Edit Salary Allowance Type: ${record?.allowance_name || ''}`}
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitIcon="solar:check-circle-broken"
            submitVariant="primary"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Row className="g-3">
                {/* Allowance Code (Read-only reference) */}
                {record?.allowance_code && (
                    <Col md={12}>
                        <div className="p-2 bg-light border rounded d-flex align-items-center justify-content-between">
                            <span className="text-muted fs-12 fw-medium">
                                Allowance Code:
                            </span>
                            <span className="badge bg-secondary-subtle text-secondary font-monospace fs-12">
                                {record.allowance_code}
                            </span>
                        </div>
                    </Col>
                )}

                {/* Allowance Name */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-medium">
                            Allowance Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="text"
                            placeholder="e.g. House Rent, Mobile Allowance"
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
                            id="edit-allowance-taxable-switch"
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
                            id="edit-allowance-mandatory-switch"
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
                            id="edit-allowance-active-switch"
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

export default EditSalaryAllowanceModal;
