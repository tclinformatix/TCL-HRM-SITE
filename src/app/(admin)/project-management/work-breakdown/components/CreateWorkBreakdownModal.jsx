'use client';

import React, { useState, useEffect } from 'react';
import { Form, Modal, Row, Col, Spinner } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const CreateWorkBreakdownModal = ({
    show,
    onHide,
    onSubmit,
    workTypeOptions = [],
    preselectedWorkType = '',
    companyName = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        name: '',
        work_type: '',
    });

    useEffect(() => {
        if (show) {
            setFormData({
                name: '',
                work_type: preselectedWorkType || '',
            });
        }
    }, [show, preselectedWorkType]);

    const handleChange = (key, value) => {
        setFormData((prev) => ({
 ...prev,
[key]: value 
}));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!formData.name.trim() || !formData.work_type) {
            return;
        }

        onSubmit({
            name: formData.name.trim(),
            work_type: Number(formData.work_type),
        });
    };

    return (
        <Modal show={show} onHide={onHide} centered size="md">
            <Modal.Header closeButton>
                <Modal.Title>Create Work Breakdown</Modal.Title>
            </Modal.Header>
            <Form onSubmit={handleSubmit}>
                <Modal.Body>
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
                            <UniversalSearchableDropdown
                                label="Work Type"
                                required
                                options={workTypeOptions}
                                value={formData.work_type}
                                onChange={(e) => handleChange('work_type', e.target.value)}
                                placeholder="Select Work Type"
                                showIcon={false}
                            />
                        </Col>

                        <Col md={12}>
                            <Form.Group>
                                <Form.Label>
                                    Work Breakdown Name <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="text"
                                    value={formData.name}
                                    onChange={(e) => handleChange('name', e.target.value)}
                                    placeholder="e.g. Architectural plans"
                                    required
                                />
                            </Form.Group>
                        </Col>
                    </Row>
                </Modal.Body>
                <Modal.Footer>
                    <AppButton variant="light" onClick={onHide} disabled={submitting}>
                        Cancel
                    </AppButton>
                    <AppButton
                        variant="primary"
                        type="submit"
                        className="d-inline-flex align-items-center gap-1"
                        disabled={submitting || !formData.name.trim() || !formData.work_type}
                    >
                        {submitting && <Spinner animation="border" size="sm" />}
                        <span>Create Work Breakdown</span>
                    </AppButton>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default CreateWorkBreakdownModal;
