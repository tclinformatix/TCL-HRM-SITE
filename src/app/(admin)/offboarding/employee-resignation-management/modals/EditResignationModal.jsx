'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';

const DEFAULT_NOTICE_PERIOD_OPTIONS = [
    { value: 'standard', label: 'Standard Notice Period' },
    { value: 'payment_in_lieu', label: 'Payment in Lieu of Notice' },
    { value: 'immediate', label: 'Immediate Termination' },
    { value: 'extended', label: 'Extended Notice Period' },
    { value: 'negotiated', label: 'Negotiated Notice Period' },
];

const EditResignationModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    reasonOptions = [],
    noticePeriodOptions = [],
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        resignation_reason: '',
        reason_details: '',
        notice_period_type: 'standard',
        standard_notice_period_days: 30,
        actual_notice_period_days: 30,
        notice_period_start_date: '',
        payment_in_lieu_amount: '',
        employee_comments: '',
        resignation_letter: null,
    });

    const [showValidationErrors, setShowValidationErrors] = useState(false);

    useEffect(() => {
        if (show && record) {
            setFormData({
                resignation_reason: record.resignation_reason || '',
                reason_details: record.reason_details || '',
                notice_period_type: record.notice_period_type || 'standard',
                standard_notice_period_days: record.standard_notice_period_days ?? 30,
                actual_notice_period_days: record.actual_notice_period_days ?? 30,
                notice_period_start_date: record.notice_period_start_date || '',
                payment_in_lieu_amount: record.payment_in_lieu_amount || '',
                employee_comments: record.employee_comments || '',
                resignation_letter: null,
            });
            setShowValidationErrors(false);
        }
    }, [show, record]);

    const handleChange = (field, value) => {
        setFormData((prev) => {
            const next = { ...prev, [field]: value };
            if (field === 'notice_period_type' && value !== 'payment_in_lieu') {
                next.payment_in_lieu_amount = '';
            }
            return next;
        });
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0] || null;
        setFormData((prev) => ({ ...prev, resignation_letter: file }));
    };

    const isPaymentInLieu = formData.notice_period_type === 'payment_in_lieu';

    const validationErrors = useMemo(() => {
        const errors = {};
        if (!formData.resignation_reason) errors.resignation_reason = 'Resignation reason is required.';
        if (isPaymentInLieu && (!formData.payment_in_lieu_amount || Number(formData.payment_in_lieu_amount) <= 0)) {
            errors.payment_in_lieu_amount = 'Valid payment amount is required for payment in lieu.';
        }
        if (formData.standard_notice_period_days < 0 || formData.standard_notice_period_days > 365) {
            errors.standard_notice_period_days = 'Standard notice period must be between 0 and 365 days.';
        }
        if (formData.actual_notice_period_days < 0 || formData.actual_notice_period_days > 365) {
            errors.actual_notice_period_days = 'Actual notice period must be between 0 and 365 days.';
        }
        return errors;
    }, [formData, isPaymentInLieu]);

    const isFormValid = Object.keys(validationErrors).length === 0;

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setShowValidationErrors(true);
        if (!isFormValid) return;

        const data = new FormData();
        data.append('resignation_reason', formData.resignation_reason);
        if (formData.reason_details?.trim()) {
            data.append('reason_details', formData.reason_details.trim());
        }
        data.append('notice_period_type', formData.notice_period_type);
        if (formData.standard_notice_period_days !== '') {
            data.append('standard_notice_period_days', formData.standard_notice_period_days);
        }
        if (formData.actual_notice_period_days !== '') {
            data.append('actual_notice_period_days', formData.actual_notice_period_days);
        }
        if (formData.notice_period_start_date) {
            data.append('notice_period_start_date', formData.notice_period_start_date);
        }
        if (isPaymentInLieu && formData.payment_in_lieu_amount) {
            data.append('payment_in_lieu_amount', formData.payment_in_lieu_amount);
        }
        if (formData.employee_comments?.trim()) {
            data.append('employee_comments', formData.employee_comments.trim());
        }
        if (formData.resignation_letter) {
            data.append('resignation_letter', formData.resignation_letter);
        }

        onSubmit?.(data);
    };

    const employeeName = record?.employee_details?.employee_full_name || record?.employee_details?.name || 'Employee';
    const employeeId = record?.employee_details?.employee_id || '';
    const resolvedNoticeOptions = noticePeriodOptions.length > 0 ? noticePeriodOptions : DEFAULT_NOTICE_PERIOD_OPTIONS;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={`Edit Resignation - ${employeeName} (${employeeId})`}
            size="lg"
            onSubmit={handleSubmit}
            submitLabel={submitting ? 'Saving...' : 'Save Changes'}
            submitting={submitting}
            submitDisabled={submitting}
        >
            <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* 1. Reason for Resignation (UniversalSearchableDropdown) */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">
                                Resignation Reason <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalSearchableDropdown
                                options={reasonOptions}
                                value={formData.resignation_reason}
                                onChange={(e) => handleChange('resignation_reason', e.target.value)}
                                placeholder="Select Reason..."
                                name="resignation_reason"
                                showIcon={false}
                                isInvalid={showValidationErrors && Boolean(validationErrors.resignation_reason)}
                            />
                            {showValidationErrors && validationErrors.resignation_reason && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.resignation_reason}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 2. Notice Period Type (UniversalSearchableDropdown) */}
                    <Col md={6}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">Notice Period Type</Form.Label>
                            <UniversalSearchableDropdown
                                options={resolvedNoticeOptions}
                                value={formData.notice_period_type}
                                onChange={(e) => handleChange('notice_period_type', e.target.value)}
                                placeholder="Select Notice Period Type..."
                                name="notice_period_type"
                                showIcon={false}
                                isClearable={false}
                            />
                        </Form.Group>
                    </Col>

                    {/* 3. Notice Period Start Date */}
                    <Col md={4}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">Notice Start Date</Form.Label>
                            <UniversalDatePicker
                                value={formData.notice_period_start_date}
                                onChange={(e) => handleChange('notice_period_start_date', e.target.value)}
                                min="today"
                            />
                        </Form.Group>
                    </Col>

                    {/* 4. Standard Notice Period Days */}
                    <Col md={4}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">Standard Notice (Days)</Form.Label>
                            <Form.Control
                                type="number"
                                min="0"
                                max="365"
                                value={formData.standard_notice_period_days}
                                onChange={(e) => handleChange('standard_notice_period_days', e.target.value)}
                                isInvalid={showValidationErrors && Boolean(validationErrors.standard_notice_period_days)}
                            />
                        </Form.Group>
                    </Col>

                    {/* 5. Actual Notice Period Days */}
                    <Col md={4}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">Actual Notice (Days)</Form.Label>
                            <Form.Control
                                type="number"
                                min="0"
                                max="365"
                                value={formData.actual_notice_period_days}
                                onChange={(e) => handleChange('actual_notice_period_days', e.target.value)}
                                isInvalid={showValidationErrors && Boolean(validationErrors.actual_notice_period_days)}
                            />
                        </Form.Group>
                    </Col>

                    {/* 6. Payment In Lieu Amount (conditional) */}
                    {isPaymentInLieu && (
                        <Col md={12}>
                            <Form.Group>
                                <Form.Label className="fs-13 fw-semibold">
                                    Payment In Lieu Amount (৳) <span className="text-danger">*</span>
                                </Form.Label>
                                <Form.Control
                                    type="number"
                                    step="0.01"
                                    placeholder="Enter payment in lieu amount..."
                                    value={formData.payment_in_lieu_amount}
                                    onChange={(e) => handleChange('payment_in_lieu_amount', e.target.value)}
                                    isInvalid={showValidationErrors && Boolean(validationErrors.payment_in_lieu_amount)}
                                    required
                                />
                                {showValidationErrors && validationErrors.payment_in_lieu_amount && (
                                    <div className="text-danger mt-1 small fw-semibold">
                                        {validationErrors.payment_in_lieu_amount}
                                    </div>
                                )}
                            </Form.Group>
                        </Col>
                    )}

                    {/* 7. Reason Details */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">Reason Details</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Detailed statement or explanation for resignation..."
                                value={formData.reason_details}
                                onChange={(e) => handleChange('reason_details', e.target.value)}
                            />
                        </Form.Group>
                    </Col>

                    {/* 8. Employee Comments */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">Employee Comments</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={2}
                                placeholder="Handover, transition, or general remarks..."
                                value={formData.employee_comments}
                                onChange={(e) => handleChange('employee_comments', e.target.value)}
                            />
                        </Form.Group>
                    </Col>

                    {/* 9. Replace Resignation Letter */}
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">Replace Resignation Letter (Optional)</Form.Label>
                            <Form.Control
                                type="file"
                                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                onChange={handleFileChange}
                            />
                            <Form.Text className="text-muted fs-12">
                                Uploading a new file will replace any existing document.
                            </Form.Text>
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default EditResignationModal;
