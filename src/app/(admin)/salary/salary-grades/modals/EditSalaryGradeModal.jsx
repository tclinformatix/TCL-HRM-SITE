'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import { showToast } from '@/utils/toast';

const EditSalaryGradeModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        grade_name: '',
        min_salary: '',
        max_salary: '',
        description: '',
        is_active: true,
    });

    useEffect(() => {
        if (show && record) {
            setFormData({
                grade_name: record.grade_name || '',
                min_salary: record.min_salary !== undefined && record.min_salary !== null ? String(record.min_salary) : '',
                max_salary: record.max_salary !== undefined && record.max_salary !== null ? String(record.max_salary) : '',
                description: record.description || '',
                is_active: record.is_active !== undefined ? Boolean(record.is_active) : true,
            });
        }
    }, [show, record]);

    const handleChange = (field, value) => {
        setFormData((prev) => ({ ...prev, [field]: value }));
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();

        if (!formData.grade_name.trim()) {
            showToast('Grade Name is required.', 'danger');
            return;
        }

        if (formData.min_salary === '' || isNaN(Number(formData.min_salary))) {
            showToast('Please enter a valid Minimum Salary.', 'danger');
            return;
        }

        if (formData.max_salary === '' || isNaN(Number(formData.max_salary))) {
            showToast('Please enter a valid Maximum Salary.', 'danger');
            return;
        }

        const minVal = parseFloat(formData.min_salary);
        const maxVal = parseFloat(formData.max_salary);

        if (minVal < 0) {
            showToast('Minimum Salary cannot be negative.', 'danger');
            return;
        }

        if (maxVal < minVal) {
            showToast('Maximum Salary cannot be less than Minimum Salary.', 'danger');
            return;
        }

        onSubmit({
            grade_name: formData.grade_name.trim(),
            min_salary: minVal.toFixed(2),
            max_salary: maxVal.toFixed(2),
            description: formData.description.trim(),
            is_active: Boolean(formData.is_active),
        });
    };

    const isSubmitDisabled =
        !formData.grade_name.trim() ||
        formData.min_salary === '' ||
        formData.max_salary === '' ||
        submitting;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={`Edit Salary Grade: ${record?.grade_name || ''}`}
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitIcon="solar:check-circle-broken"
            submitVariant="primary"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Row className="g-3">
                {/* Grade Code (Read-only reference) */}
                {record?.grade_code && (
                    <Col md={12}>
                        <div className="bg-light p-2 rounded d-flex justify-content-between align-items-center">
                            <span className="text-muted fs-12">Grade Code:</span>
                            <span className="font-monospace fw-semibold fs-13 text-dark">
                                {record.grade_code}
                            </span>
                        </div>
                    </Col>
                )}

                {/* Grade Name */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-medium">
                            Grade Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="text"
                            placeholder="e.g. Senior Level, Fourth Grade"
                            value={formData.grade_name}
                            onChange={(e) => handleChange('grade_name', e.target.value)}
                            required
                        />
                    </Form.Group>
                </Col>

                {/* Min Salary */}
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-medium">
                            Minimum Salary (৳) <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="number"
                            placeholder="0.00"
                            min="0"
                            step="0.01"
                            value={formData.min_salary}
                            onChange={(e) => handleChange('min_salary', e.target.value)}
                            required
                        />
                    </Form.Group>
                </Col>

                {/* Max Salary */}
                <Col md={6}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-medium">
                            Maximum Salary (৳) <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="number"
                            placeholder="0.00"
                            min="0"
                            step="0.01"
                            value={formData.max_salary}
                            onChange={(e) => handleChange('max_salary', e.target.value)}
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
                            placeholder="Optional description or notes about this salary grade..."
                            value={formData.description}
                            onChange={(e) => handleChange('description', e.target.value)}
                        />
                    </Form.Group>
                </Col>

                {/* Status Switch */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Check
                            type="switch"
                            id="edit-salary-grade-active-switch"
                            label={formData.is_active ? 'Active' : 'Inactive'}
                            checked={formData.is_active}
                            onChange={(e) => handleChange('is_active', e.target.checked)}
                            className="fs-13 fw-medium"
                        />
                        <Form.Text className="text-muted fs-11">
                            Toggle whether this salary grade is currently active.
                        </Form.Text>
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default EditSalaryGradeModal;
