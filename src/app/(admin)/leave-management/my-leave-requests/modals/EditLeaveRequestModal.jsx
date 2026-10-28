'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
} from '@/core';
import FileAttachmentList, { FilePreviewModal } from '@/components/ui/FileAttachmentList';
import LeaveBalanceBreakdown from '@/components/leave/LeaveBalanceBreakdown';
import LeaveRequestPreview from '@/components/leave/LeaveRequestPreview';
import { useLeaveRequestPreview } from '@/hooks/useLeaveRequestPreview';
import { todayDhaka, inclusiveDayCount } from '@/utils/dhakaDate';
import { myLeaveRequestApi } from '../utils/myLeaveRequestApi';
import { editLeaveRequestSchema } from '../config/form.config';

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
}) {
  const today = todayDhaka();

  const form = useForm({
    resolver: zodResolver(editLeaveRequestSchema),
    defaultValues: {
      leave_policy: '',
      leave_start_date: '',
      leave_end_date: '',
      leave_reason: '',
    },
  });

  const { reset, watch } = form;
  const watchedPolicy = watch('leave_policy');
  const watchedStartDate = watch('leave_start_date');
  const watchedEndDate = watch('leave_end_date');

  const [existingDocs, setExistingDocs] = useState([]);
  const [removedDocs, setRemovedDocs] = useState([]);
  const [newDocs, setNewDocs] = useState([]);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [policies, setPolicies] = useState([]);
  const [loadingPolicies, setLoadingPolicies] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  // Fetch policies on open
  const fetchPolicies = useCallback(async () => {
    setLoadingPolicies(true);
    try {
      const res = await myLeaveRequestApi.getUtils({ leave: 'true' });
      const policyResults = res?.leave?.results || res?.leave || [];
      setPolicies(Array.isArray(policyResults) ? policyResults : []);
    } catch (err) {
      setPolicies([]);
    } finally {
      setLoadingPolicies(false);
    }
  }, []);

  useEffect(() => {
    if (show && record) {
      reset({
        leave_policy: record?.leave_policy?.id ? String(record.leave_policy.id) : '',
        leave_start_date: record?.leave_start_date || '',
        leave_end_date: record?.leave_end_date || '',
        leave_reason: record?.leave_reason || '',
      });
      setExistingDocs(Array.isArray(record?.documents) ? record.documents : []);
      setRemovedDocs([]);
      setNewDocs([]);
      setShowTerms(false);
      fetchPolicies();
    }
  }, [show, record, reset, fetchPolicies]);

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
    leaveRequestId: record?.id,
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

  const isPastDateInvalid =
    !selectedPolicy?.allow_previous_date &&
    watchedStartDate &&
    watchedStartDate < today;

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      setNewDocs((prev) => [...prev, ...newFiles]);
    }
  };

  const handleRemoveNewFile = (index) => {
    setNewDocs((prev) => prev.filter((_, i) => i !== index));
  };

  const handleRemoveExistingFile = (docId) => {
    setRemovedDocs((prev) => [...prev, docId]);
    setExistingDocs((prev) => prev.filter((d) => d.id !== docId));
  };

  const handleFormSubmit = (values) => {
    if (isExceedingUsable || hasZeroUsable || isPastDateInvalid) {
      return;
    }

    const hasFileModifications = newDocs.length > 0 || removedDocs.length > 0;

    if (hasFileModifications) {
      const payload = new FormData();
      payload.append('leave_policy', values.leave_policy);
      payload.append('leave_start_date', values.leave_start_date);
      payload.append('leave_end_date', values.leave_end_date);
      payload.append('leave_reason', values.leave_reason);

      if (removedDocs.length > 0) {
        payload.append('removed_documents', JSON.stringify(removedDocs));
      }

      newDocs.forEach((file) => {
        payload.append('documents', file);
      });

      onSubmit(payload);
    } else {
      const payload = {
        leave_policy: Number(values.leave_policy),
        leave_start_date: values.leave_start_date,
        leave_end_date: values.leave_end_date,
        leave_reason: values.leave_reason,
      };
      onSubmit(payload);
    }
  };

  const isSubmitDisabled =
    submitting ||
    !watchedPolicy ||
    !watchedStartDate ||
    !watchedEndDate ||
    isExceedingUsable ||
    hasZeroUsable ||
    isPastDateInvalid;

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
              utilsApi={myLeaveRequestApi.getUtils}
              disabled={loadingPolicies}
              required
            />
          </Col>

          {/* Date Range Selectors */}
          <Col md={6}>
            <RHFDatePicker
              name="leave_start_date"
              label="Start Date"
              required
            />
          </Col>

          <Col md={6}>
            <RHFDatePicker
              name="leave_end_date"
              label="End Date"
              required
            />
          </Col>

          {/* Policy Information & Balance Preview Strip */}
          {selectedPolicy && (
            <Col md={12}>
              <div className="p-2.5 rounded border bg-light">
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                  <div className="d-flex align-items-center gap-2">
                    <span className="fw-semibold text-dark fs-13">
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
                  <div className="mt-2 pt-2 border-top fs-12 text-muted">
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
                <LeaveRequestPreview
                  preview={preview}
                  loading={loadingBreakdown}
                  policy={selectedPolicy}
                />
              ) : (
                <LeaveBalanceBreakdown
                  breakdown={breakdown}
                  loading={loadingBreakdown}
                  policy={selectedPolicy}
                />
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
                  </label>
                  <label className="btn btn-sm btn-soft-primary mb-0 cursor-pointer">
                    <IconifyIcon icon="solar:upload-track-2-broken" className="me-1" />
                    Attach Files
                    <input
                      type="file"
                      className="d-none"
                      multiple
                      onChange={handleFileChange}
                      accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                    />
                  </label>
                </div>

                {existingDocs.length > 0 && (
                  <div className="mb-2">
                    <div className="text-muted fs-11 fw-medium mb-1">Attached Documents:</div>
                    <FileAttachmentList
                      files={existingDocs}
                      onRemove={(idx) => handleRemoveExistingFile(existingDocs[idx]?.id)}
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
                  <div className="text-center py-2 text-muted fs-12 bg-light rounded">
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
