'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Alert } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import { formatCurrency } from '@/utils/numberFormatter';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { guideAnchor } from '@/guidance/anchor';

const CreateEncashmentRequestModal = ({
    show,
    onHide,
    onSubmit,
    encashable = null,
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        number_of_days_requested: 1,
        employee_comments: '',
    });

    const [errorMsg, setErrorMsg] = useState('');

    useEffect(() => {
        if (show) {
            const max = encashable?.max_encashable_days ?? 0;
            const canEncash =
                encashable?.can_encash !== false &&
                !encashable?.open_request_id &&
                (encashable?.requests_remaining === undefined || encashable?.requests_remaining > 0) &&
                max > 0;
            setFormData({
                number_of_days_requested: canEncash ? 1 : 0,
                employee_comments: '',
            });
            setErrorMsg('');
        }
    }, [show, encashable]);

    const maxDays = encashable?.max_encashable_days ?? 0;
    const salaryPerDay = encashable?.salary_per_day ?? 0;

    const policyErrorMsg = useMemo(() => {
        if (!encashable) return '';
        if (encashable.open_request_id) {
            return `You already have an active encashment request in progress (#${encashable.open_request_id}). Please wait until it is processed.`;
        }
        if (encashable.requests_remaining !== undefined && encashable.requests_remaining <= 0) {
            return 'You have reached the maximum allowed encashment requests for this year.';
        }
        if (encashable.can_encash === false) {
            return encashable.reasons && encashable.reasons.length > 0
                ? encashable.reasons.join(' ')
                : 'Not eligible for leave encashment under the company policy.';
        }
        if (maxDays <= 0) {
            return 'Not enough earned leave balance to encash under the company policy.';
        }
        return '';
    }, [encashable, maxDays]);

    const isIneligible = Boolean(encashable && policyErrorMsg);

    const estimatedAmount = useMemo(() => {
        if (isIneligible) return 0;
        const days = Number(formData.number_of_days_requested) || 0;
        return days * salaryPerDay;
    }, [isIneligible, formData.number_of_days_requested, salaryPerDay]);

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();

        // Check eligibility constraints returned by policy
        if (encashable) {
            if (encashable.open_request_id) {
                setErrorMsg(`You already have an active encashment request in progress (#${encashable.open_request_id}). Please wait until it is processed.`);
                return;
            }

            if (encashable.requests_remaining !== undefined && encashable.requests_remaining <= 0) {
                setErrorMsg('You have reached the maximum allowed encashment requests for this year.');
                return;
            }

            if (encashable.can_encash === false) {
                const reasonsText = encashable.reasons && encashable.reasons.length > 0
                    ? encashable.reasons.join(' ')
                    : 'You are currently not eligible for leave encashment under the company policy.';
                setErrorMsg(reasonsText);
                return;
            }
        }

        const days = Number(formData.number_of_days_requested);
        if (!days || days <= 0) {
            setErrorMsg('Please specify a valid number of days (at least 1).');
            return;
        }

        if (maxDays > 0 && days > maxDays) {
            setErrorMsg(`Requested days cannot exceed the maximum encashable limit (${maxDays} days).`);
            return;
        }

        if (encashable && maxDays <= 0) {
            setErrorMsg('Not enough earned leave balance to encash under the company policy.');
            return;
        }

        onSubmit({
            number_of_days_requested: days,
            employee_comments: formData.employee_comments.trim(),
        });
    };

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title="Request Leave Encashment"
            guideId="employee-encashment.create"
            size="lg"
            onSubmit={handleSubmit}
            submitLabel="Submit Request"
            submitting={submitting}
            submitDisabled={
                submitting ||
                isIneligible ||
                !formData.number_of_days_requested ||
                Number(formData.number_of_days_requested) <= 0 ||
                (maxDays > 0 && Number(formData.number_of_days_requested) > maxDays)
            }
        >
            <Row className="g-3">
                {/* Encashment Policy Quick Context */}
                {encashable && (
                    <Col {...guideAnchor('employee-encashment.create.field.policy_summary')} xs={12}>
                        <div className="p-3 rounded-2 bg-light border">
                            <div className="d-flex align-items-center justify-content-between mb-2">
                                <span className="fs-12 fw-semibold text-muted text-uppercase">
                                    Current Policy & Balance Details
                                </span>
                                {encashable.can_encash ? (
                                    <span className="badge bg-success-subtle text-success border border-success-subtle fs-11">
                                        Eligible
                                    </span>
                                ) : (
                                    <span className="badge bg-warning-subtle text-warning border border-warning-subtle fs-11">
                                        Policy Restricted
                                    </span>
                                )}
                            </div>

                            <Row className="g-2 text-center text-sm-start">
                                <Col xs={6} sm={4}>
                                    <span className="text-muted fs-11 d-block">Usable Earned Balance</span>
                                    <strong className="fs-13 font-monospace">{encashable.usable_balance ?? 0} Days</strong>
                                </Col>
                                <Col xs={6} sm={4}>
                                    <span className="text-muted fs-11 d-block">Max Encashable</span>
                                    <strong className="fs-13 font-monospace text-primary">{encashable.max_encashable_days ?? 0} Days</strong>
                                </Col>
                                <Col xs={12} sm={4}>
                                    <span className="text-muted fs-11 d-block">Daily Rate</span>
                                    <strong className="fs-13 font-monospace">{formatCurrency(salaryPerDay)}</strong>
                                </Col>
                            </Row>

                            {!encashable.can_encash && encashable.reasons?.length > 0 && (
                                <div className="mt-2 pt-2 border-top fs-11 text-warning-emphasis">
                                    <div className="fw-semibold mb-1">Notice:</div>
                                    <ul className="mb-0 ps-3">
                                        {encashable.reasons.map((r, i) => (
                                            <li key={i}>{r}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </Col>
                )}

                {(policyErrorMsg || errorMsg) && (
                    <Col xs={12}>
                        <Alert variant="danger" className="py-2 px-3 fs-12 mb-0">
                            {policyErrorMsg || errorMsg}
                        </Alert>
                    </Col>
                )}

                {/* Number of Days Requested */}
                <Col {...guideAnchor('employee-encashment.create.field.number_of_days_requested')} md={6}>
                    <Form.Group>
                        <div className="d-flex align-items-center justify-content-between mb-1">
                            <Form.Label className="fs-13 fw-semibold mb-0">
                                Number of Days Requested <span className="text-danger">*</span>
                            </Form.Label>
                            {maxDays > 0 && !isIneligible && (
                                <span
                                    className="badge fs-11 px-2 py-1 fw-bold"
                                    style={
                                        Number(formData.number_of_days_requested) > maxDays
                                            ? { backgroundColor: '#dc2626', color: '#ffffff' }
                                            : { backgroundColor: 'rgba(59, 130, 246, 0.15)', color: '#60a5fa', border: '1px solid rgba(59, 130, 246, 0.3)' }
                                    }
                                >
                                    Max Allowed: {maxDays} {maxDays === 1 ? 'day' : 'days'}
                                </span>
                            )}
                        </div>
                        <Form.Control
                            type="number"
                            min="1"
                            max={maxDays > 0 ? maxDays : undefined}
                            step="1"
                            disabled={isIneligible}
                            isInvalid={Boolean(
                                !isIneligible && (
                                    (maxDays > 0 && Number(formData.number_of_days_requested) > maxDays) ||
                                    (formData.number_of_days_requested && Number(formData.number_of_days_requested) <= 0)
                                )
                            )}
                            value={isIneligible ? 0 : formData.number_of_days_requested}
                            onChange={(e) => {
                                setErrorMsg('');
                                setFormData((prev) => ({
                                    ...prev,
                                    number_of_days_requested: e.target.value,
                                }));
                            }}
                            required
                        />

                        {isIneligible ? (
                            <div
                                className="mt-1 p-1 px-2 rounded-2 d-flex align-items-center gap-1 fs-11"
                                style={{
                                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                                    color: '#f87171',
                                    border: '1px solid rgba(239, 68, 68, 0.25)',
                                }}
                            >
                                <IconifyIcon icon="solar:forbidden-circle-bold" className="flex-shrink-0" width={14} height={14} />
                                <span>You cannot request leave encashment under policy limits.</span>
                            </div>
                        ) : maxDays > 0 && Number(formData.number_of_days_requested) > maxDays ? (
                            <div
                                className="mt-1 p-2 rounded-2 d-flex align-items-center gap-1 fs-12 fw-semibold"
                                style={{
                                    backgroundColor: 'rgba(239, 68, 68, 0.15)',
                                    color: '#f87171',
                                    border: '1px solid rgba(239, 68, 68, 0.35)',
                                }}
                            >
                                <IconifyIcon icon="solar:danger-triangle-bold" className="flex-shrink-0" width={16} height={16} />
                                <span>
                                    Limit exceeded! You can only request up to <strong>{maxDays} {maxDays === 1 ? 'day' : 'days'}</strong>.
                                </span>
                            </div>
                        ) : maxDays > 0 ? (
                            <div
                                className="mt-1 p-1 px-2 rounded-2 d-flex align-items-center gap-1 fs-11"
                                style={{
                                    backgroundColor: 'rgba(56, 189, 248, 0.12)',
                                    color: '#38bdf8',
                                    border: '1px solid rgba(56, 189, 248, 0.25)',
                                }}
                            >
                                <IconifyIcon icon="solar:info-circle-bold" className="flex-shrink-0" width={14} height={14} />
                                <span>
                                    Policy limit: You can request up to <strong>{maxDays} {maxDays === 1 ? 'day(s)' : 'days'}</strong> based on your current earned balance.
                                </span>
                            </div>
                        ) : (
                            <Form.Text className="text-muted fs-11">
                                Enter the number of earned leave days to encash.
                            </Form.Text>
                        )}
                    </Form.Group>
                </Col>

                {/* Estimated Encashment Amount */}
                <Col {...guideAnchor('employee-encashment.create.field.payout')} md={6}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-semibold">
                            Estimated Encashment Payout
                        </Form.Label>
                        <div className="p-2 border rounded-2 bg-light d-flex align-items-center justify-content-between" style={{ minHeight: '38px' }}>
                            <span className="text-muted fs-12">Estimated Total:</span>
                            <span className="fw-bold font-monospace text-success fs-14">
                                {formatCurrency(estimatedAmount)}
                            </span>
                        </div>
                        <Form.Text className="text-muted fs-11">
                            Valued at {formatCurrency(salaryPerDay)} / day. Subject to final review and tax deductions.
                        </Form.Text>
                    </Form.Group>
                </Col>

                {/* Employee Comments */}
                <Col {...guideAnchor('employee-encashment.create.field.employee_comments')} xs={12}>
                    <Form.Group>
                        <Form.Label className="fs-13 fw-semibold">
                            Employee Remarks / Comments
                        </Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            placeholder="Add any specific comments or reason for your encashment request..."
                            value={formData.employee_comments}
                            disabled={isIneligible}
                            onChange={(e) =>
                                setFormData((prev) => ({
                                    ...prev,
                                    employee_comments: e.target.value,
                                }))
                            }
                        />
                    </Form.Group>
                </Col>
            </Row>
        </AppModal>
    );
};

export default CreateEncashmentRequestModal;
