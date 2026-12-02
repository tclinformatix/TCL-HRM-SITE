'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Row, Col, Form, Card, Alert } from 'react-bootstrap';
import { useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFDatePicker,
  RHFTextarea,
  AppBadge,
  IconifyIcon,
  showToast,
  zodResolver,
} from '@/core';
import FileAttachmentList, { FilePreviewModal } from '@/components/ui/FileAttachmentList';
import LeaveBalanceBreakdown from '@/components/leave/LeaveBalanceBreakdown';
import LeaveRequestPreview from '@/components/leave/LeaveRequestPreview';
import { useLeaveRequestPreview } from '@/hooks/useLeaveRequestPreview';
import { leaveManagementApi } from '../utils/leaveManagementApi';
import { editLeaveRequestSchema } from '../config/form.config';
import LeaveDocumentPreviewModal from './LeaveDocumentPreviewModal';
import { inclusiveDayCount } from '@/utils/dhakaDate';

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;

const resolvePolicyId = (record) => {
  const candidates = [
    record?.leave_policy?.id,
    record?.leave_policy_id,
    typeof record?.leave_policy === 'number' || typeof record?.leave_policy === 'string'
      ? record.leave_policy
      : null,
  ];
  const found = candidates.find((c) => c !== undefined && c !== null && c !== '');
  return found !== undefined ? Number(found) : null;
};

