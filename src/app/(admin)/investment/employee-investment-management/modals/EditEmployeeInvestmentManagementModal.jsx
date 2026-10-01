'use client';

import React, { useState, useEffect } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import DocumentDownloadButton from '@/components/ui/DocumentDownloadButton';
import IconifyIcon from '@/components/wrappers/IconifyIcon';

const EditEmployeeInvestmentManagementModal = ({
    show,
    onHide,
    onSubmit,
    record,
    investmentTypeOptions = [],
    fiscalYearOptions = [],
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        fiscal_year: '',
        investment_type: '',
        investment_amount: '',
        investment_date: '',
        maturity_date: '',
        investment_description: '',
        investment_document: null,
    });
    const [validationErrors, setValidationErrors] = useState({});
    const [showValidationErrors, setShowValidationErrors] = useState(false);

    useEffect(() => {
        if (show && record) {
            setFormData({
                fiscal_year: record.fiscal_year ? String(record.fiscal_year) : '',
                investment_type: record.investment_type || '',
                investment_amount: record.investment_amount || '',
                investment_date: record.investment_date || '',
                maturity_date: record.maturity_date || '',
                investment_description: record.investment_description || '',
                investment_document: null,
            });
            setValidationErrors({});
            setShowValidationErrors(false);
        }
    }, [show, record]);

    const handleChange = (field, value) => {
        setFormData((prev) => ({
            ...prev,
            [field]: value,
        }));
        if (validationErrors[field]) {
            setValidationErrors((prev) => {
                const next = { ...prev };
                delete next[field];
                return next;
            });
        }
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (file) {
            if (file.size > 10 * 1024 * 1024) {
                setValidationErrors((prev) => ({
                    ...prev,
                    investment_document: 'Document file size must be less than 10MB.',
                }));
                return;
            }
            setValidationErrors((prev) => {
                const next = { ...prev };
                delete next.investment_document;
                return next;
            });
            setFormData((prev) => ({ ...prev, investment_document: file }));
        } else {
            setFormData((prev) => ({ ...prev, investment_document: null }));
        }
    };

    const validate = () => {
        const errors = {};
        if (!formData.fiscal_year) {
            errors.fiscal_year = 'Fiscal year is required.';
        }
        if (!formData.investment_type) {
            errors.investment_type = 'Investment type is required.';
        }
        const amount = parseFloat(formData.investment_amount);
        if (!formData.investment_amount || isNaN(amount) || amount <= 0) {
            errors.investment_amount = 'Investment amount must be greater than 0.';
        } else if (amount > 99999999.99) {
            errors.investment_amount = 'Investment amount cannot exceed 99,999,999.99.';
        }

        if (!formData.investment_date) {
            errors.investment_date = 'Investment date is required.';
        } else {
            const invDate = new Date(formData.investment_date);
            const today = new Date();
            today.setHours(23, 59, 59, 999);
            if (invDate > today) {
                errors.investment_date = 'Investment date cannot be in the future.';
            }
            if (formData.fiscal_year) {
                const invYear = invDate.getFullYear();
                const fYear = parseInt(formData.fiscal_year, 10);
                if (!isNaN(fYear) && invYear !== fYear && invYear !== fYear + 1) {
                    errors.investment_date = `Investment date must fall in fiscal year ${fYear} or ${fYear + 1}.`;
                }
            }
        }

        if (formData.maturity_date) {
            if (formData.investment_date && formData.maturity_date <= formData.investment_date) {
                errors.maturity_date = 'Maturity date must be after investment date.';
            }
        }

        return errors;
    };

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        const errors = validate();
        if (Object.keys(errors).length > 0) {
            setValidationErrors(errors);
            setShowValidationErrors(true);
            return;
        }

        const payload = new FormData();
        payload.append('fiscal_year', formData.fiscal_year);
        payload.append('investment_type', formData.investment_type);
        payload.append('investment_amount', String(formData.investment_amount));
        payload.append('investment_date', formData.investment_date);

        if (formData.maturity_date) {
            payload.append('maturity_date', formData.maturity_date);
        }
        if (formData.investment_description !== undefined) {
            payload.append('investment_description', formData.investment_description?.trim() || '');
        }
        if (formData.investment_document instanceof File) {
            payload.append('investment_document', formData.investment_document);
        }

        onSubmit(payload);
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Employee Investment"
            titleIcon="solar:pen-2-broken"
            size="lg"
            submitting={submitting}
            onSubmit={handleSubmit}
            submitLabel="Update Investment"
            closeLabel="Cancel"
        >
            <Form onSubmit={handleSubmit} noValidate>
                <Row className="g-3">
                    {/* Readonly Employee Info Banner */}
                    {record?.employee_details && (
                        <Col md={12}>
                            <div className="p-2 px-3 rounded bg-light border d-flex align-items-center justify-content-between">
                                <div>
                                    <span className="fw-semibold text-dark fs-13 d-block">
                                        {record.employee_details.employee_full_name || record.employee_details.name}
                                    </span>
                                    <span className="text-muted fs-11 font-monospace">
                                        ID: {record.employee_details.employee_id} {record.employee_details.employee_designation_name ? `• ${record.employee_details.employee_designation_name}` : ''}
                                    </span>
                                </div>
                                <span className="badge bg-secondary-subtle text-secondary fs-11">Employee Fixed</span>
                            </div>
                        </Col>
                    )}

                    {/* 1. Fiscal Year */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Fiscal Year <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={fiscalYearOptions}
                                value={formData.fiscal_year}
                                onChange={(e) => handleChange('fiscal_year', e.target.value)}
                                placeholder="Select Fiscal Year..."
                                showIcon={false}
                                valueKey="value"
                                labelKey="label"
                                isInvalid={showValidationErrors && Boolean(validationErrors.fiscal_year)}
                            />
                            {showValidationErrors && validationErrors.fiscal_year && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.fiscal_year}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 2. Investment Type */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Investment Type <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={investmentTypeOptions}
                                value={formData.investment_type}
                                onChange={(e) => handleChange('investment_type', e.target.value)}
                                placeholder="Select Investment Type..."
                                showIcon={false}
                                valueKey="value"
                                labelKey="label"
                                isInvalid={showValidationErrors && Boolean(validationErrors.investment_type)}
                            />
                            {showValidationErrors && validationErrors.investment_type && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.investment_type}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 3. Investment Date */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Investment Date <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalDatePicker
                                value={formData.investment_date}
                                onChange={(e) => handleChange('investment_date', e.target.value)}
                                max="today"
                                isInvalid={showValidationErrors && Boolean(validationErrors.investment_date)}
                            />
                            {showValidationErrors && validationErrors.investment_date && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.investment_date}
                                </div>
                            )}
                            <Form.Text className="text-muted fs-11">
                                Must be in fiscal year {formData.fiscal_year || 'selected'} or {parseInt(formData.fiscal_year, 10) ? parseInt(formData.fiscal_year, 10) + 1 : 'next'}.
                            </Form.Text>
                        </Form.Group>
                    </Col>

                    {/* 4. Maturity Date (Optional) */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Maturity Date <span className="text-muted fw-normal">(Optional)</span>
                            </Form.Label>
                            <UniversalDatePicker
                                value={formData.maturity_date}
                                onChange={(e) => handleChange('maturity_date', e.target.value)}
                                min={formData.investment_date || ''}
                                isInvalid={showValidationErrors && Boolean(validationErrors.maturity_date)}
                            />
                            {showValidationErrors && validationErrors.maturity_date && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.maturity_date}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 5. Investment Amount */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Investment Amount <span className="text-danger">*</span>
                            </Form.Label>
                            <Form.Control
                                type="number"
                                step="0.01"
                                min="0.01"
                                max="99999999.99"
                                placeholder="0.00"
                                value={formData.investment_amount}
                                onChange={(e) => handleChange('investment_amount', e.target.value)}
                                isInvalid={showValidationErrors && Boolean(validationErrors.investment_amount)}
                            />
                            {showValidationErrors && validationErrors.investment_amount && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.investment_amount}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 6. Supporting Document (Dedicated Row) */}
                    <Col md={12}>
                        <Form.Group>
                            <div className="d-flex align-items-center justify-content-between mb-1">
                                <Form.Label className="fs-13 fw-semibold mb-0">
                                    Supporting Document <span className="text-muted fw-normal">(Optional, max 10MB)</span>
                                </Form.Label>
                                {record?.investment_document && (
                                    <DocumentDownloadButton
                                        fileUrl={record.investment_document}
                                        fileName={`investment_doc_${record.employee_details?.employee_id || 'emp'}_${record?.fiscal_year || 'year'}_${record?.id || 'file'}`}
                                        label="Download Attached Document"
                                        size="sm"
                                        variant="soft-primary"
                                        className="py-1 px-2.5 fs-12"
                                    />
                                )}
                            </div>
                            <Form.Control
                                type="file"
                                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                onChange={handleFileChange}
                                isInvalid={showValidationErrors && Boolean(validationErrors.investment_document)}
                            />
                            {showValidationErrors && validationErrors.investment_document && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.investment_document}
                                </div>
                            )}
                            <Form.Text className="text-muted fs-11">
                                {record?.investment_document
                                    ? 'Upload a new file only if you want to replace the current document (PDF, DOC, DOCX, JPG, PNG up to 10MB).'
                                    : 'Accepted formats: PDF, DOC, DOCX, JPG, PNG (Max 10MB)'}
                            </Form.Text>
                        </Form.Group>
                    </Col>

                    {/* 7. Description (Optional) */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Investment Description <span className="text-muted fw-normal">(Optional)</span>
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Enter any additional details about this investment..."
                                value={formData.investment_description}
                                onChange={(e) => handleChange('investment_description', e.target.value)}
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default React.memo(EditEmployeeInvestmentManagementModal);
