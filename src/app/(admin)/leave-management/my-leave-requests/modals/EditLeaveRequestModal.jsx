'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Row, Col, Alert, Collapse } from 'react-bootstrap';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFDatePicker,
  RHFTextarea,
  zodResolver,
  IconifyIcon,
} from '@/core';
import FileAttachmentList, { FilePreviewModal } from '@/components/ui/FileAttachmentList';
import LeaveBalanceBreakdown from '@/components/leave/LeaveBalanceBreakdown';
import LeaveRequestPreview from '@/components/leave/LeaveRequestPreview';
import { useLeaveRequestPreview } from '@/hooks/useLeaveRequestPreview';
import { todayDhaka, inclusiveDayCount } from '@/utils/dhakaDate';
import { myLeaveRequestApi } from '../utils/myLeaveRequestApi';
import { editLeaveRequestSchema } from '../config/form.config';

const resolveRecordCompanyId = (record, urlCompanyId) => {
  const candidates = [
    record?.company_id,
    record?.company?.id,
    typeof record?.company === 'string' || typeof record?.company === 'number' ? record.company : null,
    record?.leave_policy?.company_id,
    record?.leave_policy?.company?.id,
    typeof record?.leave_policy?.company === 'string' ||
    typeof record?.leave_policy?.company === 'number'
      ? record.leave_policy.company
      : null,
    urlCompanyId,
  ];
  const found = candidates.find((c) => c !== undefined && c !== null && c !== '');
  return found !== undefined ? String(found) : '';
};

const resolveRecordPolicyId = (record) => {
  const candidates = [
    record?.leave_policy?.id,
    record?.leave_policy_id,
    typeof record?.leave_policy === 'string' || typeof record?.leave_policy === 'number'
      ? record.leave_policy
      : null,
  ];
  const found = candidates.find((c) => c !== undefined && c !== null && c !== '');
  return found !== undefined ? String(found) : '';
};

/**
 * Modern Edit Leave Request Modal.
 * Complies with Mode B (Dedicated Modals via <CrudModal /> + @/core inputs).
 */
