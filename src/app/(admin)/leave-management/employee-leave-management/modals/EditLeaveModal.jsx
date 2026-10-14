'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Card, Badge, Alert } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import { todayDhaka, inclusiveDayCount } from '@/utils/dhakaDate';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import FileAttachmentList, { FilePreviewModal } from '@/components/ui/FileAttachmentList';
import LeaveBalanceBreakdown from '@/components/leave/LeaveBalanceBreakdown';
import LeaveRequestPreview from '@/components/leave/LeaveRequestPreview';
import { useLeaveRequestPreview } from '@/hooks/useLeaveRequestPreview';
import { leaveManagementApi } from '../utils/leaveManagementApi';
import LeaveDocumentPreviewModal from './LeaveDocumentPreviewModal';

const EditLeaveModal = ({
    show,
    onHide,
    onSubmit,
    record = null,
    submitting = false,
    formErrors = {},
}) => {
    const [formData, setFormData] = useState({
        leave_start_date: '',
        leave_end_date: '',
        leave_reason: '',
    });

    const [existingDocs, setExistingDocs] = useState([]);
    const [removedDocs, setRemovedDocs] = useState([]);
    const [newDocs, setNewDocs] = useState([]);
    const [previewDoc, setPreviewDoc] = useState(null);
    // Saved documents carry no file URL; they are previewed through the secure endpoint.
    const [previewSavedDoc, setPreviewSavedDoc] = useState(null);

    const policy = record?.leave_policy || {};
    const employee = record?.employee || {};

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

        }
    }, [show, record]);

    const policyId = policy.id || record?.leave_policy_id || (typeof record?.leave_policy === 'number' ? record.leave_policy : null);
    const employeeId = employee.employee_id || record?.employee_id || (typeof record?.employee === 'string' ? record.employee : null);
    // Passing the request's own id lets the server drop its days from the pending
    // totals, so an edit is not blocked by the very request being edited -- and it
    // does so per year, which the old client-side add-back could not.
    const {
        breakdown,
        preview,
        loading: loadingBreakdown,
        hasZeroUsable,
        canSubmit: previewAllowsSubmit,
        leaveDays: previewLeaveDays,
    } = useLeaveRequestPreview({
        show,
        api: leaveManagementApi,
        policyId,
        employeeId,
        startDate: formData.leave_start_date,
        endDate: formData.leave_end_date,
        leaveRequestId: record?.id,
        requiresEmployee: true,
    });

    // Working days from the server once a range exists; a calendar diff until then.
    const calculatedDays = useMemo(() => {
        if (previewLeaveDays !== null) return previewLeaveDays;
        if (!formData.leave_start_date || !formData.leave_end_date) return 0;
        return inclusiveDayCount(formData.leave_start_date, formData.leave_end_date);
    }, [previewLeaveDays, formData.leave_start_date, formData.leave_end_date]);

    // Server verdict, covering every year a cross-year request touches.
    const isExceedingUsable = !previewAllowsSubmit;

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
        <>
            <AppModal
                show={show && !previewDoc}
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

                            {/* Leave Balance Breakdown */}
                            {(loadingBreakdown || breakdown) && (
                            <div className="border-top pt-2 mt-2">
                                {preview ? (
                                    <LeaveRequestPreview
                                        preview={preview}
                                        loading={loadingBreakdown}
                                        loadingText="Checking the employee's leave balance for these dates..."
                                        subjectLabel="This employee"
                                    />
                                ) : (
                                    <LeaveBalanceBreakdown
                                        breakdown={breakdown}
                                        loading={loadingBreakdown}
                                        loadingText="Fetching leave balance breakdown..."
                                    />
                                )}
                            </div>
                            )}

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
                        min={formData.leave_start_date || undefined}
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
                        <div
                            className={`d-flex align-items-center justify-content-between p-2 px-3 rounded border ${isExceedingUsable
                                ? 'bg-danger-subtle border-danger-subtle text-danger'
                                : 'bg-primary-subtle border-primary-subtle text-primary'
                                }`}
                        >
                            <span className="fs-13 fw-medium d-flex align-items-center gap-2">
                                <IconifyIcon
                                    icon={isExceedingUsable ? 'solar:danger-triangle-bold' : 'solar:calendar-broken'}
                                    className="fs-16"
                                />
                                {/* The per-year ledger above already explains any shortfall. */}
                                {isExceedingUsable ? 'Requested duration cannot be booked' : 'Requested duration'}
                                {previewLeaveDays !== null && (
                                    <span className="fs-12 ms-1 opacity-75">(working days)</span>
                                )}
                            </span>
                            <span className="fs-14 fw-bold">
                                {calculatedDays} {calculatedDays === 1 ? 'Day' : 'Days'}
                            </span>
                        </div>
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
                        <FileAttachmentList
                            files={existingDocs}
                            onRemove={handleRemoveExistingDoc}
                            onPreview={setPreviewSavedDoc}
                            badgeText="Existing"
                            badgeVariant="primary"
                        />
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
                                <FileAttachmentList
                                    files={newDocs}
                                    onRemove={handleRemoveNewFile}
                                    onPreview={setPreviewDoc}
                                    badgeText="New"
                                    badgeVariant="success"
                                    className="mt-2"
                                />
                            )}
                        </Form.Group>
                    </Col>
                )}
            </Row>
        </AppModal>

        <FilePreviewModal
            show={!!previewDoc}
            file={previewDoc}
            onHide={() => setPreviewDoc(null)}
        />

        <LeaveDocumentPreviewModal
            show={Boolean(previewSavedDoc)}
            onHide={() => setPreviewSavedDoc(null)}
            leaveId={record?.id}
            document={previewSavedDoc}
        />
    </>
    );
};

export default EditLeaveModal;
