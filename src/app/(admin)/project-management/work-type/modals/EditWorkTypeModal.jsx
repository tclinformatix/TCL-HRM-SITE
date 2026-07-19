'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';

const EditWorkTypeModal = ({
    show,
    onHide,
    onSubmit,
    workType = null,
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        work_type: '',
    });

    useEffect(() => {
        if (show && workType) {
            setFormData({
                work_type: workType.work_type || '',
            });
        }
    }, [show, workType]);

    const handleChange = (key, value) => {
        setFormData((prev) => ({
            ...prev,
            [key]: value,
        }));
    };

    const handleSubmit = (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!formData.work_type.trim()) {
            return;
        }

        onSubmit({
            work_type: formData.work_type.trim(),
        });
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Work Type"
            size="md"
            onSubmit={handleSubmit}
            submitLabel="Update Work Type"
            submitting={submitting}
            submitDisabled={!formData.work_type.trim()}
        >
            <Row className="g-3">
                {workType?.company?.company_name && (
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label>Company</Form.Label>
                            <Form.Control
                                type="text"
                                value={workType.company.company_name}
                                disabled
                                className="bg-light"
                            />
                        </Form.Group>
                    </Col>
                )}

                <Col md={12}>
                    <Form.Group>
                        <Form.Label>
                            Work Type Name <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="text"
                            value={formData.work_type}
                            onChange={(e) => handleChange('work_type', e.target.value)}
                            placeholder="e.g. Construction"
                            required
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default EditWorkTypeModal;
