'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Row, Col, Alert, Collapse } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFDatePicker,
  RHFTextarea,
  zodResolver,
  IconifyIcon,
  applyServerErrors,
} from '@/core';
import FileAttachmentList, { FilePreviewModal } from '@/components/ui/FileAttachmentList';
import LeaveBalanceBreakdown from '@/components/leave/LeaveBalanceBreakdown';
import LeaveRequestPreview from '@/components/leave/LeaveRequestPreview';
import { useLeaveRequestPreview } from '@/hooks/useLeaveRequestPreview';
import { todayDhaka, inclusiveDayCount } from '@/utils/dhakaDate';
import { myLeaveRequestApi } from '../utils/myLeaveRequestApi';
import { myLeaveRequestSchema } from '../config/form.config';
import { guideAnchor } from '@/guidance/anchor';

/**
 * Modern Create Leave Request Modal.
 * Complies with Mode B (Dedicated Modals via <CrudModal /> + @/core inputs)
 * and the Autonomous Company Protocol, while staying backward-compatible with MyWorkspaceTab.
 */
export default function CreateLeaveRequestModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  companies = null,
  preselectedDate = '',
  preselectedCompany = '',
  formErrors = null,
  guideId = 'my-leave-requests.create',
}) {
  const today = todayDhaka();

  const form = useForm({
    resolver: zodResolver(myLeaveRequestSchema),
    defaultValues: {
      company: preselectedCompany ? String(preselectedCompany) : '',
      leave_policy: '',
      leave_start_date: preselectedDate || '',
      leave_end_date: preselectedDate || '',
      leave_reason: '',
    },
  });

  const { reset, watch, setValue, setError } = form;
  const watchedCompany = watch('company');
  const watchedPolicy = watch('leave_policy');
  const watchedStartDate = watch('leave_start_date');
  const watchedEndDate = watch('leave_end_date');

  const [documents, setDocuments] = useState([]);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [policies, setPolicies] = useState([]);
  const [policyLoadError, setPolicyLoadError] = useState('');
  const [loadingPolicies, setLoadingPolicies] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const policyRequestIdRef = useRef(0);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (show) {
      reset({
        company: preselectedCompany ? String(preselectedCompany) : '',
        leave_policy: '',
        leave_start_date: preselectedDate || '',
        leave_end_date: preselectedDate || '',
        leave_reason: '',
      });
      setDocuments([]);
      setShowTerms(false);
      setPreviewDoc(null);
    } else {
      setPreviewDoc(null);
    }
  }, [show, preselectedDate, preselectedCompany, reset]);

  // Support external callers (e.g. MyWorkspaceTab) passing parsed server errors via formErrors prop
  useEffect(() => {
    if (show && formErrors && typeof formErrors === 'object' && Object.keys(formErrors).length > 0) {
      applyServerErrors(formErrors, setError);
    }
  }, [show, formErrors, setError]);

  // Fetch policy metadata (terms, allow_previous_date, allow_document_upload, is_document_mandatory)
  const fetchPolicies = useCallback(async (companyId) => {
    const requestId = ++policyRequestIdRef.current;
    if (!companyId) {
      setPolicies([]);
      setPolicyLoadError('');
      setLoadingPolicies(false);
      return;
    }
    setLoadingPolicies(true);
    setPolicyLoadError('');
    try {
      const res = await myLeaveRequestApi.getUtils({ leave: 'true', company_id: companyId });
      if (policyRequestIdRef.current !== requestId) return;
      const policyResults = res?.leave?.results || res?.leave || [];
      setPolicies(Array.isArray(policyResults) ? policyResults : []);
    } catch (err) {
      if (policyRequestIdRef.current !== requestId) return;
      setPolicies([]);
      setPolicyLoadError(err?.message || 'Could not load leave types.');
    } finally {
      if (policyRequestIdRef.current === requestId) {
        setLoadingPolicies(false);
      }
    }
  }, []);

  useEffect(() => {
    if (show && watchedCompany) {
      fetchPolicies(watchedCompany);
      setValue('leave_policy', '');
      setDocuments([]);
    } else {
      policyRequestIdRef.current += 1;
      setPolicies([]);
      setPolicyLoadError('');
      setLoadingPolicies(false);
    }
    return () => {
      policyRequestIdRef.current += 1;
    };
  }, [show, watchedCompany, fetchPolicies, setValue]);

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
    policyId: watchedPolicy,
    startDate: watchedStartDate,
    endDate: watchedEndDate,
    companyId: watchedCompany,
  });

  const selectedPolicy = useMemo(() => {
    if (!watchedPolicy) return null;
    return policies.find((p) => String(p.id) === String(watchedPolicy)) || null;
  }, [policies, watchedPolicy]);

  const calculatedDays = useMemo(() => {
    if (previewLeaveDays !== null) return previewLeaveDays;
    if (!watchedStartDate || !watchedEndDate) return 0;
    return inclusiveDayCount(watchedStartDate, watchedEndDate);
  }, [previewLeaveDays, watchedStartDate, watchedEndDate]);

  const isExceedingUsable = !previewAllowsSubmit;
  const isPastDateInvalid = Boolean(
    selectedPolicy &&
      !selectedPolicy.allow_previous_date &&
      watchedStartDate &&
      watchedStartDate < today
  );
  const isMissingRequiredDocs = Boolean(
    selectedPolicy?.allow_document_upload &&
      selectedPolicy?.is_document_mandatory &&
      documents.length === 0
  );

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      setDocuments((prev) => [...prev, ...newFiles]);
    }
    e.target.value = '';
  };

  const handleRemoveFile = (index) => {
    setDocuments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleFormSubmit = (values) => {
    if (isExceedingUsable || hasZeroUsable || isPastDateInvalid || isMissingRequiredDocs) {
      return;
    }

    const trimmedReason = String(values.leave_reason || '').trim();
    if (selectedPolicy?.allow_document_upload && documents.length > 0) {
      const payload = new FormData();
      payload.append('company', values.company);
      payload.append('leave_policy', values.leave_policy);
      payload.append('leave_start_date', values.leave_start_date);
      payload.append('leave_end_date', values.leave_end_date);
      payload.append('leave_reason', trimmedReason);
      documents.forEach((file) => {
        payload.append('documents', file);
      });
      onSubmit?.(payload, form);
    } else {
      const payload = {
        company: Number(values.company),
        leave_policy: Number(values.leave_policy),
        leave_start_date: values.leave_start_date,
        leave_end_date: values.leave_end_date,
        leave_reason: trimmedReason,
        documents: [],
      };
      onSubmit?.(payload, form);
    }
  };

  const isSubmitDisabled =
    submitting ||
    !watchedPolicy ||
    !watchedStartDate ||
    !watchedEndDate ||
    isExceedingUsable ||
    hasZeroUsable ||
    isPastDateInvalid ||
    isMissingRequiredDocs;

  return (
    <>
      <CrudModal
        show={show && !previewDoc}
        onHide={onHide}
        title="Apply for Leave"
        size="lg"
        form={form}
        onSubmit={handleFormSubmit}
        submitting={submitting}
        submitLabel="Submit Application"
        submitDisabled={isSubmitDisabled}
        guideId={guideId}
      >
        <Row className="g-3">
          {/* Autonomous Company Field */}
          <RHFCompanyField
            name="company"
            label="Company"
            companies={Array.isArray(companies) && companies.length > 0 ? companies : undefined}
            utilsApi={myLeaveRequestApi.getUtils}
            resetFieldsOnChange={['leave_policy']}
            required
          />

          {/* Leave Policy Selection */}
          <Col md={12} {...guideAnchor('my-leave-requests.create.field.leave_policy')}>
            <RHFDropdown
              name="leave_policy"
              type="leave_policy"
              label="Leave Policy"
              companyId={watchedCompany}
              utilsApi={myLeaveRequestApi.getUtils}
              disabled={!watchedCompany || loadingPolicies}
              onValueChange={() => {
                setDocuments([]);
                setShowTerms(false);
              }}
              required
            />
            {policyLoadError && (
              <Alert variant="danger" className="py-1 px-2 mt-1 mb-0 fs-12">
                {policyLoadError}
              </Alert>
            )}
          </Col>

          {/* Date Range Selectors */}
          <Col md={6} {...guideAnchor('my-leave-requests.create.field.leave_start_date')}>
            <RHFDatePicker
              name="leave_start_date"
              label="Start Date"
              min={selectedPolicy && !selectedPolicy.allow_previous_date ? today : undefined}
              disabled={!watchedPolicy || loadingBreakdown || hasZeroUsable}
              onChange={(newStart) => {
                if (newStart && watchedEndDate && watchedEndDate < newStart) {
                  setValue('leave_end_date', newStart, { shouldValidate: true });
                }
              }}
              required
            />
          </Col>

          <Col md={6} {...guideAnchor('my-leave-requests.create.field.leave_end_date')}>
            <RHFDatePicker
              name="leave_end_date"
              label="End Date"
              min={watchedStartDate || (selectedPolicy && !selectedPolicy.allow_previous_date ? today : undefined)}
              disabled={!watchedPolicy || !watchedStartDate || loadingBreakdown || hasZeroUsable}
              required
            />
          </Col>

          {/* Policy Information & Balance Preview Strip */}
          {selectedPolicy && (
            <Col md={12}>
              <div className="p-2.5 rounded border bg-body-tertiary">
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                  <div className="d-flex align-items-center gap-2">
                    <span className="fw-semibold text-body fs-13">
                      {selectedPolicy.leave_type}
                    </span>
                    {calculatedDays > 0 && (
                      <span
                        className="badge bg-primary-subtle text-primary fs-12"
                        {...guideAnchor('my-leave-requests.create.field.duration')}
                      >
                        {calculatedDays} {calculatedDays === 1 ? 'day' : 'days'}
                      </span>
                    )}
                  </div>

                  {selectedPolicy.terms_and_conditions && (
                    <button
                      type="button"
                      className="btn btn-link p-0 text-decoration-none fs-12 text-primary"
                      onClick={() => setShowTerms(!showTerms)}
                    >
                      {showTerms ? 'Hide terms' : 'View terms & guidelines'}
                    </button>
                  )}
                </div>

                <Collapse in={showTerms}>
                  <div className="mt-2 pt-2 border-top fs-12 text-muted" style={{ whiteSpace: 'pre-line' }}>
                    {selectedPolicy.terms_and_conditions}
                  </div>
                </Collapse>
              </div>
            </Col>
          )}

          {/* Balance Breakdown & Cross-Year Preview */}
          {watchedPolicy && (
            <Col md={12} {...guideAnchor('my-leave-requests.create.field.preview')}>
              {watchedStartDate && watchedEndDate && preview ? (
                <LeaveRequestPreview preview={preview} loading={loadingBreakdown} />
              ) : (
                <LeaveBalanceBreakdown breakdown={breakdown} loading={loadingBreakdown} />
              )}
              {hasZeroUsable && !loadingBreakdown && (
                <Alert variant="danger" className="py-2 px-3 mt-2 mb-0 fs-12">
                  <IconifyIcon icon="solar:danger-triangle-broken" className="me-1 fs-15 align-middle" />
                  You currently have <strong>0 usable leave days</strong> available for this policy
                  {breakdown?.pending_leave_days ? ` (${breakdown.pending_leave_days} days pending approval)` : ''}.
                </Alert>
              )}
            </Col>
          )}

          {/* Past Date Constraint Error */}
          {isPastDateInvalid && (
            <Col md={12}>
              <Alert variant="danger" className="py-2 px-3 mb-0 fs-13">
                <IconifyIcon icon="solar:danger-circle-broken" className="me-1 fs-15 align-middle" />
                This policy does not permit leave requests for past dates.
              </Alert>
            </Col>
          )}

          {/* Statement / Reason */}
          <Col md={12} {...guideAnchor('my-leave-requests.create.field.leave_reason')}>
            <RHFTextarea
              name="leave_reason"
              label="Reason for Leave"
              placeholder="State the reason or purpose of your leave..."
              rows={3}
              disabled={!watchedPolicy || loadingBreakdown || hasZeroUsable}
              required
            />
          </Col>

          {/* Supporting Documents (conditional on policy) */}
          {selectedPolicy?.allow_document_upload && (
            <Col md={12} {...guideAnchor('my-leave-requests.create.field.documents')}>
              <div className="border rounded p-3">
                <div className="d-flex align-items-center justify-content-between mb-2">
                  <label className="form-label fw-semibold mb-0 fs-13">
                    Supporting Documents
                    {selectedPolicy.is_document_mandatory && (
                      <span className="text-danger ms-1">*</span>
                    )}
                  </label>
                  <button
                    type="button"
                    className="btn btn-sm btn-soft-primary mb-0"
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <IconifyIcon icon="solar:upload-track-2-broken" className="me-1" />
                    Attach Files
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    className="visually-hidden"
                    tabIndex={-1}
                    aria-hidden="true"
                    multiple
                    onChange={handleFileChange}
                    accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                  />
                </div>

                {isMissingRequiredDocs && (
                  <div className="text-danger mb-2 small fw-semibold">
                    Supporting document is required for this leave policy.
                  </div>
                )}

                {documents.length > 0 ? (
                  <FileAttachmentList
                    files={documents}
                    onRemove={handleRemoveFile}
                    onPreview={setPreviewDoc}
                  />
                ) : (
                  <div className="text-center py-2 text-muted fs-12 bg-body-tertiary rounded">
                    No documents attached.
                  </div>
                )}
              </div>
            </Col>
          )}
        </Row>
      </CrudModal>

      {/* Lightbox / File Preview Modal */}
      {previewDoc && (
        <FilePreviewModal
          show={Boolean(previewDoc)}
          onHide={() => setPreviewDoc(null)}
          file={previewDoc}
        />
      )}
    </>
  );
}
