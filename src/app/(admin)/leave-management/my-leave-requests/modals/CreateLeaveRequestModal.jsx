import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Row, Col, Form, Card, Alert, Collapse } from 'react-bootstrap';
import AppModal from '@/components/ui/AppModal';
import { todayDhaka, inclusiveDayCount } from '@/utils/dhakaDate';
import CompanyFilter from '@/components/ui/CompanyFilter';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import IconifyIcon from '@/components/wrappers/IconifyIcon';
import FileAttachmentList, { FilePreviewModal } from '@/components/ui/FileAttachmentList';
import LeaveBalanceBreakdown from '@/components/leave/LeaveBalanceBreakdown';
import LeaveRequestPreview from '@/components/leave/LeaveRequestPreview';
import { useLeaveRequestPreview } from '@/hooks/useLeaveRequestPreview';
import myLeaveRequestApi from '../utils/myLeaveRequestApi';
import { guideAnchor } from '@/guidance/anchor';

const CreateLeaveRequestModal = ({
    show,
    onHide,
    onSubmit,
    companies = [],
    preselectedCompany = '',
    submitting = false,
    formErrors = {},
    // Seeds both ends of the range when the modal is opened from a date the
    // user has already picked — the workspace calendar does this, so choosing
    // 14 March and clicking "Apply leave" does not then ask for the date again.
    // Empty keeps the original behaviour: an unseeded form.
    preselectedDate = '',
}) => {
    const today = todayDhaka();

    const [formData, setFormData] = useState({
        company: '',
        leave_policy: '',
        leave_start_date: '',
        leave_end_date: '',
        leave_reason: '',
    });

    const [documents, setDocuments] = useState([]);
    const [previewDoc, setPreviewDoc] = useState(null);
    const [policies, setPolicies] = useState([]);
    const [policyLoadError, setPolicyLoadError] = useState('');
    const [loadingPolicies, setLoadingPolicies] = useState(false);
    const [initialLoading, setInitialLoading] = useState(false);
    const [showTerms, setShowTerms] = useState(false);


    // Reset form on open
    useEffect(() => {
        if (show) {
            setFormData({
                company: preselectedCompany || '',
                leave_policy: '',
                leave_start_date: preselectedDate || '',
                leave_end_date: preselectedDate || '',
                leave_reason: '',
            });
            setDocuments([]);
            setShowTerms(false);
            setInitialLoading(true);
        } else {
            setInitialLoading(false);
        }
    }, [show, preselectedCompany, preselectedDate]);

    // Fetch policies when company changes
    const fetchPolicies = useCallback(async (companyId) => {
        if (!companyId) {
            setPolicies([]);
            setInitialLoading(false);
            return;
        }
        setLoadingPolicies(true);
        setPolicyLoadError('');
        try {
            const res = await myLeaveRequestApi.getUtils({ leave: 'true', company_id: companyId });
            const policyResults = res?.leave?.results || res?.leave || [];
            setPolicies(Array.isArray(policyResults) ? policyResults : []);
        } catch (err) {
            console.error('Failed to load leave policies:', err);
            setPolicies([]);
            setPolicyLoadError(err?.message || 'Could not load the leave types. Close this window and try again.');
        } finally {
            setLoadingPolicies(false);
            setInitialLoading(false);
        }
    }, []);

    useEffect(() => {
        if (show && preselectedCompany) {
            fetchPolicies(preselectedCompany);
        }
    }, [show, preselectedCompany, fetchPolicies]);

    // Balance figures for what is currently selected: the policy's own breakdown
    // until both dates exist, then the per-year preview for that exact range.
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
        companyId: formData.company || preselectedCompany,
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
        return policies.find((p) => String(p.id) === String(formData.leave_policy)) || null;
    }, [policies, formData.leave_policy]);

    // Working days from the server once a range exists, since it applies the
    // policy's holiday rules; a calendar diff until then, only to label the range.
    const calculatedDays = useMemo(() => {
        if (previewLeaveDays !== null) return previewLeaveDays;
        if (!formData.leave_start_date || !formData.leave_end_date) return 0;
        return inclusiveDayCount(formData.leave_start_date, formData.leave_end_date);
    }, [previewLeaveDays, formData.leave_start_date, formData.leave_end_date]);

    // The preview is produced by the same evaluator that validates the create
    // call, and it covers every year a cross-year request touches -- so it is the
    // gate, rather than comparing a day count against one year's usable balance.
    const isExceedingUsable = !previewAllowsSubmit;

    // Past date constraint validation
    const isPastDateInvalid =
        !selectedPolicy?.allow_previous_date &&
        formData.leave_start_date &&
        formData.leave_start_date < today;

    // Handle file changes
    const handleFileChange = (e) => {
        if (e.target.files && e.target.files.length > 0) {
            const newFiles = Array.from(e.target.files);
            setDocuments((prev) => [...prev, ...newFiles]);
        }
    };

    const handleRemoveFile = (index) => {
        setDocuments((prev) => prev.filter((_, i) => i !== index));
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

        // If documents are attached and allowed, use FormData; else plain object
        if (selectedPolicy?.allow_document_upload && documents.length > 0) {
            const payload = new FormData();
            payload.append('leave_policy', formData.leave_policy);
            payload.append('leave_start_date', formData.leave_start_date);
            payload.append('leave_end_date', formData.leave_end_date);
            payload.append('leave_reason', formData.leave_reason);
            documents.forEach((file) => {
                payload.append('documents', file);
            });
            onSubmit(payload);
        } else {
            const payload = {
                leave_policy: Number(formData.leave_policy),
                leave_start_date: formData.leave_start_date,
                leave_end_date: formData.leave_end_date,
                leave_reason: formData.leave_reason,
                documents: [],
            };
            onSubmit(payload);
        }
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
                title="Apply for Leave"
                guideId="my-leave-requests.create"
            size="lg"
            loading={initialLoading || (show && policies.length === 0 && loadingPolicies)}
            onSubmit={handleFormSubmit}
            submitLabel="Submit Application"
            submitIcon="solar:plain-2-broken"
            submitting={submitting}
            submitDisabled={isSubmitDisabled}
        >
            <Row className="g-3">
                {/* Company Context */}
                {companies.length > 0 && (
                    <Col md={12}>
                        <CompanyFilter
                            options={companies}
                            value={formData.company}
                            disabled={true}
                            valueKey="id"
                            labelKey="name"
                        />
                    </Col>
                )}

                {/* Leave Policy Selection */}
                <Col {...guideAnchor('my-leave-requests.create.field.leave_policy')} md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold">
                            Leave Type <span className="text-danger">*</span>
                        </Form.Label>
                        <UniversalSearchableDropdown
                            options={policyOptions}
                            value={formData.leave_policy}
                            onChange={(e) => {
                                const val = e.target.value;
                                const next = policies.find((p) => String(p.id) === String(val));
                                setFormData((prev) => {
                                    // Keep a date picked beforehand (e.g. from the workspace
                                    // calendar); only drop it when this policy cannot start
                                    // in the past and the date is.
                                    const startsInPast = !next?.allow_previous_date && prev.leave_start_date && prev.leave_start_date < today;
                                    return {
                                        ...prev,
                                        leave_policy: val,
                                        leave_start_date: startsInPast ? '' : prev.leave_start_date,
                                        leave_end_date: startsInPast ? '' : prev.leave_end_date,
                                    };
                                });
                                setDocuments([]);
                            }}
                            placeholder={loadingPolicies ? 'Loading policies...' : 'Select Leave Policy'}
                            disabled={loadingPolicies}
                            showIcon={false}
                            isInvalid={!!formErrors.leave_policy}
                        />
                        {policyLoadError && (
                            <div className="text-danger mt-1 small fw-semibold">{policyLoadError}</div>
                        )}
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
                    <Col {...guideAnchor('my-leave-requests.create.field.preview')} md={12}>
                        <Card className="border bg-light mb-0 shadow-none">
                            <Card.Body className="p-3">
                                {/* Balance for the dates chosen, per year they fall in */}
                                {preview ? (
                                    <LeaveRequestPreview
                                        preview={preview}
                                        loading={loadingBreakdown}
                                        loadingText="Checking your leave balance for these dates..."
                                        showMeter={false}
                                    />
                                ) : (
                                    <LeaveBalanceBreakdown
                                        breakdown={breakdown}
                                        loading={loadingBreakdown}
                                        loadingText="Fetching your leave balance breakdown..."
                                        showMeter={false}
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
                <Col {...guideAnchor('my-leave-requests.create.field.leave_start_date')} md={6}>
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
                <Col {...guideAnchor('my-leave-requests.create.field.leave_end_date')} md={6}>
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
                    any shortfall, including which year is short, so this only states
                    the duration and whether it is accepted. */}
                {calculatedDays > 0 && (
                    <Col {...guideAnchor('my-leave-requests.create.field.duration')} md={12}>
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
                <Col {...guideAnchor('my-leave-requests.create.field.leave_reason')} md={12}>
                    <Form.Group>
                        <Form.Label className="fw-semibold">
                            Reason for Leave <span className="text-danger">*</span>
                        </Form.Label>
                        <Form.Control
                            as="textarea"
                            rows={3}
                            placeholder={!formData.leave_policy ? "Select a leave type first..." : "Please provide the reason for your leave application..."}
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

                {/* Document Upload (if allowed by policy) */}
                {selectedPolicy?.allow_document_upload && (
                    <Col {...guideAnchor('my-leave-requests.create.field.documents')} md={12}>
                        <Form.Group>
                            <Form.Label className="fw-semibold d-flex align-items-center justify-content-between">
                                <span>Supporting Documents</span>
                                <small className="text-muted">PDF, PNG, JPG (Max 5MB)</small>
                            </Form.Label>
                            <Form.Control
                                type="file"
                                multiple
                                disabled={!formData.leave_policy || loadingBreakdown || hasZeroUsable}
                                onChange={handleFileChange}
                                accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                            />

                            {documents.length > 0 && (
                                <FileAttachmentList
                                    files={documents}
                                    onRemove={handleRemoveFile}
                                    onPreview={setPreviewDoc}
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

export default CreateLeaveRequestModal;
