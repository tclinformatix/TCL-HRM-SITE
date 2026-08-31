'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Row, Col, Form, Card, Badge, Alert } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import { leaveManagementApi } from '../utils/leaveManagementApi';

const EditLeaveModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    submitting = false,
    formErrors = {},
}) => {
    const today = new Date().toISOString().split('T')[0];

    const [formData, setFormData] = useState({
        leave_start_date: '',
        leave_end_date: '',
        leave_reason: '',
    });

    const [existingDocs, setExistingDocs] = useState([]);
    const [removedDocs, setRemovedDocs] = useState([]);
    const [newDocs, setNewDocs] = useState([]);
    const [breakdown, setBreakdown] = useState(null);
    const [loadingBreakdown, setLoadingBreakdown] = useState(false);

    const policy = record?.leave_policy || {};
    const employee = record?.employee || {};

    // Fetch breakdown for employee & policy
    const fetchBreakdown = useCallback(async (policyId, employeeId) => {
        if (!policyId || !employeeId) {
            setBreakdown(null);
            return;
        }
        setLoadingBreakdown(true);
        try {
            const res = await leaveManagementApi.getLeavePolicyBreakdown({
                leave_policy_id: policyId,
                employee_id: employeeId,
            });
            setBreakdown(res || null);
        } catch (err) {
            console.error('Failed to load leave policy breakdown:', err);
            setBreakdown(null);
        } finally {
            setLoadingBreakdown(false);
        }
    }, []);

    useEffect(() => {
        if (show && record) {
            setFormData({
                leave_start_date: record.leave_start_date || '',
                leave_end_date: record.leave_end_date || '',
                leave_reason: record.leave_reason || '',
            });
            setExistingDocs(Array.isArray(record?.documents) ? record.documents : []);
            setRemovedDocs([]);
            setNewDocs([]);

            const policyId = policy.id || record.leave_policy_id || (typeof record.leave_policy === 'number' ? record.leave_policy : null);
            const employeeId = employee.employee_id || record.employee_id || (typeof record.employee === 'string' ? record.employee : null);
            if (policyId && employeeId) {
                fetchBreakdown(policyId, employeeId);
            }
        }
    }, [show, record, policy.id, employee.employee_id, fetchBreakdown]);

    const calculatedDays = useMemo(() => {
        if (!formData.leave_start_date || !formData.leave_end_date) return 0;
        const start = new Date(formData.leave_start_date);
        const end = new Date(formData.leave_end_date);
        if (end < start) return 0;
        const diffTime = Math.abs(end - start);
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    }, [formData.leave_start_date, formData.leave_end_date]);

    // Usable balance adjusted: add back original leave days from current request
    const originalRequestDays = Number(record?.leave_days) || 0;
    const usableDays = typeof breakdown?.usable_leave_days === 'number'
        ? breakdown.usable_leave_days + originalRequestDays
        : undefined;

    const hasUsableLimit = typeof usableDays === 'number';
    const isExceedingUsable = hasUsableLimit && calculatedDays > usableDays;
    const hasZeroUsable = hasUsableLimit && usableDays <= 0;

    const handleNewFileChange = (e) => {
        if (e.target.files && e.target.files.length > 0) {
            const files = Array.from(e.target.files);
            setNewDocs((prev) => [...prev, ...files]);
        }
    };

    const handleRemoveNewFile = (index) => {
        setNewDocs((prev) => prev.filter((_, i) => i !== index));
    };

    const getDocFileName = (doc, idx) => {
        if (typeof doc === 'string') {
            const parts = doc.split('/');
            return decodeURIComponent(parts[parts.length - 1].split('?')[0]) || `Document #${idx + 1}`;
        }
        if (doc?.name) return doc.name;
        const docUrl = doc?.document || doc?.file || doc?.url;
        if (docUrl) {
            try {
                const parts = docUrl.split('/');
                return decodeURIComponent(parts[parts.length - 1].split('?')[0]) || `Document #${idx + 1}`;
            } catch {
                return `Document #${idx + 1}`;
            }
        }
        return `Document #${idx + 1}`;
    };

    const handleRemoveExistingDoc = (doc, index) => {
        const docId = typeof doc === 'object' && doc !== null ? (doc.id ?? doc.document_id) : doc;
        if (docId !== undefined && docId !== null) {
            setRemovedDocs((prev) => (prev.includes(docId) ? prev : [...prev, docId]));
        }
        setExistingDocs((prev) => prev.filter((_, i) => i !== index));
    };

    const handleFormSubmit = (e) => {
        if (e?.preventDefault) e.preventDefault();

        if (!formData.leave_start_date || !formData.leave_end_date || !formData.leave_reason.trim() || isExceedingUsable || hasZeroUsable) {
            return;
        }

        const employeeId = employee.employee_id || record?.employee_id || (typeof record?.employee === 'string' ? record.employee : '');
        const policyId = policy.id || record?.leave_policy_id || (typeof record?.leave_policy === 'number' ? record.leave_policy : 1);
        const cleanRemovedDocs = removedDocs.map((docId) => Number(docId) || docId);

        if (newDocs.length === 0) {
            const jsonPayload = {
                employee: employeeId,
                leave_policy: Number(policyId),
                leave_start_date: formData.leave_start_date,
                leave_end_date: formData.leave_end_date,
                leave_reason: formData.leave_reason,
                removed_docs: cleanRemovedDocs,
            };
            onSubmit(record?.id, jsonPayload);
            return;
        }

        const payload = new FormData();
        payload.append('employee', employeeId);
        payload.append('leave_policy', String(policyId));
        payload.append('leave_start_date', formData.leave_start_date);
        payload.append('leave_end_date', formData.leave_end_date);
        payload.append('leave_reason', formData.leave_reason);

        cleanRemovedDocs.forEach((docId) => {
            payload.append('removed_docs', docId);
        });

        newDocs.forEach((file) => {
            payload.append('documents', file);
        });

        onSubmit(record?.id, payload);
    };

    const isSubmitDisabled =
        submitting ||
        !formData.leave_start_date ||
        !formData.leave_end_date ||
        !formData.leave_reason.trim() ||
        isExceedingUsable ||
        hasZeroUsable ||
        (formData.leave_start_date &&
            formData.leave_end_date &&
            formData.leave_end_date < formData.leave_start_date);

    return (
        <AppModal
            show={show}
            onHide={onHide}
            title={`Edit Leave Request #${record?.id || ''}`}
            size="lg"
            onSubmit={handleFormSubmit}
            submitLabel="Save Changes"
            submitIcon="solar:disk-broken"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Row className="g-3">
                {/* Policy & Employee Summary */}
                <Col md={12}>
                    <Card className="border bg-light mb-0 shadow-none">
                        <Card.Body className="p-3">
                            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
                                <div>
                                    <span className="text-muted fs-11 text-uppercase fw-semibold d-block">Employee</span>
                                    <span className="fw-semibold text-dark fs-13">
                                        {employee.employee_full_name || '—'} ({employee.employee_id || '—'})
                                    </span>
                                </div>
                                <div>
                                    <span className="text-muted fs-11 text-uppercase fw-semibold d-block">Leave Type</span>
                                    <Badge bg="primary-subtle" text="primary" className="border border-primary-subtle px-2 py-1 fs-12">
                                        {policy.leave_type || '—'}
                                    </Badge>
                                </div>
                            </div>

                            {/* Leave Balance Breakdown Grid */}
                            {loadingBreakdown ? (
                                <div className="d-flex align-items-center gap-2 py-2 text-muted fs-12 border-top pt-2">
                                    <span className="spinner-border spinner-border-sm" role="status" />
                                    <span>Fetching leave balance breakdown...</span>
                                </div>
                            ) : breakdown ? (
                                <div className="border-top pt-2 mt-2">
                                    <Row className="g-2">
                                        <Col xs={12} sm={4}>
                                            <div className="p-2 rounded bg-white border text-center">
                                                <div className="text-muted fs-11 text-uppercase fw-semibold">Current Balance</div>
                                                <div className="fs-15 fw-bold text-primary mt-0.5">
                                                    {breakdown.current_leave_balance ?? '—'} <span className="fs-11 fw-normal text-muted">Days</span>
                                                </div>
                                            </div>
                                        </Col>
                                        <Col xs={12} sm={4}>
                                            <div className="p-2 rounded bg-white border text-center">
                                                <div className="text-muted fs-11 text-uppercase fw-semibold">Pending Approval</div>
                                                <div className="fs-15 fw-bold text-warning mt-0.5">
                                                    {breakdown.pending_leave_days ?? '0'} <span className="fs-11 fw-normal text-muted">Days</span>
                                                </div>
                                            </div>
                                        </Col>
                                        <Col xs={12} sm={4}>
                                            <div className={`p-2 rounded border text-center ${usableDays > 0 ? 'bg-success-subtle border-success-subtle text-success' : 'bg-danger-subtle border-danger-subtle text-danger'}`}>
                                                <div className="fs-11 text-uppercase fw-bold">Usable Balance</div>
                                                <div className="fs-15 fw-bold mt-0.5">
                                                    {usableDays ?? '0'} <span className="fs-11 fw-normal">Days</span>
                                                </div>
                                            </div>
                                        </Col>
                                    </Row>
                                </div>
                            ) : null}

                            {hasZeroUsable && !loadingBreakdown && (
                                <Alert variant="danger" className="py-2 px-3 mt-2 mb-0 fs-12 border-0 bg-danger-subtle text-danger d-flex align-items-center gap-2">
                                    <IconifyIcon icon="solar:danger-triangle-broken" className="fs-16 flex-shrink-0" />
                                    <span>
                                        This employee currently has <strong>0 usable leave days</strong> available for this leave policy.
                                    </span>
                                </Alert>
                            )}
                        </Card.Body>
                    </Card>
                </Col>

                {/* Start Date */}
                <Col md={6}>
                    <UniversalDatePicker
                        label="Start Date"
                        required
                        value={formData.leave_start_date}
                        min={policy?.allow_previous_date ? undefined : today}
                        disabled={loadingBreakdown || hasZeroUsable}
                        onChange={(e) => {
                            const newStart = e.target.value;
                            setFormData((prev) => ({
                                ...prev,
                                leave_start_date: newStart,
                                leave_end_date:
                                    prev.leave_end_date && prev.leave_end_date < newStart
                                        ? newStart
                                        : prev.leave_end_date,
                            }));
                        }}
                        isInvalid={!!formErrors.leave_start_date}
                    />
                    {formErrors.leave_start_date && (
                        <div className="text-danger mt-1 small fw-semibold">
                            {Array.isArray(formErrors.leave_start_date)
                                ? formErrors.leave_start_date.join(', ')
                                : formErrors.leave_start_date}
                        </div>
                    )}
                </Col>

                {/* End Date */}
                <Col md={6}>
                    <UniversalDatePicker
                        label="End Date"
                        required
                        value={formData.leave_end_date}
                        min={formData.leave_start_date || (policy?.allow_previous_date ? undefined : today)}
                        disabled={!formData.leave_start_date || loadingBreakdown || hasZeroUsable}
                        onChange={(e) => setFormData((prev) => ({ ...prev, leave_end_date: e.target.value }))}
                        isInvalid={!!formErrors.leave_end_date}
                    />
                    {formErrors.leave_end_date && (
                        <div className="text-danger mt-1 small fw-semibold">
                            {Array.isArray(formErrors.leave_end_date)
                                ? formErrors.leave_end_date.join(', ')
                                : formErrors.leave_end_date}
                        </div>
                    )}
                </Col>

                {/* Calculated Duration */}
                {calculatedDays > 0 && (
                    <Col md={12}>
                        {isExceedingUsable ? (
                            <div className="p-3 rounded bg-danger-subtle border border-danger-subtle text-danger">
                                <div className="d-flex align-items-center justify-content-between">
                                    <span className="fs-13 fw-semibold d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:danger-triangle-bold" className="fs-16" />
                                        Requested Duration Exceeds Usable Balance:
                                    </span>
                                    <span className="fs-14 fw-bold">
                                        {calculatedDays} {calculatedDays === 1 ? 'Day' : 'Days'}
                                    </span>
                                </div>
                                <div className="fs-12 mt-1">
                                    You can request at most <strong>{usableDays} {usableDays === 1 ? 'day' : 'days'}</strong> for this leave type.
                                </div>
                            </div>
                        ) : (
                            <div className="d-flex align-items-center justify-content-between p-2 px-3 rounded bg-primary-subtle border border-primary-subtle text-primary">
                                <span className="fs-13 fw-medium d-flex align-items-center gap-2">
                                    <IconifyIcon icon="solar:calendar-broken" className="fs-16" />
                                    Requested Duration:
                                    {hasUsableLimit && (
                                        <span className="text-muted fs-12 ms-1">
                                            (Remaining after request: {usableDays - calculatedDays} {usableDays - calculatedDays === 1 ? 'day' : 'days'})
                                        </span>
                                    )}
                                </span>
                                <span className="fs-14 fw-bold">
                                    {calculatedDays} {calculatedDays === 1 ? 'Day' : 'Days'}
                                </span>
                            </div>
                        )}
                    </Col>
                )}

                {/* Reason Textarea */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold">
                            Reason for Leave <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            value={formData.leave_reason}
                            disabled={loadingBreakdown || hasZeroUsable}
                            onChange={(e) => setFormData((prev) => ({ ...prev, leave_reason: e.target.value }))}
                            isInvalid={!!formErrors.leave_reason}
                            required
                        />
                        {formErrors.leave_reason && (
                            <Form.Control.Feedback type="invalid">
                                {Array.isArray(formErrors.leave_reason)
                                    ? formErrors.leave_reason.join(', ')
                                    : formErrors.leave_reason}
                            </Form.Control.Feedback>
                        )}
                    </Form.Group>
                </Col>

                {/* Existing Attached Documents */}
                {existingDocs.length > 0 && (
                    <Col md={12}>
                        <Form.Label className="fw-semibold">Existing Attached Documents</Form.Label>
                        <div className="d-flex flex-column gap-1">
                            {existingDocs.map((doc, idx) => {
                                const docName = getDocFileName(doc, idx);
                                return (
                                    <div
                                        key={idx}
                                        className="d-flex align-items-center justify-content-between p-2 rounded bg-light border fs-12"
                                    >
                                        <span className="text-truncate me-2 d-flex align-items-center gap-2">
                                            <IconifyIcon icon="solar:document-text-broken" className="fs-16 text-primary flex-shrink-0" />
                                            {docName}
                                        </span>
                                        <button
                                            type="button"
                                            className="btn btn-sm btn-link text-danger p-0 border-0"
                                            onClick={() => handleRemoveExistingDoc(doc, idx)}
                                            title="Remove document"
                                        >
                                            <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    </Col>
                )}

                {/* Removed Docs Indicator */}
                {removedDocs.length > 0 && (
                    <Col md={12}>
                        <div className="p-2 px-3 rounded bg-danger-subtle border border-danger-subtle text-danger fs-12 d-flex align-items-center justify-content-between">
                            <span className="d-flex align-items-center gap-2">
                                <IconifyIcon icon="solar:trash-bin-trash-bold" className="fs-14" />
                                {removedDocs.length} {removedDocs.length === 1 ? 'document' : 'documents'} marked for removal
                            </span>
                            <span className="text-muted fst-italic fs-11">will be deleted on save</span>
                        </div>
                    </Col>
                )}

                {/* New Documents Upload */}
                {policy?.allow_document_upload && (
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fw-semibold d-flex align-items-center justify-content-between">
                                <span>Upload Additional Documents</span>
                                <small className="text-muted">PDF, PNG, JPG, DOC (Max 5MB)</small>
                            </Form.Label>
                            <Form.Control
                                type="file"
                                multiple
                                disabled={loadingBreakdown || hasZeroUsable}
                                onChange={handleNewFileChange}
                                accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                            />

                            {newDocs.length > 0 && (
                                <div className="mt-2 d-flex flex-column gap-1">
                                    {newDocs.map((file, idx) => (
                                        <div
                                            key={idx}
                                            className="d-flex align-items-center justify-content-between p-2 rounded bg-light border fs-12"
                                        >
                                            <span className="text-truncate me-2 d-flex align-items-center gap-2">
                                                <IconifyIcon icon="solar:document-text-broken" className="fs-16 text-success flex-shrink-0" />
                                                {file.name} ({(file.size / 1024).toFixed(1)} KB)
                                            </span>
                                            <button
                                                type="button"
                                                className="btn btn-sm btn-link text-danger p-0 border-0"
                                                onClick={() => handleRemoveNewFile(idx)}
                                                title="Remove file"
                                            >
                                                <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </Form.Group>
                    </Col>
                )}
            </Row>
        </AppModal>
    );
};

export default EditLeaveModal;
