'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { guideAnchor } from '@/guidance/anchor';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';

const EditCompanyDesignationModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    companies = [],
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
        if (show && record) {
            const companyVal = record.company ? String(record.company) : '';
            setErrors({});
            setFormData({
                company: companyVal,
                title: record.title || '',
                designation_weight: record.designation_weight !== undefined && record.designation_weight !== null ? record.designation_weight : 0,
                is_management: Boolean(record.is_management),
                is_executive: Boolean(record.is_executive),
                description: record.description || '',
            });
        }
    }, [show, record]);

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
            title: formData.title.trim(),
            designation_weight: Number(formData.designation_weight) || 0,
            is_management: Boolean(formData.is_management),
            is_executive: Boolean(formData.is_executive),
            description: formData.description?.trim() || '',
        };

        if (record?.id) {
            onSubmit(record.id, payload);
        }
    };

    return (
        <AppModal
            guideId="designation/detail.edit"
            show={show}
            onHide={onHide}
            title={`Edit Designation: ${record?.title || ''}`}
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
            submitDisabled={!formData.title?.trim()}
        >
            <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* Company (Read-Only) */}
                    <Col md={6} {...guideAnchor('designation/detail.edit.field.company')}>
                        <CompanyFilter
                            options={companies}
                            value={formData.company}
                            label="Company"
                            disabled={true}
                        />
                    </Col>

                    {/* Designation Title */}
                    <Col md={6} {...guideAnchor('designation/detail.edit.field.title')}>
                        <Form.Group>
                            <Form.Label>
                                Designation Title <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="e.g. Lead Software Architect"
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
                    <Col md={6} {...guideAnchor('designation/detail.edit.field.designation_weight')}>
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
                                Higher weight represents higher organizational seniority.
                            </Form.Text>
                            <Form.Control.Feedback type="invalid">
                                {errors.designation_weight}
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    {/* Management & Executive Switches */}
                    <Col md={6} {...guideAnchor('designation/detail.edit.field.roles')}>
                        <Form.Group className="d-flex flex-column">
                            <Form.Label>Roles</Form.Label>
                            <div className="d-flex align-items-center gap-4" style={{ height: '38px' }}>
                                <Form.Check
                                    type="switch"
                                    id="edit-is-management"
                                    label="Management Role"
                                    checked={formData.is_management}
                                    onChange={(e) => handleChange('is_management', e.target.checked)}
                                    disabled={submitting}
                                />
                                <Form.Check
                                    type="switch"
                                    id="edit-is-executive"
                                    label="Executive Role"
                                    checked={formData.is_executive}
                                    onChange={(e) => handleChange('is_executive', e.target.checked)}
                                    disabled={submitting}
                                />
                            </div>
                        </Form.Group>
                    </Col>

                    {/* Description */}
                    <Col md={12} {...guideAnchor('designation/detail.edit.field.description')}>
                        <Form.Group>
                            <Form.Label>Description / Job Responsibilities</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Enter designation responsibilities or organizational notes..."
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

export default EditCompanyDesignationModal;