export default function EditLeaveRequestModal({
  show,
  onHide,
  onSubmit,
  record,
  submitting = false,
  guideId = 'my-leave-requests/detail.edit',
}) {
  const today = todayDhaka();
  const searchParams = useSearchParams();
  const urlCompanyId = searchParams?.get('company_id') || searchParams?.get('company') || '';
  const resolvedCompanyId = resolveRecordCompanyId(record, urlCompanyId);

  const form = useForm({
    resolver: zodResolver(editLeaveRequestSchema),
    defaultValues: {
      company: resolvedCompanyId,
      leave_policy: '',
      leave_start_date: '',
      leave_end_date: '',
      leave_reason: '',
    },
  });

  const { reset, watch, setValue } = form;
  const watchedPolicy = watch('leave_policy');
  const watchedStartDate = watch('leave_start_date');
  const watchedEndDate = watch('leave_end_date');

  const [existingDocs, setExistingDocs] = useState([]);
  const [removedDocs, setRemovedDocs] = useState([]);
  const [newDocs, setNewDocs] = useState([]);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [policies, setPolicies] = useState([]);
  const [policyLoadError, setPolicyLoadError] = useState('');
  const [loadingPolicies, setLoadingPolicies] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const policyRequestIdRef = useRef(0);
  const fileInputRef = useRef(null);

  // Fetch policies on open (scoped by company_id when available)
  const fetchPolicies = useCallback(async (companyId) => {
    const requestId = ++policyRequestIdRef.current;
    setLoadingPolicies(true);
    setPolicyLoadError('');
    try {
      const res = await myLeaveRequestApi.getUtils({
        leave: 'true',
        ...(companyId ? { company_id: companyId } : {}),
      });
      if (policyRequestIdRef.current !== requestId) return;
      const policyResults = res?.leave?.results || res?.leave || [];
      setPolicies(Array.isArray(policyResults) ? policyResults : []);
    } catch (err) {
      if (policyRequestIdRef.current !== requestId) return;
      setPolicies([]);
      setPolicyLoadError(err?.message || 'Could not load leave policies.');
    } finally {
      if (policyRequestIdRef.current === requestId) {
        setLoadingPolicies(false);
      }
    }
  }, []);

  useEffect(() => {
    if (show && record) {
      reset({
        company: resolvedCompanyId,
        leave_policy: resolveRecordPolicyId(record),
        leave_start_date: record?.leave_start_date || '',
        leave_end_date: record?.leave_end_date || '',
        leave_reason: record?.leave_reason || '',
      });
      setExistingDocs(Array.isArray(record?.documents) ? record.documents : []);
      setRemovedDocs([]);
      setNewDocs([]);
      setShowTerms(false);
      setPreviewDoc(null);
      fetchPolicies(resolvedCompanyId);
    } else if (!show) {
      policyRequestIdRef.current += 1;
      setPreviewDoc(null);
    }
    return () => {
      policyRequestIdRef.current += 1;
    };
  }, [show, record, resolvedCompanyId, reset, fetchPolicies]);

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
    companyId: resolvedCompanyId,
    startDate: watchedStartDate,
    endDate: watchedEndDate,
    leaveRequestId: record?.id,
  });

  const selectedPolicy = useMemo(() => {
    if (!watchedPolicy) return null;
    const matched = policies.find((p) => String(p.id) === String(watchedPolicy));
    if (matched) return matched;
    if (
      record?.leave_policy &&
      typeof record.leave_policy === 'object' &&
      String(record.leave_policy.id) === String(watchedPolicy)
    ) {
      return record.leave_policy;
    }
    return null;
  }, [policies, watchedPolicy, record?.leave_policy]);

  const policyOptions = useMemo(() => {
    const list = policies.map((p) => ({
      value: String(p.id),
      label: p.leave_type || p.name || `Policy #${p.id}`,
    }));
    const currentId = resolveRecordPolicyId(record);
    if (
      currentId &&
      !list.some((opt) => opt.value === currentId) &&
      record?.leave_policy?.leave_type
    ) {
      list.unshift({ value: currentId, label: record.leave_policy.leave_type });
    }
    return list;
  }, [policies, record]);

  const calculatedDays = useMemo(() => {
    if (previewLeaveDays !== null) return previewLeaveDays;
    if (!watchedStartDate || !watchedEndDate) return 0;
    return inclusiveDayCount(watchedStartDate, watchedEndDate);
  }, [previewLeaveDays, watchedStartDate, watchedEndDate]);

  const isExceedingUsable = !previewAllowsSubmit;

  // Allow editing existing pending requests when start date is unchanged from original record
  const isPastDateInvalid = Boolean(
    selectedPolicy &&
      !selectedPolicy.allow_previous_date &&
      watchedStartDate &&
      watchedStartDate < today &&
      watchedStartDate !== record?.leave_start_date
  );

  const isMissingRequiredDocs = Boolean(
    selectedPolicy?.allow_document_upload &&
      selectedPolicy?.is_document_mandatory &&
      existingDocs.length + newDocs.length === 0
  );

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      setNewDocs((prev) => [...prev, ...newFiles]);
    }
    e.target.value = '';
  };

  const handleRemoveNewFile = (index) => {
    setNewDocs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRemoveExistingFile = (index) => {
    const doc = existingDocs[index];
    const docId = typeof doc === 'object' && doc !== null ? (doc.id ?? doc.document_id) : doc;
    if (docId !== undefined && docId !== null) {
      setRemovedDocs((prev) => (prev.includes(docId) ? prev : [...prev, docId]));
    }
    setExistingDocs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleFormSubmit = (values) => {
    if (isExceedingUsable || hasZeroUsable || isPastDateInvalid || isMissingRequiredDocs) {
      return;
    }

    const trimmedReason = String(values.leave_reason || '').trim();
    const cleanRemovedDocs = removedDocs.map((docId) => Number(docId) || docId);

    if (newDocs.length > 0) {
      const payload = new FormData();
      payload.append('leave_policy', values.leave_policy);
      payload.append('leave_start_date', values.leave_start_date);
      payload.append('leave_end_date', values.leave_end_date);
      payload.append('leave_reason', trimmedReason);

      cleanRemovedDocs.forEach((docId) => {
        payload.append('removed_docs', docId);
      });

      newDocs.forEach((file) => {
        payload.append('documents', file);
      });

      onSubmit?.(payload, form);
    } else {
      const payload = {
        leave_policy: Number(values.leave_policy),
        leave_start_date: values.leave_start_date,
        leave_end_date: values.leave_end_date,
        leave_reason: trimmedReason,
        ...(cleanRemovedDocs.length > 0 ? { removed_docs: cleanRemovedDocs } : {}),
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
        title={`Edit Leave Request #${record?.id || ''}`}
        size="lg"
        form={form}
        onSubmit={handleFormSubmit}
        submitting={submitting}
        submitLabel="Update Request"
        submitDisabled={isSubmitDisabled}
        guideId={guideId}
      >
        <Row className="g-3">
          {/* Autonomous Immutable Company Banner in Edit Mode */}
          <RHFCompanyField
            name="company"
            record={record}
            isEdit={true}
            utilsApi={myLeaveRequestApi.getUtils}
          />

          {/* Leave Policy Selection */}
          <Col md={12}>
            <RHFDropdown
              name="leave_policy"
              type="leave_policy"
              label="Leave Policy"
              companyId={resolvedCompanyId}
              requiresCompany={Boolean(resolvedCompanyId)}
              options={policyOptions.length > 0 ? policyOptions : undefined}
              utilsApi={myLeaveRequestApi.getUtils}
              disabled={loadingPolicies}
              required
            />
            {policyLoadError && (
              <Alert variant="danger" className="py-1 px-2 mt-1 mb-0 fs-12">
                {policyLoadError}
              </Alert>
            )}
          </Col>

          {/* Date Range Selectors */}
          <Col md={6}>
            <RHFDatePicker
              name="leave_start_date"
              label="Start Date"
              disabled={!watchedPolicy || loadingBreakdown || hasZeroUsable}
              onChange={(newStart) => {
                if (newStart && watchedEndDate && watchedEndDate < newStart) {
                  setValue('leave_end_date', newStart, { shouldValidate: true });
                }
              }}
              required
            />
          </Col>

          <Col md={6}>
            <RHFDatePicker
              name="leave_end_date"
              label="End Date"
              min={watchedStartDate || undefined}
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
                      <span className="badge bg-primary-subtle text-primary fs-12">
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
            <Col md={12}>
              {watchedStartDate && watchedEndDate && preview ? (
                <LeaveRequestPreview preview={preview} loading={loadingBreakdown} />
              ) : (
                <LeaveBalanceBreakdown breakdown={breakdown} loading={loadingBreakdown} />
              )}
              {hasZeroUsable && !loadingBreakdown && (
                <Alert variant="danger" className="py-2 px-3 mt-2 mb-0 fs-12">
                  <IconifyIcon icon="solar:danger-triangle-broken" className="me-1 fs-15 align-middle" />
                  You currently have <strong>0 usable leave days</strong> available for this policy.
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
          <Col md={12}>
            <RHFTextarea
              name="leave_reason"
              label="Reason for Leave"
              rows={3}
              disabled={!watchedPolicy || loadingBreakdown || hasZeroUsable}
              required
            />
          </Col>

          {/* Supporting Documents (Existing & New) */}
          {selectedPolicy?.allow_document_upload && (
            <Col md={12}>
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

                {existingDocs.length > 0 && (
                  <div className="mb-2">
                    <div className="text-muted fs-11 fw-medium mb-1">Attached Documents:</div>
                    <FileAttachmentList
                      files={existingDocs}
                      onRemove={handleRemoveExistingFile}
                      onPreview={setPreviewDoc}
                    />
                  </div>
                )}

                {newDocs.length > 0 && (
                  <div>
                    <div className="text-muted fs-11 fw-medium mb-1">New Files to Upload:</div>
                    <FileAttachmentList
                      files={newDocs}
                      onRemove={handleRemoveNewFile}
                      onPreview={setPreviewDoc}
                    />
                  </div>
                )}

                {existingDocs.length === 0 && newDocs.length === 0 && (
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
