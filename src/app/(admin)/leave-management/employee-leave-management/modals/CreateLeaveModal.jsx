'use client';

import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Row, Col, Form, Card, Alert, Collapse } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFDatePicker,
  RHFTextarea,
  UniversalSearchableDropdown,
  IconifyIcon,
  showToast,
  zodResolver,
} from '@/core';
import { guideAnchor } from '@/guidance/anchor';
import FileAttachmentList, { FilePreviewModal } from '@/components/ui/FileAttachmentList';
import LeaveBalanceBreakdown from '@/components/leave/LeaveBalanceBreakdown';
import LeaveRequestPreview from '@/components/leave/LeaveRequestPreview';
import { useLeaveRequestPreview } from '@/hooks/useLeaveRequestPreview';
import { leaveManagementApi } from '../utils/leaveManagementApi';
import { leaveRequestSchema } from '../config/form.config';
import { inclusiveDayCount } from '@/utils/dhakaDate';

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;

export default function CreateLeaveModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  formErrors = {},
  guideId = 'employee-leave-management.create',
}) {
  const form = useForm({
    resolver: zodResolver(leaveRequestSchema),
    defaultValues: {
      company: '',
      employee: '',
      leave_policy: '',
      leave_start_date: '',
      leave_end_date: '',
      leave_reason: '',
    },
  });

  const {
    watch,
    setValue,
    reset,
    formState: { errors },
  } = form;
  const watchedCompany = watch('company');
  const watchedEmployee = watch('employee');
  const watchedPolicyId = watch('leave_policy');
  const watchedStartDate = watch('leave_start_date');
  const watchedEndDate = watch('leave_end_date');
  const watchedReason = watch('leave_reason');

  const [documents, setDocuments] = useState([]);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [eligiblePolicies, setEligiblePolicies] = useState([]);
  const [policyLoadError, setPolicyLoadError] = useState('');
  const [loadingPolicies, setLoadingPolicies] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const policyRequestIdRef = useRef(0);

  // Reset form when modal opens or closes
  useEffect(() => {
    if (show) {
      reset({
        company: '',
        employee: '',
        leave_policy: '',
        leave_start_date: '',
        leave_end_date: '',
        leave_reason: '',
      });
      setDocuments([]);
      setEligiblePolicies([]);
      setPolicyLoadError('');
      setShowTerms(false);
      setPreviewDoc(null);
    } else {
      setPreviewDoc(null);
    }
  }, [show, reset]);

  // Fetch eligible leave policies when employee changes
  const fetchEligiblePolicies = useCallback(async (employeeId, companyId) => {
    const requestId = ++policyRequestIdRef.current;
    if (!employeeId) {
      setEligiblePolicies([]);
      setPolicyLoadError('');
      setLoadingPolicies(false);
      return;
    }
    setLoadingPolicies(true);
    setPolicyLoadError('');
    try {
      const res = await leaveManagementApi.getEligibleLeavePolicies({
        company_id: companyId || undefined,
        employee_id: employeeId,
      });
      if (policyRequestIdRef.current !== requestId) return;
      const policyResults = res?.leave?.results || res?.leave || [];
      setEligiblePolicies(Array.isArray(policyResults) ? policyResults : []);
    } catch (err) {
      if (policyRequestIdRef.current !== requestId) return;
      console.error('Failed to load eligible leave policies:', err);
      setEligiblePolicies([]);
      setPolicyLoadError(err?.message || 'Failed to load eligible leave policies.');
    } finally {
      if (policyRequestIdRef.current === requestId) {
        setLoadingPolicies(false);
      }
    }
  }, []);

  useEffect(() => {
    if (show && watchedEmployee) {
      fetchEligiblePolicies(watchedEmployee, watchedCompany);
    } else {
      policyRequestIdRef.current += 1;
      setEligiblePolicies([]);
      setPolicyLoadError('');
      setLoadingPolicies(false);
    }
    return () => {
      policyRequestIdRef.current += 1;
    };
  }, [show, watchedEmployee, watchedCompany, fetchEligiblePolicies]);

  // Balance breakdown & request preview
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
    policyId: watchedPolicyId,
    employeeId: watchedEmployee,
    startDate: watchedStartDate,
    endDate: watchedEndDate,
    companyId: watchedCompany,
    requiresEmployee: true,
  });

  const policyOptions = useMemo(() => {
    return eligiblePolicies.map((p) => ({
      value: String(p.id),
      label: p.leave_type,
      ...p,
    }));
  }, [eligiblePolicies]);

  const selectedPolicy = useMemo(() => {
    if (!watchedPolicyId) return null;
    return eligiblePolicies.find((p) => String(p.id) === String(watchedPolicyId)) || null;
  }, [eligiblePolicies, watchedPolicyId]);

  const calculatedDays = useMemo(() => {
    if (previewLeaveDays !== null) return previewLeaveDays;
    if (!watchedStartDate || !watchedEndDate) return 0;
    return inclusiveDayCount(watchedStartDate, watchedEndDate);
  }, [previewLeaveDays, watchedStartDate, watchedEndDate]);

  const isExceedingUsable = !previewAllowsSubmit;
  const isMissingRequiredDocs = Boolean(
    selectedPolicy?.allow_document_upload &&
      selectedPolicy?.is_document_mandatory &&
      documents.length === 0
  );

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const selected = Array.from(e.target.files);
      const validFiles = selected.filter((file) => file.size <= MAX_ATTACHMENT_BYTES);
      const oversizedFiles = selected.filter((file) => file.size > MAX_ATTACHMENT_BYTES);
      if (oversizedFiles.length > 0) {
        const names = oversizedFiles.map((f) => f.name).join(', ');
        showToast(`File(s) exceed the 5MB limit and were skipped: ${names}`, 'danger');
      }
      if (validFiles.length > 0) {
        setDocuments((prev) => [...prev, ...validFiles]);
      }
    }
    e.target.value = '';
  };

  const handleRemoveFile = (index) => {
    setDocuments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleFormSubmit = (values) => {
    if (isExceedingUsable || hasZeroUsable || isMissingRequiredDocs) {
      return;
    }

    const trimmedReason = String(values.leave_reason || '').trim();
    if (selectedPolicy?.allow_document_upload && documents.length > 0) {
      const payload = new FormData();
      if (values.company) payload.append('company', values.company);
      payload.append('employee', values.employee);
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
        ...(values.company ? { company: values.company } : {}),
        employee: values.employee,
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
    !watchedEmployee ||
    !watchedPolicyId ||
    !watchedStartDate ||
    !watchedEndDate ||
    !String(watchedReason || '').trim() ||
    isExceedingUsable ||
    hasZeroUsable ||
    isMissingRequiredDocs ||
    (watchedStartDate && watchedEndDate && watchedEndDate < watchedStartDate);

  const policyError = errors?.leave_policy?.message || formErrors.leave_policy;

  return (
    <>
      <CrudModal
        show={show && !previewDoc}
        onHide={onHide}
        title="Create Leave Request"
        size="lg"
        form={form}
        onSubmit={handleFormSubmit}
        submitting={submitting}
        submitDisabled={isSubmitDisabled}
        submitLabel="Create Leave Request"
        submitIcon="solar:plain-2-broken"
        guideId={guideId}
      >
        <Row className="g-3">
          {/* Autonomous Company Field */}
          <RHFCompanyField
            name="company"
            label="Company"
            utilsApi={leaveManagementApi.getUtils}
            onValueChange={() => {
              setValue('employee', '');
              setValue('leave_policy', '');
              setValue('leave_start_date', '');
              setValue('leave_end_date', '');
              setDocuments([]);
            }}
            required
          />

          {/* Employee Selection */}
          <Col {...guideAnchor('employee-leave-management.create.field.employee')} md={12}>
            <RHFDropdown
              name="employee"
              type="employee"
              label="Employee"
              companyId={watchedCompany}
              utilsApi={leaveManagementApi.getUtils}
              placeholder="Search & Select Employee"
              disabled={!watchedCompany || submitting}
              onValueChange={() => {
                setValue('leave_policy', '');
                setValue('leave_start_date', '');
                setValue('leave_end_date', '');
                setDocuments([]);
              }}
              required
            />
            {formErrors.employee && (
              <div className="text-danger mt-1 small fw-semibold">
                {Array.isArray(formErrors.employee) ? formErrors.employee.join(', ') : formErrors.employee}
              </div>
            )}
          </Col>

          {/* Leave Policy Selection */}
          <Col {...guideAnchor('employee-leave-management.create.field.leave_policy')} md={12}>
            <Form.Group>
              <Form.Label className="fw-semibold">
                Eligible Leave Policy <span className="text-danger">*</span>
              </Form.Label>
              <UniversalSearchableDropdown
                options={policyOptions}
                value={watchedPolicyId}
                onChange={(e) => {
                  const val = e.target.value;
                  setValue('leave_policy', val, { shouldValidate: true });
                  setValue('leave_start_date', '');
                  setValue('leave_end_date', '');
                  setDocuments([]);
                }}
                placeholder={
                  !watchedEmployee
                    ? 'Select an employee first'
                    : loadingPolicies
                    ? 'Loading eligible policies...'
                    : 'Select Eligible Leave Policy'
                }
                disabled={!watchedEmployee || loadingPolicies}
                showIcon={false}
                isInvalid={Boolean(policyError)}
              />
              {policyError && (
                <div className="text-danger mt-1 small fw-semibold">
                  {Array.isArray(policyError) ? policyError.join(', ') : policyError}
                </div>
              )}
              {policyLoadError && (
                <Alert variant="danger" className="py-1.5 px-2.5 mt-2 mb-0 fs-12">
                  {policyLoadError}
                </Alert>
              )}
            </Form.Group>
          </Col>

          {/* Policy Details & Balance Breakdown Preview */}
          {selectedPolicy && (
            <Col {...guideAnchor('employee-leave-management.create.field.preview')} md={12}>
              <Card className="border bg-body-tertiary mb-0 shadow-none">
                <Card.Body className="p-3">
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
                      loadingText="Fetching employee leave balance breakdown..."
                    />
                  )}

                  {selectedPolicy.terms_and_conditions && (
                    <div className="d-flex justify-content-end mt-2 pt-1">
                      <button
                        type="button"
                        className="btn btn-link btn-sm p-0 text-primary text-decoration-none d-flex align-items-center gap-1 fs-12 fw-medium"
                        onClick={() => setShowTerms((prev) => !prev)}
                      >
                        <IconifyIcon
                          icon="solar:alt-arrow-down-broken"
                          className="fs-14"
                          style={{
                            transform: showTerms ? 'rotate(180deg)' : 'rotate(0deg)',
                            transition: 'transform 0.25s ease',
                          }}
                        />
                        {showTerms ? 'Hide Policy Terms' : 'View Policy Terms'}
                      </button>
                    </div>
                  )}

                  {hasZeroUsable && !loadingBreakdown && (
                    <Alert
                      variant="danger"
                      className="py-2 px-3 mt-2 mb-0 fs-12 border-0 bg-danger-subtle text-danger d-flex align-items-center gap-2"
                    >
                      <IconifyIcon icon="solar:danger-triangle-broken" className="fs-16 flex-shrink-0" />
                      <span>
                        This employee currently has <strong>0 usable leave days</strong> available for this leave
                        policy ({breakdown?.pending_leave_days || 0} days are pending approval).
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
          <Col {...guideAnchor('employee-leave-management.create.field.leave_start_date')} md={6}>
            <RHFDatePicker
              name="leave_start_date"
              label="Start Date"
              required
              disabled={!watchedPolicyId || loadingBreakdown || hasZeroUsable}
              onChange={(newStart) => {
                if (newStart && watchedEndDate && watchedEndDate < newStart) {
                  setValue('leave_end_date', newStart, { shouldValidate: true });
                }
              }}
            />
          </Col>

          {/* End Date */}
          <Col {...guideAnchor('employee-leave-management.create.field.leave_end_date')} md={6}>
            <RHFDatePicker
              name="leave_end_date"
              label="End Date"
              required
              min={watchedStartDate || undefined}
              disabled={!watchedPolicyId || !watchedStartDate || loadingBreakdown || hasZeroUsable}
            />
          </Col>

          {/* Calculated Duration Indicator */}
          {calculatedDays > 0 && (
            <Col {...guideAnchor('employee-leave-management.create.field.duration')} md={12}>
              <div
                className={`d-flex align-items-center justify-content-between p-2 px-3 rounded border ${
                  isExceedingUsable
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
                  {previewLeaveDays !== null && <span className="fs-12 ms-1 opacity-75">(working days)</span>}
                </span>
                <span className="fs-14 fw-bold">
                  {calculatedDays} {calculatedDays === 1 ? 'Day' : 'Days'}
                </span>
              </div>
            </Col>
          )}

          {/* Reason Textarea */}
          <Col {...guideAnchor('employee-leave-management.create.field.leave_reason')} md={12}>
            <RHFTextarea
              name="leave_reason"
              label="Reason for Leave"
              rows={3}
              required
              placeholder={
                !watchedPolicyId
                  ? 'Select a leave policy first...'
                  : 'Provide clear justification for this leave request...'
              }
              disabled={!watchedPolicyId || loadingBreakdown || hasZeroUsable}
            />
          </Col>

          {/* Document Upload if allowed by policy */}
          {selectedPolicy?.allow_document_upload && (
            <Col {...guideAnchor('employee-leave-management.create.field.documents')} md={12}>
              <Form.Group>
                <Form.Label className="fw-semibold d-flex align-items-center justify-content-between">
                  <span>
                    Attach Supporting Documents
                    {selectedPolicy?.is_document_mandatory && <span className="text-danger ms-1">*</span>}
                  </span>
                  <small className="text-muted">PDF, PNG, JPG, DOC (Max 5MB)</small>
                </Form.Label>
                <Form.Control
                  type="file"
                  multiple
                  disabled={!watchedPolicyId || loadingBreakdown || hasZeroUsable}
                  onChange={handleFileChange}
                  accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                />

                {isMissingRequiredDocs && (
                  <div className="text-danger mt-1 small fw-semibold">
                    Supporting document is required for this leave policy.
                  </div>
                )}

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
      </CrudModal>

      <FilePreviewModal
        show={!!previewDoc}
        file={previewDoc}
        onHide={() => setPreviewDoc(null)}
      />
    </>
  );
}
