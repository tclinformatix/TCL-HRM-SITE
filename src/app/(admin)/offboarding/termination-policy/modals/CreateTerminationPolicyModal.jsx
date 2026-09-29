'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import CompanyFilter from '@/components/ui/CompanyFilter';

const INITIAL_FORM = {
    company: '',
    notice_period_name: '',
    notice_period_days: 30,
    description: '',
};

const CreateTerminationPolicyModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState(INITIAL_FORM);
    const [validated, setValidated] = useState(false);

    useEffect(() => {
        if (show) {
            setFormData({
                company: preselectedCompany ? String(preselectedCompany) : '',
                notice_period_name: '',
                notice_period_days: 30,
                description: '',
            });
            setValidated(false);
        }
    }, [show, preselectedCompany]);

    const handleChange = (field, value) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setValidated(true);

        const companyId = formData.company || preselectedCompany;
        const name = (formData.notice_period_name || '').trim();
        const days = Number(formData.notice_period_days);

        if (!companyId || !name || isNaN(days) || days < 0) {
            return;
        }

        const payload = {
            company: Number(companyId),
            notice_period_name: name,
            notice_period_days: days,
            description: (formData.description || '').trim(),
        };

        onSubmit(payload);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Create Termination Policy"
            size="md"
            centered
            onSubmit={handleSubmit}
            submitLabel="Create Policy"
            submitting={submitting}
            submitIcon="solar:add-circle-broken"
        >
            <Form noValidate validated={validated} onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* Company Dropdown (Universal Searchable Dropdown) */}
                    <Col xs={12}>
                        <Form.Group controlId="create_termination_policy_company">
                            <CompanyFilter
                                options={companies}
                                value={formData.company}
                                onChange={(e) => handleChange('company', e.target.value)}
                                valueKey="id"
                                labelKey="name"
                                label="Company"
                                placeholder="Select Company"
                                isInvalid={validated && !formData.company}
                            />
                            {validated && !formData.company && (
                                <div className="text-danger fs-11 mt-1">Company is required.</div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* Notice Period Name */}
                    <Col xs={12}>
                        <Form.Group controlId="create_notice_period_name">
                            <Form.Label className="fs-12 fw-semibold text-dark mb-1">
                                Notice Period Name <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="text"
                                placeholder="e.g. Standard"
                                value={formData.notice_period_name}
                                onChange={(e) => handleChange('notice_period_name', e.target.value)}
                                required
                                isInvalid={validated && !formData.notice_period_name.trim()}
                                className="fs-13"
                            />
                            <Form.Control.Feedback type="invalid">
                                Notice period name is required.
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    {/* Notice Period (Days) */}
                    <Col xs={12}>
                        <Form.Group controlId="create_notice_period_days">
                            <Form.Label className="fs-12 fw-semibold text-dark mb-1">
                                Notice Period (Days) <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="number"
                                min="0"
                                max="365"
                                placeholder="e.g. 30"
                                value={formData.notice_period_days}
                                onChange={(e) => handleChange('notice_period_days', e.target.value)}
                                required
                                isInvalid={
                                    validated &&
                                    (formData.notice_period_days === '' ||
                                        isNaN(Number(formData.notice_period_days)) ||
                                        Number(formData.notice_period_days) < 0)
                                }
                                className="fs-13 font-monospace"
                            />
                            <Form.Control.Feedback type="invalid">
                                Please enter a valid number of days (0 or greater).
                            </Form.Control.Feedback>
                        </Form.Group>
                    </Col>

                    {/* Description */}
                    <Col xs={12}>
                        <Form.Group controlId="create_policy_description">
                            <Form.Label className="fs-12 fw-semibold text-dark mb-1">
                                Description <span className="text-muted fw-normal">(Optional)</span>
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Add termination policy conditions, terms, or guidelines..."
                                value={formData.description}
                                onChange={(e) => handleChange('description', e.target.value)}
                                className="fs-13"
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default React.memo(CreateTerminationPolicyModal);
