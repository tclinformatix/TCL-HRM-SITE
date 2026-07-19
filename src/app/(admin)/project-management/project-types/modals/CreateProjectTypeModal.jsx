'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';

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
            [key]: value,
        }));
    };

    const handleSubmit = (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!formData.company || !formData.type_name.trim()) {
            return;
        }

        onSubmit({
            company: formData.company,
            type_name: formData.type_name.trim(),
        });
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Project Type"
            size="md"
            onSubmit={handleSubmit}
            submitLabel="Create Project Type"
            submitting={submitting}
            submitDisabled={!formData.company || !formData.type_name.trim()}
        >
            <Row className="g-3">
                {companies.length > 0 && (
                    <Col md={12}>
                        <CompanyFilter
                            options={companies}
                            value={formData.company}
                            onChange={(e) => handleChange('company', e.target.value)}
                            valueKey="id"
                            labelKey="company_name"
                            disabled
                        />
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

export default CreateProjectTypeModal;
