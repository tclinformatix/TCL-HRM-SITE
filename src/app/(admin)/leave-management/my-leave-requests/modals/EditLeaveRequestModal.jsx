import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Row, Col, Form, Card, Alert, Collapse } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import FileAttachmentList, { FilePreviewModal } from '@/components/ui/FileAttachmentList';
import LeaveBalanceBreakdown from '@/components/leave/LeaveBalanceBreakdown';
import LeaveRequestPreview from '@/components/leave/LeaveRequestPreview';
import { useLeaveRequestPreview } from '@/hooks/useLeaveRequestPreview';
import myLeaveRequestApi from '../utils/myLeaveRequestApi';

const EditLeaveRequestModal = ({
    show,
    onHide,
    onSubmit,
    record,
    submitting = false,
    formErrors = {},
}) => {
    const today = new Date().toISOString().split('T')[0];

    const [formData, setFormData] = useState({
        leave_policy: '',
        leave_start_date: '',
        leave_end_date: '',
        leave_reason: '',
    });

    const [existingDocs, setExistingDocs] = useState([]);
    const [removedDocs, setRemovedDocs] = useState([]);
    const [newDocs, setNewDocs] = useState([]);
    const [previewDoc, setPreviewDoc] = useState(null);

    const [policies, setPolicies] = useState([]);
    const [loadingPolicies, setLoadingPolicies] = useState(false);
    const [initialLoading, setInitialLoading] = useState(false);
    const [showTerms, setShowTerms] = useState(false);


    // Fetch policies on open
    const fetchPolicies = useCallback(async () => {
        setLoadingPolicies(true);
        try {
            const res = await myLeaveRequestApi.getUtils({ leave: 'true' });
            const policyResults = res?.leave?.results || res?.leave || [];
            setPolicies(Array.isArray(policyResults) ? policyResults : []);
        } catch (err) {
            console.error('Failed to load leave policies:', err);
            setPolicies([]);
        } finally {
            setLoadingPolicies(false);
            setInitialLoading(false);
        }
    }, []);

    // Reset and initialize form when record changes or modal opens
    useEffect(() => {
        if (show && record) {
            setFormData({
                leave_policy: record?.leave_policy?.id ? String(record.leave_policy.id) : (record?.leave_policy ? String(record.leave_policy) : ''),
                leave_start_date: record?.leave_start_date || '',
                leave_end_date: record?.leave_end_date || '',
                leave_reason: record?.leave_reason || '',
            });
            setExistingDocs(Array.isArray(record?.documents) ? record.documents : []);
            setRemovedDocs([]);
            setNewDocs([]);
            setShowTerms(false);
            setInitialLoading(true);
            fetchPolicies();
        } else {
            setInitialLoading(false);
        }
    }, [show, record, fetchPolicies]);

    // Passing the request's own id lets the server drop its days from the pending
    // totals, so an edit is not blocked by the very request being edited. That
    // replaces the old client-side add-back, which could only guess at one year.
    const {
        breakdown,
        preview,
        loading: loadingBreakdown,
        hasZeroUsable,
        canSubmit: previewAllowsSubmit,
        leaveDays: previewLeaveDays,
    } = useLeaveRequestPreview({
        show,
        api: myLeaveRequestApi,
        policyId: formData.leave_policy,
        startDate: formData.leave_start_date,
        endDate: formData.leave_end_date,
        leaveRequestId: record?.id,
    });

    // Options for UniversalSearchableDropdown
    const policyOptions = useMemo(() => {
        return policies.map((p) => ({
            value: String(p.id),
            label: p.leave_type,
            ...p,
        }));
    }, [policies]);

    // Selected policy object
    const selectedPolicy = useMemo(() => {
        if (!formData.leave_policy) return null;
        return policies.find((p) => String(p.id) === String(formData.leave_policy)) || record?.leave_policy || null;
    }, [policies, formData.leave_policy, record?.leave_policy]);

    // Working days from the server once a range exists; a calendar diff until then.
    const calculatedDays = useMemo(() => {
        if (previewLeaveDays !== null) return previewLeaveDays;
        if (!formData.leave_start_date || !formData.leave_end_date) return 0;
        const start = new Date(formData.leave_start_date);
        const end = new Date(formData.leave_end_date);
        if (end < start) return 0;
        const diffTime = Math.abs(end - start);
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    }, [previewLeaveDays, formData.leave_start_date, formData.leave_end_date]);

    // Server verdict, covering every year a cross-year request touches.
    const isExceedingUsable = !previewAllowsSubmit;

    // Past date constraint validation
    const isPastDateInvalid =
        !selectedPolicy?.allow_previous_date &&
        formData.leave_start_date &&
        formData.leave_start_date < today &&
        formData.leave_start_date !== record?.leave_start_date;

    // Handle new file attachments
    const handleNewFileChange = (e) => {
        if (e.target.files && e.target.files.length > 0) {
            const files = Array.from(e.target.files);
            setNewDocs((prev) => [...prev, ...files]);
        }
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

    const handleRemoveNewFile = (index) => {
        setNewDocs((prev) => prev.filter((_, i) => i !== index));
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

        if (
            !formData.leave_policy ||
            !formData.leave_start_date ||
            !formData.leave_end_date ||
            !formData.leave_reason.trim() ||
            isExceedingUsable ||
            hasZeroUsable ||
            isPastDateInvalid
        ) {
            return;
        }

        // Prepare removed document IDs
        const cleanRemovedDocs = removedDocs.map((docId) => Number(docId) || docId);

        if (newDocs.length === 0) {
            // No new binary files, send structured JSON payload with removed_docs list
            const jsonPayload = {
                leave_policy: Number(formData.leave_policy) || formData.leave_policy,
                leave_start_date: formData.leave_start_date,
                leave_end_date: formData.leave_end_date,
                leave_reason: formData.leave_reason,
                removed_docs: cleanRemovedDocs,
            };
            onSubmit(record?.id, jsonPayload);
            return;
        }

        // New files present, build FormData with removed_docs list
        const payload = new FormData();
        payload.append('leave_policy', formData.leave_policy);
        payload.append('leave_start_date', formData.leave_start_date);
        payload.append('leave_end_date', formData.leave_end_date);
        payload.append('leave_reason', formData.leave_reason);

        // Append removed_docs list
        cleanRemovedDocs.forEach((docId) => {
            payload.append('removed_docs', docId);
        });

        // Append newly attached documents
        newDocs.forEach((file) => {
            payload.append('documents', file);
        });

        onSubmit(record?.id, payload);
    };

    const isSubmitDisabled =
        submitting ||
        !formData.leave_policy ||
        !formData.leave_start_date ||
        !formData.leave_end_date ||
        !formData.leave_reason.trim() ||
        isExceedingUsable ||
        hasZeroUsable ||
        isPastDateInvalid ||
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
            loading={initialLoading || (show && policies.length === 0 && loadingPolicies)}
            onSubmit={handleFormSubmit}
            submitLabel="Save Changes"
            submitIcon="solar:diskette-broken"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Row className="g-3">
                {/* Leave Policy Selection */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold">
                            Leave Type <span className="text-danger">*</span>
                        </Form.Label>
                        <UniversalSearchableDropdown
                            options={policyOptions}
                            value={formData.leave_policy}
                            onChange={(e) => {
                                const val = e.target.value;
                                setFormData((prev) => ({
                                    ...prev,
                                    leave_policy: val,
                                }));
                            }}
                            placeholder={loadingPolicies ? 'Loading policies...' : 'Select Leave Policy'}
                            disabled={loadingPolicies}
                            showIcon={false}
                            isInvalid={!!formErrors.leave_policy}
                        />
                        {formErrors.leave_policy && (
                            <div className="text-danger mt-1 small fw-semibold">
                                {Array.isArray(formErrors.leave_policy)
                                    ? formErrors.leave_policy.join(', ')
                                    : formErrors.leave_policy}
                            </div>
                        )}
                    </Form.Group>
                </Col>

                {/* Policy Details & Balance Breakdown Preview */}
                {selectedPolicy && (
                    <Col md={12}>
                        <Card className="border bg-light mb-0 shadow-none">
                            <Card.Body className="p-3">
                                {/* Balance for the dates chosen, per year they fall in */}
                                {preview ? (
                                    <LeaveRequestPreview
                                        preview={preview}
                                        loading={loadingBreakdown}
                                        loadingText="Checking your leave balance for these dates..."
                                    />
                                ) : (
                                    <LeaveBalanceBreakdown
                                        breakdown={breakdown}
                                        loading={loadingBreakdown}
                                        loadingText="Fetching your leave balance breakdown..."
                                    />
                                )}

                                {/* Optional Policy Terms Toggle */}
                                {selectedPolicy.terms_and_conditions && (
                                    <div className="d-flex justify-content-end mt-2 pt-1">
                                        <button
                                            type="button"
                                            className="btn btn-link btn-sm p-0 text-primary text-decoration-none d-flex align-items-center gap-1 fs-12 fw-medium"
                                            onClick={() => setShowTerms((prev) => !prev)}
                                            style={{ transition: 'color 0.15s ease' }}
                                        >
                                            <IconifyIcon
                                                icon="solar:alt-arrow-down-broken"
                                                className="fs-14"
                                                style={{
                                                    transform: showTerms ? 'rotate(180deg)' : 'rotate(0deg)',
                                                    transition: 'transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                                                }}
                                            />
                                            {showTerms ? 'Hide Policy Terms' : 'View Policy Terms'}
                                        </button>
                                    </div>
                                )}

                                {hasZeroUsable && !loadingBreakdown && (
                                    <Alert variant="danger" className="py-2 px-3 mt-2 mb-0 fs-12 border-0 bg-danger-subtle text-danger d-flex align-items-center gap-2">
                                        <IconifyIcon icon="solar:danger-triangle-broken" className="fs-16 flex-shrink-0" />
                                        <span>
                                            You currently have <strong>0 usable leave days</strong> available for this leave policy ({breakdown.pending_leave_days || 0} days are pending approval).
                                        </span>
                                    </Alert>
                                )}

                                <Collapse in={showTerms}>
                                    <div>
                                        {selectedPolicy.terms_and_conditions && (
                                            <div className="mt-2 pt-2 border-top fs-12 text-muted" style={{ whiteSpace: 'pre-line' }}>
                                                {selectedPolicy.terms_and_conditions}
                                            </div>
                                        )}
                                    </div>
                                </Collapse>
                            </Card.Body>
                        </Card>
                    </Col>
                )}

                {/* Start Date */}
                <Col md={6}>
                    <UniversalDatePicker
                        label="Start Date"
                        required
                        value={formData.leave_start_date}
                        min={selectedPolicy?.allow_previous_date ? undefined : today}
                        disabled={!formData.leave_policy || loadingBreakdown || hasZeroUsable}
                        onChange={(e) => {
                            const newStart = e.target.value;
                            setFormData((prev) => ({
                                ...prev,
                                leave_start_date: newStart,
                                leave_end_date: prev.leave_end_date && prev.leave_end_date < newStart ? newStart : prev.leave_end_date,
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
                        min={formData.leave_start_date || (selectedPolicy?.allow_previous_date ? undefined : today)}
                        disabled={!formData.leave_policy || !formData.leave_start_date || loadingBreakdown || hasZeroUsable}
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

                {/* Live Duration Metric. The per-year ledger above already explains
                    any shortfall, including which year is short. */}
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

                {/* Reason */}
                <Col md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold">
                            Reason for Leave <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            placeholder="Please provide the reason for your leave application..."
                            value={formData.leave_reason}
                            disabled={!formData.leave_policy || loadingBreakdown || hasZeroUsable}
                            onChange={(e) => setFormData((prev) => ({ ...prev, leave_reason: e.target.value }))}
                            isInvalid={!!formErrors.leave_reason}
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

                {/* Existing Documents with Remove Action */}
                {existingDocs.length > 0 && (
                    <Col md={12}>
                        <Form.Label className="fw-semibold">Existing Attached Documents</Form.Label>
                        <FileAttachmentList
                            files={existingDocs}
                            onRemove={handleRemoveExistingDoc}
                            onPreview={setPreviewDoc}
                            badgeText="Existing"
                            badgeVariant="primary"
                        />
                    </Col>
                )}

                {/* Removed Documents Indicator */}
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

                {/* New Document Upload (if allowed by policy) */}
                {selectedPolicy?.allow_document_upload && (
                    <Col md={12}>
                        <Form.Group>
                            <Form.Label className="fw-semibold d-flex align-items-center justify-content-between">
                                <span>Upload New Supporting Documents</span>
                                <small className="text-muted">PDF, PNG, JPG (Max 5MB)</small>
                            </Form.Label>
                            <Form.Control
                                type="file"
                                multiple
                                disabled={!formData.leave_policy || loadingBreakdown || hasZeroUsable}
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
    </>
    );
};

export default EditLeaveRequestModal;
