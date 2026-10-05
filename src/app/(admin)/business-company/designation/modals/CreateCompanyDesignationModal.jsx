'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { guideAnchor } from '@/guidance/anchor';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';

const CreateCompanyDesignationModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [errors, setErrors] = useState({});

    const [formData, setFormData] = useState({
        company: '',
        title: '',
        designation_weight: 0,
        is_management: false,
        is_executive: false,
        description: '',
    });

    useEffect(() => {
        if (show) {
            const initialCompany = preselectedCompany || (companies[0]?.id ? String(companies[0].id) : '');
            setErrors({});
            setFormData({
                company: initialCompany,
                title: '',
                designation_weight: 0,
                is_management: false,
                is_executive: false,
                description: '',
            });
        }
    }, [show, preselectedCompany, companies]);

    const handleCompanyChange = (newCompanyId) => {
        setFormData((prev) => ({
            ...prev,
            company: newCompanyId,
        }));
        if (errors.company) {
            setErrors((prev) => {
                const next = { ...prev };
                delete next.company;
                return next;
            });
        }
    };

    const handleChange = (key, value) => {
        setFormData((prev) => ({
            ...prev,
            [key]: value,
        }));
        if (errors[key]) {
            setErrors((prev) => {
                const next = { ...prev };
                delete next[key];
                return next;
            });
        }
    };

    const validate = () => {
        const newErrors = {};

        if (!formData.company) {
            newErrors.company = 'Company is required.';
        }
        if (!formData.title?.trim()) {
            newErrors.title = 'Designation Title is required.';
        } else if (formData.title.trim().length < 2) {
            newErrors.title = 'Designation Title must be at least 2 characters.';
        }

        const weightNum = Number(formData.designation_weight);
        if (formData.designation_weight === '' || isNaN(weightNum) || weightNum < 0) {
            newErrors.designation_weight = 'Designation weight must be a non-negative number.';
        }

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!validate()) return;

        const payload = {
            company: Number(formData.company),
            title: formData.title.trim(),
            designation_weight: Number(formData.designation_weight) || 0,
            is_management: Boolean(formData.is_management),
            is_executive: Boolean(formData.is_executive),
            description: formData.description?.trim() || '',
        };

        onSubmit(payload);
    };

    return (
        <AppModal
            guideId="designation.create"
            show={show}
            onHide={onHide}
            title="Create Company Designation"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Create Designation"
            submitting={submitting}
            submitDisabled={!formData.title?.trim() || !formData.company}
        >
            <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* Company Selection */}
                    <Col md={6} {...guideAnchor('designation.create.field.company')}>
                        <CompanyFilter
                            options={companies}
                            value={formData.company}
                            onChange={(e) => handleCompanyChange(e.target.value)}
                            label="Company"
                            required={true}
                            disabled={submitting}
                        />
                        {errors.company && (
                            <small className="text-danger d-block mt-1">{errors.company}</small>
                        )}
                    </Col>

                    {/* Designation Title */}
                    <Col md={6} {...guideAnchor('designation.create.field.title')}>
                        <Form.Group>
                            <Form.Label>
                                Designation Title <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="e.g. Senior Software Engineer"
                                value={formData.title}
                                maxLength={100}
                                onChange={(e) => handleChange('title', e.target.value)}
                                isInvalid={!!errors.title}
                                disabled={submitting}
                                required
                            />
                            <Form.Control.Feedback type="invalid">
                                {errors.title}
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    {/* Designation Weight */}
                    <Col md={6} {...guideAnchor('designation.create.field.designation_weight')}>
                        <Form.Group>
                            <Form.Label>Hierarchy Weight</Form.Label>
                            <Form.Control
                                type="number"
                                min={0}
                                placeholder="0"
                                value={formData.designation_weight}
                                onChange={(e) => handleChange('designation_weight', e.target.value)}
                                isInvalid={!!errors.designation_weight}
                                disabled={submitting}
                            />
                            <Form.Text className="text-muted fs-11">
                                Higher weight represents higher organizational seniority (e.g., Lead = 10, Mid = 4, Junior = 1).
                            </Form.Text>
                            <Form.Control.Feedback type="invalid">
                                {errors.designation_weight}
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    {/* Management & Executive Checkboxes */}
                    <Col md={6} {...guideAnchor('designation.create.field.roles')}>
                        <Form.Group className="d-flex flex-column">
                            <Form.Label>Roles</Form.Label>
                            <div className="d-flex align-items-center gap-4" style={{ height: '38px' }}>
                                <Form.Check
                                    type="switch"
                                    id="create-is-management"
                                    label="Management Role"
                                    checked={formData.is_management}
                                    onChange={(e) => handleChange('is_management', e.target.checked)}
                                    disabled={submitting}
                                />
                                <Form.Check
                                    type="switch"
                                    id="create-is-executive"
                                    label="Executive Role"
                                    checked={formData.is_executive}
                                    onChange={(e) => handleChange('is_executive', e.target.checked)}
                                    disabled={submitting}
                                />
                            </div>
                        </Form.Group>
                    </Col>

                    {/* Description */}
                    <Col md={12} {...guideAnchor('designation.create.field.description')}>
                        <Form.Group>
                            <Form.Label>Description / Job Responsibilities</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Enter designation responsibilities, qualifications, or organizational notes..."
                                value={formData.description}
                                onChange={(e) => handleChange('description', e.target.value)}
                                disabled={submitting}
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default CreateCompanyDesignationModal;
