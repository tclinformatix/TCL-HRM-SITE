'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Card } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import formatDateText from '@/utils/formatDateText';
import { terminationApi } from '../utils/terminationApi';
import { exitDateFor } from '@/utils/dhakaDate';

const EditTerminationModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    terminationTypeOptions = [],
    terminationReasonOptions = [],
    initiatedByOptions = [],
    submitting = false,
}) => {
    const [formData, setFormData] = useState({
        termination_type: '',
        termination_reason: '',
        reason_details: '',
        initiated_by: '',
        notice_period_type: '',
        actual_notice_period_days: '',
        notice_period_start_date: '',
        payment_in_lieu_amount: '',
        settlement_amount: '',
        employee_agreement: false,
        employee_comments: '',
        termination_letter: null,
        supporting_documents: null,
    });

    const [showValidationErrors, setShowValidationErrors] = useState(false);
    const [policies, setPolicies] = useState([]);

    const companyId = record?.company || record?.company_id || record?.employee_details?.company || '';

    // Fetch termination policies for the record's company
    useEffect(() => {
        const fetchPolicy = async () => {
            if (!companyId) return;
            try {
                const res = await terminationApi.getUtils({
                    company_id: companyId,
                    termination_policy: 'true',
                });
                const policyList =
                    res?.termination_policy?.results ||
                    (Array.isArray(res?.termination_policy) ? res.termination_policy : []);
                setPolicies(policyList);
            } catch (err) {
                console.error('[EditTerminationModal] Failed to fetch termination policy:', err);
            }
        };

        if (show && companyId) {
            fetchPolicy();
        }
    }, [show, companyId]);

    useEffect(() => {
        if (show && record) {
            setFormData({
                termination_type: record.termination_type || '',
                termination_reason: record.termination_reason || '',
                reason_details: record.reason_details || '',
                initiated_by: record.initiated_by || '',
                notice_period_type: record.notice_period_type ? String(record.notice_period_type) : '',
                actual_notice_period_days:
                    record.actual_notice_period_days !== null && record.actual_notice_period_days !== undefined
                        ? String(record.actual_notice_period_days)
                        : '',
                notice_period_start_date: record.notice_period_start_date || '',
                payment_in_lieu_amount:
                    record.payment_in_lieu_amount !== null && record.payment_in_lieu_amount !== undefined
                        ? String(record.payment_in_lieu_amount)
                        : '',
                settlement_amount:
                    record.settlement_amount !== null && record.settlement_amount !== undefined
                        ? String(record.settlement_amount)
                        : '',
                employee_agreement: Boolean(record.employee_agreement),
                employee_comments: record.employee_comments || '',
                termination_letter: null,
                supporting_documents: null,
            });
            setShowValidationErrors(false);
        }
    }, [show, record]);

    const noticePolicyOptions = useMemo(() => {
        return policies.map((p) => ({
            value: String(p.id),
            label: `${p.notice_period_name || 'Policy'} (${p.notice_period_days ?? 30} Days)`,
        }));
    }, [policies]);

    const handleChange = (field, valueOrEvent) => {
        const val = valueOrEvent?.target ? valueOrEvent.target.value : valueOrEvent;
        setFormData((prev) => {
            const next = { ...prev, [field]: val };
            if (field === 'notice_period_type') {
                const matched = policies.find((p) => String(p.id) === String(val));
                if (matched && matched.notice_period_days !== undefined) {
                    next.actual_notice_period_days = String(matched.notice_period_days);
                }
            }
            return next;
        });
    };

    const handleFileChange = (field, e) => {
        const file = e.target.files?.[0] || null;
        setFormData((prev) => ({ ...prev, [field]: file }));
    };

    const isMutualType =
        ['mutual_agreement', 'early_retirement', 'voluntary_redundancy'].includes(formData.termination_type) ||
        String(formData.termination_type || '').toLowerCase().includes('mutual');

    const isOtherReason = String(formData.termination_reason || '').toLowerCase() === 'other';

    // Calculate Last Working Day from Notice Period Start Date + Actual Notice Period (Days)
    const calculatedLastWorkingDay = useMemo(() => {
        if (!formData.notice_period_start_date) return null;
        const days = Number(formData.actual_notice_period_days) || 0;
        const start = new Date(formData.notice_period_start_date);
        if (isNaN(start.getTime())) return null;
        start.setDate(start.getDate() + days);
        return start.toISOString().split('T')[0];
    }, [formData.notice_period_start_date, formData.actual_notice_period_days]);

    const validationErrors = useMemo(() => {
        const errors = {};
        if (!formData.termination_type) errors.termination_type = 'Termination type is required.';
        if (!formData.termination_reason) errors.termination_reason = 'Termination reason is required.';
        if (!formData.initiated_by) errors.initiated_by = 'Initiated by is required.';
        if (!formData.notice_period_type) errors.notice_period_type = 'Notice period policy is required.';
        if (!formData.notice_period_start_date) errors.notice_period_start_date = 'Start date is required.';

        if (isOtherReason && !formData.reason_details?.trim()) {
            errors.reason_details = 'Reason details are required when termination reason is Other.';
        }

        if (isMutualType) {
            if (
                formData.settlement_amount === '' ||
                formData.settlement_amount === null ||
                formData.settlement_amount === undefined ||
                Number(formData.settlement_amount) <= 0
            ) {
                errors.settlement_amount = 'Settlement amount is required for mutual agreement types.';
            }
            if (!formData.employee_agreement) {
                errors.employee_agreement = 'Employee agreement is required for mutual agreement types.';
            }
        }

        return errors;
    }, [formData, isMutualType, isOtherReason]);

    const isFormValid = Object.keys(validationErrors).length === 0;

    const handleSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();
        setShowValidationErrors(true);
        if (!isFormValid || !record?.id) return;

        const data = new FormData();
        data.append('termination_type', formData.termination_type);
        data.append('termination_reason', formData.termination_reason);
        data.append('initiated_by', formData.initiated_by);
        data.append('notice_period_type', formData.notice_period_type);

        if (formData.notice_period_start_date) {
            data.append('notice_period_start_date', formData.notice_period_start_date);
        }
        if (formData.actual_notice_period_days !== '') {
            data.append('actual_notice_period_days', formData.actual_notice_period_days);
        }
        if (calculatedLastWorkingDay) {
            data.append('last_working_day', calculatedLastWorkingDay);
        }
        if (formData.payment_in_lieu_amount !== '') {
            data.append('payment_in_lieu_amount', formData.payment_in_lieu_amount);
        }
        if (formData.settlement_amount !== '') {
            data.append('settlement_amount', formData.settlement_amount);
        }
        data.append('employee_agreement', formData.employee_agreement ? 'true' : 'false');

        if (formData.reason_details !== undefined) {
            data.append('reason_details', formData.reason_details || '');
        }
        if (formData.employee_comments !== undefined) {
            data.append('employee_comments', formData.employee_comments || '');
        }
        if (formData.termination_letter) {
            data.append('termination_letter', formData.termination_letter);
        }
        if (formData.supporting_documents) {
            data.append('supporting_documents', formData.supporting_documents);
        }

        onSubmit?.(record.id, data);
    };

    if (!record) return null;

    const employee = record.employee_details || {};
    const fullName = employee.employee_full_name || employee.name || 'Employee';
    const employeeId = employee.employee_id || '';

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={
                <div className="d-flex align-items-center gap-2">
                    <IconifyIcon icon="solar:pen-new-square-bold-duotone" className="fs-18 text-warning" />
                    <span>Edit Termination Record</span>
                </div>
            }
            size="xl"
            centered
            onSubmit={handleSubmit}
            submitLabel="Save Changes"
            submitting={submitting}
            submitIcon="solar:diskette-broken"
            submitVariant="primary"
        >
            <Form onSubmit={handleSubmit} noValidate>
                <Row className="g-3">
                    {/* Read-Only Employee Summary Banner */}
                    <Col xs={12}>
                        <Card className="bg-light border mb-1">
                            <Card.Body className="py-2 px-3 d-flex flex-wrap align-items-center justify-content-between gap-2">
                                <div>
                                    <div className="fw-semibold text-dark fs-13">{fullName}</div>
                                    <div className="text-muted fs-11 font-monospace">
                                        ID: {employeeId || '—'} • {employee.employee_department_name || employee.department || '—'} • {employee.employee_designation_name || employee.designation || '—'}
                                    </div>
                                </div>
                                <span className="badge bg-secondary bg-opacity-10 text-secondary border px-2 py-1 fs-12">
                                    Current Status: {record.status_display || record.status || 'Draft'}
                                </span>
                            </Card.Body>
                        </Card>
                    </Col>

                    {/* 1. Termination Type */}
                    <Col xs={12} md={4}>
                        <Form.Group controlId="edit_termination_type">
                            <UniversalSearchableDropdown
                                label="Termination Type"
                                required
                                options={terminationTypeOptions}
                                value={formData.termination_type}
                                onChange={(e) => handleChange('termination_type', e.target.value)}
                                placeholder="Select Termination Type"
                                showIcon={false}
                                isInvalid={showValidationErrors && !!validationErrors.termination_type}
                            />
                            {showValidationErrors && validationErrors.termination_type && (
                                <div className="text-danger fs-11 mt-1">{validationErrors.termination_type}</div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 2. Termination Reason */}
                    <Col xs={12} md={4}>
                        <Form.Group controlId="edit_termination_reason">
                            <UniversalSearchableDropdown
                                label="Termination Reason"
                                required
                                options={terminationReasonOptions}
                                value={formData.termination_reason}
                                onChange={(e) => handleChange('termination_reason', e.target.value)}
                                placeholder="Select Termination Reason"
                                showIcon={false}
                                isInvalid={showValidationErrors && !!validationErrors.termination_reason}
                            />
                            {showValidationErrors && validationErrors.termination_reason && (
                                <div className="text-danger fs-11 mt-1">{validationErrors.termination_reason}</div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 3. Initiated By */}
                    <Col xs={12} md={4}>
                        <Form.Group controlId="edit_initiated_by">
                            <UniversalSearchableDropdown
                                label="Initiated By"
                                required
                                options={initiatedByOptions}
                                value={formData.initiated_by}
                                onChange={(e) => handleChange('initiated_by', e.target.value)}
                                placeholder="Select Initiated By"
                                showIcon={false}
                                isInvalid={showValidationErrors && !!validationErrors.initiated_by}
                            />
                            {showValidationErrors && validationErrors.initiated_by && (
                                <div className="text-danger fs-11 mt-1">{validationErrors.initiated_by}</div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 4. Notice Period Policy */}
                    <Col xs={12} md={4}>
                        <Form.Group controlId="edit_notice_policy">
                            <UniversalSearchableDropdown
                                label="Notice Period Policy"
                                required
                                options={noticePolicyOptions}
                                value={formData.notice_period_type}
                                onChange={(e) => handleChange('notice_period_type', e.target.value)}
                                placeholder="Select Notice Policy"
                                showIcon={false}
                                isInvalid={showValidationErrors && !!validationErrors.notice_period_type}
                            />
                            {showValidationErrors && validationErrors.notice_period_type && (
                                <div className="text-danger fs-11 mt-1">{validationErrors.notice_period_type}</div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 5. Notice Period Start Date */}
                    <Col xs={12} md={4}>
                        <Form.Group controlId="edit_start_date">
                            <UniversalDatePicker
                                label="Notice Period Start Date"
                                required
                                value={formData.notice_period_start_date}
                                onChange={(e) => handleChange('notice_period_start_date', e?.target ? e.target.value : e)}
                                isInvalid={showValidationErrors && !!validationErrors.notice_period_start_date}
                            />
                            {calculatedLastWorkingDay ? (
                                <div className="text-info fs-11 mt-1 d-flex align-items-center gap-1">
                                    <span className="fw-semibold">Last Working Day:</span>
                                    <span className="font-monospace fw-bold">{formatDateText(calculatedLastWorkingDay)}</span>
                                </div>
                            ) : null}
                            {calculatedLastWorkingDay ? (
                                <div className="text-muted fs-11 d-flex align-items-center gap-1">
                                    <span className="fw-semibold">Becomes Terminated On:</span>
                                    <span className="font-monospace fw-bold">{formatDateText(exitDateFor(calculatedLastWorkingDay))}</span>
                                </div>
                            ) : null}
                            {showValidationErrors && validationErrors.notice_period_start_date && (
                                <div className="text-danger fs-11 mt-1">{validationErrors.notice_period_start_date}</div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 6. Actual Notice Period (Days) */}
                    <Col xs={12} md={4}>
                        <Form.Group controlId="edit_actual_days">
                            <Form.Label className="fs-12 fw-semibold text-dark mb-1">
                                Actual Notice Period (Days)
                            </Form.Label>
                            <Form.Control
                                type="number"
                                min="0"
                                max="365"
                                placeholder="e.g. 30"
                                value={formData.actual_notice_period_days}
                                onChange={(e) => handleChange('actual_notice_period_days', e.target.value)}
                                className="fs-13 font-monospace"
                            />
                        </Form.Group>
                    </Col>

                    {/* 7. Payment in Lieu Amount */}
                    <Col xs={12} md={4}>
                        <Form.Group controlId="edit_payment_in_lieu">
                            <Form.Label className="fs-12 fw-semibold text-dark mb-1">
                                Payment in Lieu Amount <span className="text-muted fw-normal">(Optional)</span>
                            </Form.Label>
                            <Form.Control
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0.00"
                                value={formData.payment_in_lieu_amount}
                                onChange={(e) => handleChange('payment_in_lieu_amount', e.target.value)}
                                className="fs-13 font-monospace"
                            />
                        </Form.Group>
                    </Col>

                    {/* 8. Settlement Amount */}
                    <Col xs={12} md={4}>
                        <Form.Group controlId="edit_settlement">
                            <Form.Label className="fs-12 fw-semibold text-dark mb-1">
                                Settlement Amount {isMutualType ? <span className="text-danger">*</span> : <span className="text-muted fw-normal">(Optional)</span>}
                            </Form.Label>
                            <Form.Control
                                type="number"
                                min="0"
                                step="0.01"
                                placeholder="0.00"
                                value={formData.settlement_amount}
                                onChange={(e) => handleChange('settlement_amount', e.target.value)}
                                className="fs-13 font-monospace"
                                isInvalid={showValidationErrors && !!validationErrors.settlement_amount}
                            />
                            {showValidationErrors && validationErrors.settlement_amount && (
                                <div className="text-danger fs-11 mt-1">{validationErrors.settlement_amount}</div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 9. Employee Agreement Checkbox */}
                    <Col xs={12} md={4} className="d-flex flex-column justify-content-center pt-3">
                        <Form.Check
                            type="checkbox"
                            id="edit_termination_agreement"
                            label={
                                <span>
                                    Employee Mutual Agreement Acknowledged {isMutualType && <span className="text-danger">*</span>}
                                </span>
                            }
                            checked={formData.employee_agreement}
                            onChange={(e) => handleChange('employee_agreement', e.target.checked)}
                            className="fs-13 fw-medium text-dark mt-2"
                            isInvalid={showValidationErrors && !!validationErrors.employee_agreement}
                        />
                        {showValidationErrors && validationErrors.employee_agreement && (
                            <div className="text-danger fs-11 mt-1">{validationErrors.employee_agreement}</div>
                        )}
                    </Col>

                    {/* 10. Reason Details */}
                    <Col xs={12} md={6}>
                        <Form.Group controlId="edit_reason_details">
                            <Form.Label className="fs-12 fw-semibold text-dark mb-1">
                                Reason Details {isOtherReason ? <span className="text-danger">*</span> : <span className="text-muted fw-normal">(Optional)</span>}
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Provide detailed explanation or background..."
                                value={formData.reason_details}
                                onChange={(e) => handleChange('reason_details', e.target.value)}
                                className="fs-13"
                                isInvalid={showValidationErrors && !!validationErrors.reason_details}
                            />
                            {showValidationErrors && validationErrors.reason_details && (
                                <div className="text-danger fs-11 mt-1">{validationErrors.reason_details}</div>
                            )}
                        </Form.Group>
                    </Col>

                    {/* 11. Employee Comments */}
                    <Col xs={12} md={6}>
                        <Form.Group controlId="edit_employee_comments">
                            <Form.Label className="fs-12 fw-semibold text-dark mb-1">
                                Employee Comments <span className="text-muted fw-normal">(Optional)</span>
                            </Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                placeholder="Add comments, notes, or response..."
                                value={formData.employee_comments}
                                onChange={(e) => handleChange('employee_comments', e.target.value)}
                                className="fs-13"
                            />
                        </Form.Group>
                    </Col>

                    {/* 12. Replace Termination Letter File */}
                    <Col xs={12} md={6}>
                        <Form.Group controlId="edit_termination_letter">
                            <Form.Label className="fs-12 fw-semibold text-dark mb-1">
                                Termination Letter <span className="text-muted fw-normal">(Upload to replace)</span>
                            </Form.Label>
                            {record.termination_letter && (
                                <div className="text-muted fs-11 mb-1 font-monospace text-truncate">
                                    Current file attached
                                </div>
                            )}
                            <Form.Control
                                type="file"
                                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                                onChange={(e) => handleFileChange('termination_letter', e)}
                                className="fs-13"
                            />
                        </Form.Group>
                    </Col>

                    {/* 13. Replace Supporting Documents File */}
                    <Col xs={12} md={6}>
                        <Form.Group controlId="edit_supporting_docs">
                            <Form.Label className="fs-12 fw-semibold text-dark mb-1">
                                Supporting Documents <span className="text-muted fw-normal">(Upload to replace)</span>
                            </Form.Label>
                            {record.supporting_documents && (
                                <div className="text-muted fs-11 mb-1 font-monospace text-truncate">
                                    Current file attached
                                </div>
                            )}
                            <Form.Control
                                type="file"
                                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                                onChange={(e) => handleFileChange('supporting_documents', e)}
                                className="fs-13"
                            />
                        </Form.Group>
                    </Col>
                </Row>
            </Form>
        </AppModal>
    );
};

export default React.memo(EditTerminationModal);
