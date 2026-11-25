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
  AppButton,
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
 * and the Autonomous Company Protocol.
 */
export default function CreateLeaveRequestModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  preselectedDate = '',
  guideId = 'my-leave-requests.create',
}) {
  const today = todayDhaka();

  const form = useForm({
    resolver: zodResolver(myLeaveRequestSchema),
    defaultValues: {
      company: '',
      leave_policy: '',
      leave_start_date: preselectedDate || '',
      leave_end_date: preselectedDate || '',
      leave_reason: '',
    },
  });

  const { reset, watch, setValue } = form;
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

  useEffect(() => {
    if (show) {
      reset({
        company: '',
        leave_policy: '',
        leave_start_date: preselectedDate || '',
        leave_end_date: preselectedDate || '',
        leave_reason: '',
      });
      setDocuments([]);
      setShowTerms(false);
    }
  }, [show, preselectedDate, reset]);

  // Fetch policies when company changes
  const fetchPolicies = useCallback(async (companyId) => {
    if (!companyId) {
      setPolicies([]);
      return;
    }
    setLoadingPolicies(true);
    setPolicyLoadError('');
    try {
      const res = await myLeaveRequestApi.getUtils({ leave: 'true', company_id: companyId });
      const policyResults = res?.leave?.results || res?.leave || [];
      setPolicies(Array.isArray(policyResults) ? policyResults : []);
    } catch (err) {
      setPolicies([]);
      setPolicyLoadError(err?.message || 'Could not load leave types.');
    } finally {
      setLoadingPolicies(false);
    }
  }, []);

  useEffect(() => {
    if (watchedCompany) {
      fetchPolicies(watchedCompany);
      setValue('leave_policy', '');
    } else {
      setPolicies([]);
    }
  }, [watchedCompany, fetchPolicies, setValue]);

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

  const isPastDateInvalid =
    !selectedPolicy?.allow_previous_date &&
    watchedStartDate &&
    watchedStartDate < today;

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      setDocuments((prev) => [...prev, ...newFiles]);
    }
  };

  const handleRemoveFile = (index) => {
    setDocuments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleFormSubmit = (values) => {
    if (isExceedingUsable || hasZeroUsable || isPastDateInvalid) {
      return;
    }

    if (selectedPolicy?.allow_document_upload && documents.length > 0) {
      const payload = new FormData();
      payload.append('company', values.company);
      payload.append('leave_policy', values.leave_policy);
      payload.append('leave_start_date', values.leave_start_date);
      payload.append('leave_end_date', values.leave_end_date);
      payload.append('leave_reason', values.leave_reason);
      documents.forEach((file) => {
        payload.append('documents', file);
      });
      onSubmit(payload);
    } else {
      const payload = {
        company: Number(values.company),
        leave_policy: Number(values.leave_policy),
        leave_start_date: values.leave_start_date,
        leave_end_date: values.leave_end_date,
        leave_reason: values.leave_reason,
        documents: [],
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
            utilsApi={myLeaveRequestApi.getUtils}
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
              required
            />
          </Col>

          <Col md={6} {...guideAnchor('my-leave-requests.create.field.leave_end_date')}>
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
                      <span className="badge bg-primary-subtle text-primary fs-12" {...guideAnchor('my-leave-requests.create.field.duration')}>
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
            <Col md={12} {...guideAnchor('my-leave-requests.create.field.preview')}>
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
          <Col md={12} {...guideAnchor('my-leave-requests.create.field.leave_reason')}>
            <RHFTextarea
              name="leave_reason"
              label="Reason for Leave"
              placeholder="State the reason or purpose of your leave..."
              rows={3}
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

                {documents.length > 0 ? (
                  <FileAttachmentList
                    files={documents}
                    onRemove={handleRemoveFile}
                    onPreview={setPreviewDoc}
                  />
                ) : (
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
