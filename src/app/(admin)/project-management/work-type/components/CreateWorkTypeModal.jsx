'use client';

import React, { useState, useEffect } from 'react';
import { Form, Modal, Row, Col, Spinner } from 'react-bootstrap';
import AppButton from '@/components/ui/AppButton';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

const CreateWorkTypeModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        company: '',
        work_type: '',
    });

    useEffect(() => {
        if (show) {
            setFormData({
                company: preselectedCompany || '',
                work_type: '',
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
        if (!formData.company || !formData.work_type.trim()) {
            return;
        }

        onSubmit({
            company: formData.company,
            work_type: formData.work_type.trim(),
        });
    };

    return (
        <Modal show={show} onHide={onHide} centered size="md">
            <Modal.Header closeButton>
                <Modal.Title>Create Work Type</Modal.Title>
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
                                showIcon={false}
                            />
                        </Col>

                        <Col md={12}>
                            <Form.Group>
                                <Form.Label>
                                    Work Type <span className="text-danger">*</span>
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
                </Modal.Body>
                <Modal.Footer>
                    <AppButton variant="light" onClick={onHide} disabled={submitting}>
                        Cancel
                    </AppButton>
                    <AppButton
                        variant="primary"
                        type="submit"
                        className="d-inline-flex align-items-center gap-1"
                        disabled={submitting || !formData.company || !formData.work_type.trim()}
                    >
                        {submitting && <Spinner animation="border" size="sm" />}
                        <span>Create Work Type</span>
                    </AppButton>
                </Modal.Footer>
            </Form>
        </Modal>
    );
};

export default CreateWorkTypeModal;
