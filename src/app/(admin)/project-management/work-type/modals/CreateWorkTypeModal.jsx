'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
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
            [key]: value,
        }));
    };

    const handleSubmit = (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!formData.company || !formData.work_type.trim()) {
            return;
        }

        onSubmit({
            company: formData.company,
            work_type: formData.work_type.trim(),
        });
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Work Type"
            size="md"
            onSubmit={handleSubmit}
            submitLabel="Create Work Type"
            submitting={submitting}
            submitDisabled={!formData.company || !formData.work_type.trim()}
        >
            <Row className="g-3">
                <Col md={12}>
                    <UniversalSearchableDropdown
                        label="Company"
                        required
                        options={companies.map((c) => ({
                            value: c.id,
                            label: c.company_name,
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
        </AppModal>
    );
};

export default CreateWorkTypeModal;