export default function EditLeaveModal({
  show,
  onHide,
  onSubmit,
  record = null,
  submitting = false,
  guideId = 'employee-leave-management/detail.edit',
}) {
  const searchParams = useSearchParams();
  const urlCompanyId = searchParams?.get('company_id') || searchParams?.get('company') || '';

  const form = useForm({
    resolver: zodResolver(editLeaveRequestSchema),
    defaultValues: {
      leave_start_date: '',
      leave_end_date: '',
      leave_reason: '',
    },
  });

  const { watch, setValue, reset } = form;
  const watchedStartDate = watch('leave_start_date');
  const watchedEndDate = watch('leave_end_date');
  const watchedReason = watch('leave_reason');

  const [existingDocs, setExistingDocs] = useState([]);
  const [removedDocs, setRemovedDocs] = useState([]);
  const [newDocs, setNewDocs] = useState([]);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewSavedDoc, setPreviewSavedDoc] = useState(null);

  const policy = record?.leave_policy || {};
  const employee = record?.employee || {};

  useEffect(() => {
    if (show && record) {
      reset({
        leave_start_date: record.leave_start_date || '',
        leave_end_date: record.leave_end_date || '',
        leave_reason: record.leave_reason || '',
      });
      setExistingDocs(Array.isArray(record?.documents) ? record.documents : []);
      setRemovedDocs([]);
      setNewDocs([]);
      setPreviewDoc(null);
      setPreviewSavedDoc(null);
    } else if (!show) {
      setPreviewDoc(null);
      setPreviewSavedDoc(null);
    }
  }, [show, record, reset]);

  const policyId = resolvePolicyId(record);
  const employeeId =
    employee.employee_id ||
    record?.employee_id ||
    (typeof record?.employee === 'string' ? record.employee : null);
  const companyId =
    record?.company_id ||
    record?.company?.id ||
    (typeof record?.company === 'string' || typeof record?.company === 'number'
      ? record.company
      : '') ||
    urlCompanyId;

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
    companyId,
    startDate: watchedStartDate,
    endDate: watchedEndDate,
    leaveRequestId: record?.id,
    requiresEmployee: true,
  });

  const calculatedDays = useMemo(() => {
    if (previewLeaveDays !== null) return previewLeaveDays;
    if (!watchedStartDate || !watchedEndDate) return 0;
    return inclusiveDayCount(watchedStartDate, watchedEndDate);
  }, [previewLeaveDays, watchedStartDate, watchedEndDate]);

  const isExceedingUsable = !previewAllowsSubmit;
  const allowDocumentUpload = policy?.allow_document_upload !== false;
  const isMissingRequiredDocs = Boolean(
    allowDocumentUpload &&
      policy?.is_document_mandatory &&
      existingDocs.length + newDocs.length === 0
  );

  const handleNewFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const selected = Array.from(e.target.files);
      const validFiles = selected.filter((file) => file.size <= MAX_ATTACHMENT_BYTES);
      const oversizedFiles = selected.filter((file) => file.size > MAX_ATTACHMENT_BYTES);
      if (oversizedFiles.length > 0) {
        const names = oversizedFiles.map((f) => f.name).join(', ');
        showToast(`File(s) exceed the 5MB limit and were skipped: ${names}`, 'danger');
      }
      if (validFiles.length > 0) {
        setNewDocs((prev) => [...prev, ...validFiles]);
      }
    }
    e.target.value = '';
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

  const handleFormSubmit = (values) => {
    if (isExceedingUsable || hasZeroUsable || isMissingRequiredDocs) return;

    const empId =
      employee.employee_id ||
      record?.employee_id ||
      (typeof record?.employee === 'string' ? record.employee : '');
    if (!policyId || Number.isNaN(policyId)) {
      showToast('Leave policy reference is missing on this record.', 'danger');
      return;
    }

    const trimmedReason = String(values.leave_reason || '').trim();
    const cleanRemovedDocs = removedDocs.map((docId) => Number(docId) || docId);

    if (newDocs.length === 0) {
      const jsonPayload = {
        id: record?.id,
        employee: empId,
        leave_policy: policyId,
        leave_start_date: values.leave_start_date,
        leave_end_date: values.leave_end_date,
        leave_reason: trimmedReason,
        removed_docs: cleanRemovedDocs,
      };
      onSubmit?.(jsonPayload, form);
      return;
    }

    const payload = new FormData();
    payload.append('id', String(record?.id));
    payload.append('employee', empId);
    payload.append('leave_policy', String(policyId));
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
  };

  const isSubmitDisabled =
    submitting ||
    !policyId ||
    !watchedStartDate ||
    !watchedEndDate ||
    !String(watchedReason || '').trim() ||
    isExceedingUsable ||
    hasZeroUsable ||
    isMissingRequiredDocs ||
    (watchedStartDate && watchedEndDate && watchedEndDate < watchedStartDate);

  return (
    <>
      <CrudModal
        show={show && !previewDoc && !previewSavedDoc}
        onHide={onHide}
        title={`Edit Leave Request #${record?.id || ''}`}
        size="lg"
        form={form}
        onSubmit={handleFormSubmit}
        submitting={submitting}
        submitDisabled={isSubmitDisabled}
        submitLabel="Save Changes"
        submitIcon="solar:disk-broken"
        guideId={guideId}
      >
        <Row className="g-3">
          {/* Policy & Employee Summary */}
          <Col md={12}>
            <Card className="border bg-body-tertiary mb-0 shadow-none">
              <Card.Body className="p-3">
                <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
                  <div>
                    <span className="text-muted fs-11 text-uppercase fw-semibold d-block">Employee</span>
                    <span className="fw-semibold text-body fs-13">
                      {employee.employee_full_name || '—'} ({employee.employee_id || '—'})
                    </span>
                  </div>
                  <div>
                    <span className="text-muted fs-11 text-uppercase fw-semibold d-block">Leave Type</span>
                    <AppBadge variant="primary" className="fs-12">
                      {policy.leave_type || '—'}
                    </AppBadge>
                  </div>
                </div>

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
                  <Alert
                    variant="danger"
                    className="py-2 px-3 mt-2 mb-0 fs-12 border-0 bg-danger-subtle text-danger d-flex align-items-center gap-2"
                  >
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
            <RHFDatePicker
              name="leave_start_date"
              label="Start Date"
              required
              disabled={loadingBreakdown || hasZeroUsable}
              onChange={(newStart) => {
                if (newStart && watchedEndDate && watchedEndDate < newStart) {
                  setValue('leave_end_date', newStart, { shouldValidate: true });
                }
              }}
            />
          </Col>

          {/* End Date */}
          <Col md={6}>
            <RHFDatePicker
              name="leave_end_date"
              label="End Date"
              required
              min={watchedStartDate || undefined}
              disabled={!watchedStartDate || loadingBreakdown || hasZeroUsable}
            />
          </Col>

          {/* Calculated Duration Indicator */}
          {calculatedDays > 0 && (
            <Col md={12}>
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
          <Col md={12}>
            <RHFTextarea
              name="leave_reason"
              label="Reason for Leave"
              rows={3}
              required
              placeholder="Provide clear justification for this leave request..."
              disabled={loadingBreakdown || hasZeroUsable}
            />
          </Col>

          {/* Existing Documents */}
          {existingDocs.length > 0 && (
            <Col md={12}>
              <Form.Label className="fw-semibold d-block">Existing Documents</Form.Label>
              <div className="d-flex flex-column gap-2">
                {existingDocs.map((doc, idx) => (
                  <div
                    key={doc?.id ?? idx}
                    className="p-2 rounded border bg-body d-flex align-items-center justify-content-between"
                  >
                    <div className="d-flex align-items-center gap-2 overflow-hidden me-2">
                      <IconifyIcon icon="solar:document-text-broken" className="fs-18 text-primary flex-shrink-0" />
                      <span className="text-truncate fs-13" title={getDocFileName(doc, idx)}>
                        {getDocFileName(doc, idx)}
                      </span>
                    </div>
                    <div className="d-flex align-items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        className="btn btn-sm btn-soft-primary px-2 py-0.5"
                        onClick={() => setPreviewSavedDoc(doc)}
                        title="Preview document"
                      >
                        <IconifyIcon icon="solar:eye-broken" className="fs-14" />
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-soft-danger px-2 py-0.5"
                        onClick={() => handleRemoveExistingDoc(doc, idx)}
                        title="Remove document"
                      >
                        <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-14" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Col>
          )}

          {/* New Document Attachments (gated by policy allow_document_upload) */}
          {allowDocumentUpload && (
            <Col md={12}>
              <Form.Group>
                <Form.Label className="fw-semibold d-flex align-items-center justify-content-between">
                  <span>
                    Attach Additional Documents
                    {policy?.is_document_mandatory && <span className="text-danger ms-1">*</span>}
                  </span>
                  <small className="text-muted">PDF, PNG, JPG, DOC (Max 5MB)</small>
                </Form.Label>
                <Form.Control
                  type="file"
                  multiple
                  disabled={loadingBreakdown || hasZeroUsable}
                  onChange={handleNewFileChange}
                  accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                />

                {isMissingRequiredDocs && (
                  <div className="text-danger mt-1 small fw-semibold">
                    Supporting document is required for this leave policy.
                  </div>
                )}

                {newDocs.length > 0 && (
                  <FileAttachmentList
                    files={newDocs}
                    onRemove={handleRemoveNewFile}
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

      {record?.id && previewSavedDoc && (
        <LeaveDocumentPreviewModal
          show={Boolean(previewSavedDoc)}
          onHide={() => setPreviewSavedDoc(null)}
          leaveId={record.id}
          document={previewSavedDoc}
        />
      )}
    </>
  );
}
