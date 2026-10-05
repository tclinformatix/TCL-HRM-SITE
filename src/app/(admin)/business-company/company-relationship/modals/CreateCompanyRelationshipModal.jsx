'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Badge, Alert } from 'react-bootstrap';
import { guideAnchor } from '@/guidance/anchor';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { RELATIONSHIP_TYPES, getRelationshipTypeConfig } from '../utils/companyRelationshipApi';

const CreateCompanyRelationshipModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        from_company: '',
        to_company: '',
        relationship_type: 'SUBSIDIARY',
        ownership_percentage: '',
        start_date: '',
        end_date: '',
        description: '',
    });

    const companyDropdownOptions = useMemo(() => {
        return companies.map((c) => ({
            value: String(c.id),
            label: c.name || c.company_name,
            shortName: c.short_name,
        }));
    }, [companies]);

    useEffect(() => {
        if (show) {
            const initialFrom = preselectedCompany || (companies[0]?.id ? String(companies[0].id) : '');
            const initialTo = companies.find((c) => String(c.id) !== initialFrom)?.id ? String(companies.find((c) => String(c.id) !== initialFrom).id) : '';

            setFormData({
                from_company: initialFrom,
                to_company: initialTo,
                relationship_type: 'SUBSIDIARY',
                ownership_percentage: '',
                start_date: '',
                end_date: '',
                description: '',
            });
        }
    }, [show, preselectedCompany, companies]);

    const handleChange = (key, value) => {
        setFormData((prev) => ({ ...prev, [key]: value }));
    };

    const fromCompanyObj = useMemo(() => {
        return companies.find((c) => String(c.id) === String(formData.from_company));
    }, [companies, formData.from_company]);

    const toCompanyObj = useMemo(() => {
        return companies.find((c) => String(c.id) === String(formData.to_company));
    }, [companies, formData.to_company]);

    const relConfig = useMemo(() => {
        return getRelationshipTypeConfig(formData.relationship_type);
    }, [formData.relationship_type]);

    // Validation checks
    const validationWarnings = useMemo(() => {
        const warnings = [];
        if (formData.from_company && formData.to_company && String(formData.from_company) === String(formData.to_company)) {
            warnings.push("A company cannot establish a relationship with itself. Please choose a different target company.");
        }
        if (formData.start_date && formData.end_date && formData.start_date > formData.end_date) {
            warnings.push("End Date cannot be earlier than Start Date.");
        }
        if (formData.ownership_percentage !== '' && formData.ownership_percentage !== null) {
            const pct = Number(formData.ownership_percentage);
            if (isNaN(pct) || pct < 0 || pct > 100) {
                warnings.push("Ownership percentage must be between 0.00% and 100.00%.");
            }
        }
        return warnings;
    }, [formData]);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!formData.from_company || !formData.to_company || !formData.relationship_type) return;
        if (validationWarnings.length > 0) return;

        const payload = {
            from_company: formData.from_company,
            to_company: formData.to_company,
            relationship_type: formData.relationship_type,
            ownership_percentage: formData.ownership_percentage !== '' && formData.ownership_percentage !== null
                ? Number(formData.ownership_percentage)
                : null,
            start_date: formData.start_date || null,
            end_date: formData.end_date || null,
            description: formData.description?.trim() || '',
        };

        onSubmit(payload);
    };

    const isSubmitDisabled =
        !formData.from_company ||
        !formData.to_company ||
        !formData.relationship_type ||
        validationWarnings.length > 0 ||
        submitting;

    return (
        <AppModal
            guideId="company-relationship.create"
            show={show}
            onHide={onHide}
            title="Create Company Relationship"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Create Relationship"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Row className="g-3">
                {/* 1. Visual Connection Flow Banner */}
                <Col md={12} {...guideAnchor('company-relationship.create.field.preview')}>
                    <div
                        className="p-3.5 rounded-3 border"
                        style={{
                            background: 'linear-gradient(135deg, rgba(var(--bs-primary-rgb), 0.04), rgba(var(--bs-info-rgb), 0.08))',
                            borderColor: 'var(--bs-border-color)',
                        }}
                    >
                        <div className="d-flex align-items-center justify-content-between mb-2.5">
                            <div className="d-flex align-items-center gap-1.5 text-primary fw-semibold fs-12 text-uppercase tracking-wider">
                                <IconifyIcon icon="solar:link-broken" className="fs-16" />
                                Corporate Connection Visualizer
                            </div>
                            <Badge bg="primary-subtle" className="text-primary font-monospace fs-11 px-2 py-0.5">
                                Live Map
                            </Badge>
                        </div>

                        <div className="d-flex flex-wrap align-items-center justify-content-center gap-3 p-3 rounded-3 bg-body border shadow-sm">
                            <div className="text-center px-2">
                                <span className="text-muted fs-11 d-block">Source Company</span>
                                <span className="fw-bold fs-14 text-dark">
                                    {fromCompanyObj?.name || 'Select Source Company'}
                                </span>
                            </div>

                            <div className="d-flex align-items-center gap-1.5 text-primary">
                                <IconifyIcon icon="solar:arrow-right-linear" className="fs-18" />
                                <Badge
                                    bg={`${relConfig.variant}-subtle`}
                                    className={`text-${relConfig.variant} border border-${relConfig.variant}-subtle fs-12 px-2.5 py-1`}
                                >
                                    {relConfig.label}
                                </Badge>
                                <IconifyIcon icon="solar:arrow-right-linear" className="fs-18" />
                            </div>

                            <div className="text-center px-2">
                                <span className="text-muted fs-11 d-block">Target Company</span>
                                <span className="fw-bold fs-14 text-dark">
                                    {toCompanyObj?.name || 'Select Target Company'}
                                </span>
                            </div>
                        </div>

                        {formData.ownership_percentage !== '' && formData.ownership_percentage !== null && (
                            <div className="d-flex justify-content-center mt-2.5 pt-2 border-top">
                                <span className="badge bg-primary-subtle text-primary border border-primary-subtle font-monospace px-2.5 py-1 fs-11">
                                    Ownership Stake: {Number(formData.ownership_percentage).toFixed(2)}%
                                </span>
                            </div>
                        )}
                    </div>
                </Col>

                {/* Validation Warnings */}
                {validationWarnings.length > 0 && (
                    <Col md={12}>
                        <Alert variant="warning" className="p-3 mb-0 fs-12 rounded-3">
                            <div className="fw-semibold mb-1 d-flex align-items-center gap-1">
                                <IconifyIcon icon="solar:danger-triangle-bold" className="fs-14" />
                                Configuration Notice
                            </div>
                            <ul className="mb-0 ps-3">
                                {validationWarnings.map((w, idx) => (
                                    <li key={idx}>{w}</li>
                                ))}
                            </ul>
                        </Alert>
                    </Col>
                )}

                {/* 2. From & To Company Dropdowns */}
                <Col md={6} sm={12} {...guideAnchor('company-relationship.create.field.from_company')}>
                    <UniversalSearchableDropdown
                        label="From Company (Source)"
                        options={companyDropdownOptions}
                        value={formData.from_company}
                        onChange={(e) => handleChange('from_company', e.target.value)}
                        placeholder="Select Source Company"
                        required={true}
                        showIcon={false}
                    />
                </Col>

                <Col md={6} sm={12} {...guideAnchor('company-relationship.create.field.to_company')}>
                    <UniversalSearchableDropdown
                        label="To Company (Target)"
                        options={companyDropdownOptions}
                        value={formData.to_company}
                        onChange={(e) => handleChange('to_company', e.target.value)}
                        placeholder="Select Target Company"
                        required={true}
                        showIcon={false}
                    />
                </Col>

                {/* 3. Relationship Type & Ownership % */}
                <Col md={6} sm={12} {...guideAnchor('company-relationship.create.field.relationship_type')}>
                    <UniversalSearchableDropdown
                        label="Relationship Type"
                        options={RELATIONSHIP_TYPES}
                        value={formData.relationship_type}
                        onChange={(e) => handleChange('relationship_type', e.target.value)}
                        placeholder="Select Relationship Type"
                        required={true}
                        showIcon={false}
                    />
                </Col>

                <Col md={6} sm={12} {...guideAnchor('company-relationship.create.field.ownership_percentage')}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-semibold text-dark">
                            Ownership Percentage (%) {formData.relationship_type === 'SUBSIDIARY' && <span className="text-primary fs-11">(Recommended for Subsidiary)</span>}
                        </Form.Label>
                        <Form.Control
                            type="number"
                            min="0"
                            max="100"
                            step="0.01"
                            value={formData.ownership_percentage}
                            onChange={(e) => handleChange('ownership_percentage', e.target.value)}
                            placeholder="e.g. 51.00"
                            className="fs-13 font-monospace"
                        />
                    </Form.Group>
                </Col>

                {/* 4. Effective Period */}
                <Col md={6} sm={6} {...guideAnchor('company-relationship.create.field.start_date')}>
                    <UniversalDatePicker
                        label="Start Date"
                        value={formData.start_date}
                        onChange={(date) => handleChange('start_date', date)}
                        placeholder="Select Start Date (Optional)"
                    />
                </Col>

                <Col md={6} sm={6} {...guideAnchor('company-relationship.create.field.end_date')}>
                    <UniversalDatePicker
                        label="End Date"
                        value={formData.end_date}
                        onChange={(date) => handleChange('end_date', date)}
                        placeholder="Select End Date (Optional)"
                    />
                </Col>

                {/* 5. Description / Contractual Notes */}
                <Col md={12} {...guideAnchor('company-relationship.create.field.description')}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-semibold text-dark">
                            Relationship Notes / Agreement Details
                        </Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            value={formData.description}
                            onChange={(e) => handleChange('description', e.target.value)}
                            placeholder="Enter notes, contractual terms, or partnership details..."
                            className="fs-13"
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default CreateCompanyRelationshipModal;
