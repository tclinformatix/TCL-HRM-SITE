'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { guideAnchor } from '@/guidance/anchor';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const CreateIndustryModal = ({
    show,
    onHide,
    onSubmit,
    industryTypeOptions = [],
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        name: '',
        industry_type: '',
        description: '',
    });

    useEffect(() => {
        if (show) {
            setFormData({
                name: '',
                industry_type: '',
                description: '',
            });
        }
    }, [show]);

    const handleChange = (key, value) => {
        setFormData((prev) => ({
            ...prev,
            [key]: value,
        }));
    };

    const handleSubmit = (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!formData.name.trim() || !formData.industry_type) {
            return;
        }

        onSubmit({
            name: formData.name.trim(),
            industry_type: formData.industry_type,
            description: formData.description.trim(),
        });
    };

    return (
        <AppModal
            guideId="industry.create"
            show={show}
            onHide={onHide}
            title="Create Industry"
            size="md"
            onSubmit={handleSubmit}
            submitLabel="Create Industry"
            submitting={submitting}
            submitDisabled={!formData.name.trim() || !formData.industry_type}
        >
            <Row className="g-3">
                <Col md={12} {...guideAnchor('industry.create.field.name')}>
                    <Form.Group>
                        <Form.Label>
                            Industry Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="text"
                            value={formData.name}
                            maxLength={100}
                            onChange={(e) => handleChange('name', e.target.value)}
                            placeholder="Enter industry name"
                            required
                        />
                    </Form.Group>
                </Col>

                <Col md={12} {...guideAnchor('industry.create.field.industry_type')}>
                    <UniversalSearchableDropdown
                        label="Industry Type"
                        required
                        options={industryTypeOptions}
                        value={formData.industry_type}
                        onChange={(e) => handleChange('industry_type', e.target.value)}
                        placeholder="Select Industry Type"
                    />
                </Col>

                <Col md={12} {...guideAnchor('industry.create.field.description')}>
                    <Form.Group>
                        <Form.Label>Description</Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            value={formData.description}
                            onChange={(e) => handleChange('description', e.target.value)}
                            placeholder="Enter industry description (optional)"
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default CreateIndustryModal;
