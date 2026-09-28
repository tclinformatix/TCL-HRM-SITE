'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import formatDateText from '@/utils/formatDateText';
import { myResignationRequestApi } from '../utils/myResignationRequestApi';

const DEFAULT_NOTICE_PERIOD_OPTIONS = [
    { value: 'standard', label: 'Standard Notice Period' },
    { value: 'payment_in_lieu', label: 'Payment in Lieu of Notice' },
    { value: 'immediate', label: 'Immediate Termination' },
    { value: 'extended', label: 'Extended Notice Period' },
    { value: 'negotiated', label: 'Negotiated Notice Period' },
];

const EditMyResignationRequestModal = ({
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
        notice_period_days: 30,
        notice_period_start_date: '',
        payment_in_lieu_amount: '',
        employee_comments: '',
        resignation_letter: null,
    });

    const [showValidationErrors, setShowValidationErrors] = useState(false);
    const [policies, setPolicies] = useState([]);

    // Fetch resignation policy from utils with company_id
    useEffect(() => {
        const fetchPolicy = async () => {
            try {
                const recordCompany = record?.company || record?.company_id || record?.employee_details?.company || '';
                let targetCompanyId = recordCompany;
                if (!targetCompanyId) {
                    const utilsRes = await myResignationRequestApi.getUtils({ static: 'true' });
                    targetCompanyId = utilsRes?.company_id || utilsRes?.companies?.[0]?.id || '';
                }

                const res = await myResignationRequestApi.getUtils({
                    ...(targetCompanyId ? { company_id: targetCompanyId } : {}),
                    resignation_policy: 'true',
                });
                const policyList = res?.resignation_policy?.results || (Array.isArray(res?.resignation_policy) ? res.resignation_policy : []);
                setPolicies(policyList);
            } catch (err) {
                console.error('[EditMyResignationRequestModal] Failed to fetch resignation policy:', err);
            }
        };

        if (show) {
            fetchPolicy();
        }
    }, [show, record]);

    // Helper to find notice period days matching notice_period_type
    const getDaysForType = (typeVal, policyList) => {
        if (!policyList || policyList.length === 0) return null;
        const normalized = String(typeVal || '').toLowerCase().replace(/_/g, ' ').trim();
        const matched = policyList.find((p) => {
            const name = String(p.notice_period_name || '').toLowerCase().replace(/_/g, ' ').trim();
            return name.includes(normalized) || normalized.includes(name);
        });
        return matched?.notice_period_days ?? null;
    };

    useEffect(() => {
        if (show && record) {
            const recordDays = record.notice_period_days ?? record.standard_notice_period_days ?? record.actual_notice_period_days ?? 30;
            setFormData({
                resignation_reason: record.resignation_reason || '',
                reason_details: record.reason_details || '',
                notice_period_type: record.notice_period_type || 'standard',
                notice_period_days: recordDays,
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
            if (field === 'notice_period_type') {
                if (value !== 'payment_in_lieu') {
                    next.payment_in_lieu_amount = '';
                }
                const policyDays = getDaysForType(value, policies);
                if (policyDays !== null) {
                    next.notice_period_days = policyDays;
                }
            }
            return next;
        });
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0] || null;
        setFormData((prev) => ({ ...prev, resignation_letter: file }));
    };

    const isPaymentInLieu = formData.notice_period_type === 'payment_in_lieu';
    const isOtherReason = String(formData.resignation_reason || '').toLowerCase() === 'other';

    // Calculate Last Working Day
    const calculatedLastWorkingDay = useMemo(() => {
        if (!formData.notice_period_start_date) return null;
        const days = Number(formData.notice_period_days) || 0;
        const start = new Date(formData.notice_period_start_date);
        if (isNaN(start.getTime())) return null;
        start.setDate(start.getDate() + days);
        return start.toISOString().split('T')[0];
    }, [formData.notice_period_start_date, formData.notice_period_days]);

    const validationErrors = useMemo(() => {
        const errors = {};
        if (!formData.resignation_reason) errors.resignation_reason = 'Resignation reason is required.';
        if (isOtherReason && !formData.reason_details?.trim()) {
            errors.reason_details = 'Reason details are required when reason is "Other".';
        }
        if (!formData.notice_period_start_date) {
            errors.notice_period_start_date = 'Notice start date is required.';
        }
        if (isPaymentInLieu && (!formData.payment_in_lieu_amount || Number(formData.payment_in_lieu_amount) <= 0)) {
            errors.payment_in_lieu_amount = 'Valid payment amount is required for payment in lieu.';
        }
        if (formData.notice_period_days < 0 || formData.notice_period_days > 365) {
            errors.notice_period_days = 'Notice period must be between 0 and 365 days.';
        }
        return errors;
    }, [formData, isPaymentInLieu, isOtherReason]);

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
        if (formData.notice_period_days !== '') {
            data.append('notice_period_days', formData.notice_period_days);
            data.append('standard_notice_period_days', formData.notice_period_days);
            data.append('actual_notice_period_days', formData.notice_period_days);
        }
        if (formData.notice_period_start_date) {
            data.append('notice_period_start_date', formData.notice_period_start_date);
        }
        if (calculatedLastWorkingDay) {
            data.append('last_working_day', calculatedLastWorkingDay);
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

    const resolvedNoticeOptions = noticePeriodOptions.length > 0 ? noticePeriodOptions : DEFAULT_NOTICE_PERIOD_OPTIONS;

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Edit Resignation Request"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel={submitting ? 'Saving...' : 'Save Changes'}
            submitting={submitting}
            submitDisabled={submitting}
        >
            <Form onSubmit={handleSubmit}>
                <Row className="g-3">
                    {/* 1. Reason for Resignation */}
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

                    {/* 2. Notice Period Type */}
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
                            <Form.Label className="fs-13 fw-semibold">
                                Notice Start Date <span className="text-danger">*</span>
                            </Form.Label>
                            <UniversalDatePicker
                                value={formData.notice_period_start_date}
                                onChange={(e) => handleChange('notice_period_start_date', e.target.value)}
                                min="today"
                                isInvalid={showValidationErrors && Boolean(validationErrors.notice_period_start_date)}
                            />
                            {showValidationErrors && validationErrors.notice_period_start_date && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.notice_period_start_date}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 4. Notice Period Days */}
                    <Col md={4}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">Notice Period (Days)</Form.Label>
                            <Form.Control
                                type="number"
                                min="0"
                                max="365"
                                value={formData.notice_period_days}
                                onChange={(e) => handleChange('notice_period_days', e.target.value)}
                                isInvalid={showValidationErrors && Boolean(validationErrors.notice_period_days)}
                                disabled
                                readOnly
                                className="bg-light text-muted font-monospace"
                            />
                            {showValidationErrors && validationErrors.notice_period_days && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.notice_period_days}
                                </div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 5. Calculated Last Working Day */}
                    <Col md={4}>
                        <Form.Group>
                            <Form.Label className="fs-13 fw-semibold">Last Working Day</Form.Label>
                            <Form.Control
                                type="text"
                                readOnly
                                disabled
                                className="bg-light text-muted font-monospace fw-medium"
                                value={calculatedLastWorkingDay ? formatDateText(calculatedLastWorkingDay) : '—'}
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
                            <Form.Label className="fs-13 fw-semibold">
                                Reason Details {isOtherReason && <span className="text-danger">*</span>}
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Detailed statement or explanation for resignation..."
                                value={formData.reason_details}
                                onChange={(e) => handleChange('reason_details', e.target.value)}
                                isInvalid={showValidationErrors && Boolean(validationErrors.reason_details)}
                            />
                            {showValidationErrors && validationErrors.reason_details && (
                                <div className="text-danger mt-1 small fw-semibold">
                                    {validationErrors.reason_details}
                                </div>
                            )}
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

export default EditMyResignationRequestModal;
