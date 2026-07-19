'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';

const EditProjectTypeModal = ({
    show,
    onHide,
    onSubmit,
    projectType = null,
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        type_name: '',
    });

    useEffect(() => {
        if (show && projectType) {
            setFormData({
                type_name: projectType.type_name || '',
            });
        }
    }, [show, projectType]);

    const handleChange = (key, value) => {
        setFormData((prev) => ({
            ...prev,
            [key]: value,
        }));
    };

    const handleSubmit = (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!formData.type_name.trim()) {
            return;
        }

        onSubmit({
            type_name: formData.type_name.trim(),
        });
    };

    const companyName = projectType?.company?.company_name || '';

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Project Type"
            size="md"
            onSubmit={handleSubmit}
            submitLabel="Update Project Type"
            submitting={submitting}
            submitDisabled={!formData.type_name.trim()}
        >
            <Row className="g-3">
                {companyName && (
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label>Company</Form.Label>
                            <Form.Control
                                type="text"
                                value={companyName}
                                disabled
                                className="bg-light"
                            />
                        </Form.Group>
                    </Col>
                )}

                <Col md={12}>
                    <Form.Group>
                        <Form.Label>
                            Type Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="text"
                            value={formData.type_name}
                            onChange={(e) => handleChange('type_name', e.target.value)}
                            placeholder="e.g. Residential, Commercial, Infrastructure"
                            required
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default EditProjectTypeModal;
