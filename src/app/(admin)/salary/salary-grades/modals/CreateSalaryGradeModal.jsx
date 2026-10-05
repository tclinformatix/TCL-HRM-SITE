'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';
import { showToast } from '@/utils/toast';

const CreateSalaryGradeModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        company: '',
        grade_name: '',
        min_salary: '',
        max_salary: '',
        description: '',
        is_active: true,
    });

    useEffect(() => {
        if (show) {
            setFormData({
                company: preselectedCompany || (companies[0]?.id ? String(companies[0].id) : ''),
                grade_name: '',
                min_salary: '',
                max_salary: '',
                description: '',
                is_active: true,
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
            company_id: Number(formData.company),
            company: Number(formData.company),
            grade_name: formData.grade_name.trim(),
            min_salary: minVal.toFixed(2),
            max_salary: maxVal.toFixed(2),
            description: formData.description.trim(),
            is_active: Boolean(formData.is_active),
        });
    };

    const isSubmitDisabled =
        !formData.company ||
        !formData.grade_name.trim() ||
        formData.min_salary === '' ||
        formData.max_salary === '' ||
        submitting;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Salary Grade"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Create Salary Grade"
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
                            id="create-salary-grade-active-switch"
                            label={formData.is_active ? 'Active' : 'Inactive'}
                            checked={formData.is_active}
                            onChange={(e) => handleChange('is_active', e.target.checked)}
                            className="fs-13 fw-medium"
                        />
                        <Form.Text className="text-muted fs-11">
                            Active grades are available for employee salary assignments.
                        </Form.Text>
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default CreateSalaryGradeModal;
