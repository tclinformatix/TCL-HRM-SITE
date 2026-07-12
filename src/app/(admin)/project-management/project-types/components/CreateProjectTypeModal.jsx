'use client';

import React, { useState, useEffect } from 'react';
import { Form, Modal, Row, Col, Spinner } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const CreateProjectTypeModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        company: '',
        type_name: '',
    });

    useEffect(() => {
        if (show) {
            setFormData({
                company: preselectedCompany || '',
                type_name: '',
            });
        }
    }, [show, preselectedCompany]);

    const handleChange = (key, value) => {
        setFormData((prev) => ({
 ...prev,
[key]: value 
}));
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!formData.company || !formData.type_name.trim()) {
            return;
        }

        onSubmit({
            company: formData.company,
            type_name: formData.type_name.trim(),
        });
    };

    return (
        <Modal show={show} onHide={onHide} centered size="md">
            <Modal.Header closeButton>
                <Modal.Title>Create Project Type</Modal.Title>
            </Modal.Header>
            <Form onSubmit={handleSubmit}>
                <Modal.Body>
                    <Row className="g-3">
                        <Col md={12}>
                            <UniversalSearchableDropdown
                                label="Company"
                                required
                                options={companies.map(c => ({
 value: c.id,
label: c.company_name 
}))}
                                value={formData.company}
                                onChange={(e) => handleChange('company', e.target.value)}
                                placeholder="Select Company"
                                disabled={companies.length <= 1}
                                showIcon={false}
                            />
                        </Col>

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
                </Modal.Body>
                <Modal.Footer>
                    <AppButton variant="light" onClick={onHide} disabled={submitting}>
                        Cancel
                    </AppButton>
                    <AppButton
                        variant="primary"
                        type="submit"
                        className="d-inline-flex align-items-center gap-1"
                        disabled={submitting || !formData.company || !formData.type_name.trim()}
                    >
                        {submitting && <Spinner animation="border" size="sm" />}
                        <span>Create Project Type</span>
                    </AppButton>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default CreateProjectTypeModal;
