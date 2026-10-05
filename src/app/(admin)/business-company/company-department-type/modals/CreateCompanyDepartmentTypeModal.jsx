'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import { guideAnchor } from '@/guidance/anchor';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import { showToast } from '@/utils/toast';

const CreateCompanyDepartmentTypeModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
}) => {
    const [errors, setErrors] = useState({});
    const [formData, setFormData] = useState({
        company: '',
        department_type: '',
        description: '',
    });

    const companyDropdownOptions = useMemo(() => {
        return companies.map((c) => ({
            value: c.id,
            label: c.name || c.company_name,
        }));
    }, [companies]);

    useEffect(() => {
        if (show) {
            setErrors({});
            setFormData({
                company: preselectedCompany || (companies[0]?.id ? String(companies[0].id) : ''),
                department_type: '',
                description: '',
            });
        }
    }, [show, preselectedCompany, companies]);

    const handleChange = (key, value) => {
        setFormData((prev) => ({
            ...prev,
            [key]: value,
        }));
        if (errors[key]) {
            setErrors((prev) => {
                const next = { ...prev };
                delete next[key];
                return next;
            });
        }
    };

    const validate = () => {
        const newErrors = {};

        if (!formData.company) {
            newErrors.company = 'Affiliated Company selection is required.';
        }
        if (!formData.department_type?.trim()) {
            newErrors.department_type = 'Department Type name is required.';
        } else if (formData.department_type.trim().length < 2) {
            newErrors.department_type = 'Department Type name must be at least 2 characters.';
        }

        setErrors(newErrors);

        if (Object.keys(newErrors).length > 0) {
            showToast('Please fix the validation errors before submitting.', 'warning');
            return false;
        }

        return true;
    };

    const handleSubmit = (e) => {
        if (e && typeof e.preventDefault === 'function') e.preventDefault();
        if (!validate()) return;

        const payload = {
            company: Number(formData.company) || formData.company,
            department_type: formData.department_type.trim(),
            description: formData.description?.trim() || '',
        };

        onSubmit(payload);
    };

    return (
        <AppModal
            guideId="company-department-type.create"
            show={show}
            onHide={onHide}
            title="Create Department Type"
            size="md"
            onSubmit={handleSubmit}
            submitLabel="Create Department Type"
            submitting={submitting}
        >
            <Row className="g-3">
                <Col md={12} {...guideAnchor('company-department-type.create.field.company')}>
                    <UniversalSearchableDropdown
                        label="Affiliated Company"
                        options={companyDropdownOptions}
                        value={formData.company}
                        onChange={(e) => handleChange('company', e.target.value)}
                        placeholder="Select Company"
                        required={true}
                        isInvalid={Boolean(errors.company)}
                    />
                    {errors.company && (
                        <div className="text-danger fs-11 mt-1">{errors.company}</div>
                    )}
                </Col>

                <Col md={12} {...guideAnchor('company-department-type.create.field.department_type')}>
                    <Form.Group>
                        <Form.Label className="fs-12 fw-semibold text-dark">
                            Department Type <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            type="text"
                            value={formData.department_type}
                            maxLength={50}
                            onChange={(e) => handleChange('department_type', e.target.value)}
                            placeholder="e.g. Engineering, Finance & Accounts, HR & Admin"
                            isInvalid={Boolean(errors.department_type)}
                        />
                        {errors.department_type && (
                            <Form.Control.Feedback type="invalid">
                                {errors.department_type}
                            </Form.Control.Feedback>
                        )}
                    </Form.Group>
                </Col>

                <Col md={12} {...guideAnchor('company-department-type.create.field.description')}>
                    <Form.Group>
                        <Form.Label className="fs-12 fw-semibold text-dark">Description</Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={4}
                            value={formData.description}
                            onChange={(e) => handleChange('description', e.target.value)}
                            placeholder="Enter description of this department type (optional)"
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default CreateCompanyDepartmentTypeModal;
