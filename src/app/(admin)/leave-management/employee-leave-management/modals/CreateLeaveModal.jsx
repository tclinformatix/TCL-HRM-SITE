'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Row, Col, Form, Card, Alert, Collapse } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  UniversalSearchableDropdown,
  UniversalDatePicker,
  IconifyIcon,
  zodResolver,
} from '@/core';
import { guideAnchor } from '@/guidance/anchor';
import FileAttachmentList, { FilePreviewModal } from '@/components/ui/FileAttachmentList';
import LeaveBalanceBreakdown from '@/components/leave/LeaveBalanceBreakdown';
import LeaveRequestPreview from '@/components/leave/LeaveRequestPreview';
import { useLeaveRequestPreview } from '@/hooks/useLeaveRequestPreview';
import { useDependencyDropdowns } from '@/hooks/useDependencyDropdowns';
import { leaveManagementApi } from '../utils/leaveManagementApi';
import { leaveRequestSchema } from '../config/form.config';
import { inclusiveDayCount } from '@/utils/dhakaDate';

export default function CreateLeaveModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
  formErrors = {},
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

  const { watch, setValue, reset } = form;
  const watchedCompany = watch('company');
  const watchedEmployee = watch('employee');
  const watchedPolicyId = watch('leave_policy');
  const watchedStartDate = watch('leave_start_date');
  const watchedEndDate = watch('leave_end_date');
  const watchedReason = watch('leave_reason');

  const [documents, setDocuments] = useState([]);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [eligiblePolicies, setEligiblePolicies] = useState([]);
  const [loadingPolicies, setLoadingPolicies] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  // Cascading Employee Dropdown Schema
  const dropdownFieldsConfig = useMemo(
    () => ({
      company: {
        value: watchedCompany,
        queryParamKey: 'company_id',
      },
      employee: {
        dependsOn: 'company',
        apiKey: 'employee',
        responseKey: 'employees',
        queryParamKey: 'employee_id',
        pageParam: 'employees_page',
        searchParam: 'employee_search',
        label: 'Employee',
        valueKey: 'employee_id',
        labelKey: (emp) => {
          const nameParts = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
            .filter(Boolean)
            .join(' ');
          return `${nameParts || emp.employee_id} (${emp.employee_id})${
            emp.employee_designation__title ? ` - ${emp.employee_designation__title}` : ''
          }`;
        },
      },
    }),
    [watchedCompany]
  );

  const { fields = [] } = useDependencyDropdowns(leaveManagementApi.getUtils, dropdownFieldsConfig, {
    syncUrl: false,
  });

  const employeeField = fields.find((f) => f.name === 'employee' || f.queryParamKey === 'employee_id');

  // Reset form when modal opens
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
      setShowTerms(false);
    }
  }, [show, reset]);

  // Fetch eligible leave policies when employee changes
  const fetchEligiblePolicies = useCallback(async (employeeId, companyId) => {
    if (!employeeId) {
      setEligiblePolicies([]);
      return;
    }
    setLoadingPolicies(true);
    try {
      const res = await leaveManagementApi.getEligibleLeavePolicies({
        company_id: companyId || undefined,
        employee_id: employeeId,
      });
      const policyResults = res?.leave?.results || res?.leave || [];
      setEligiblePolicies(Array.isArray(policyResults) ? policyResults : []);
    } catch (err) {
      console.error('Failed to load eligible leave policies:', err);
      setEligiblePolicies([]);
    } finally {
      setLoadingPolicies(false);
    }
  }, []);

  useEffect(() => {
    if (show && watchedEmployee) {
      fetchEligiblePolicies(watchedEmployee, watchedCompany);
    } else {
      setEligiblePolicies([]);
    }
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

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      setDocuments((prev) => [...prev, ...newFiles]);
    }
  };

  const handleRemoveFile = (index) => {
    setDocuments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleFormSubmit = () => {
    if (
      !watchedEmployee ||
      !watchedPolicyId ||
      !watchedStartDate ||
      !watchedEndDate ||
      !watchedReason.trim() ||
      isExceedingUsable ||
      hasZeroUsable
    ) {
      return;
    }

    if (selectedPolicy?.allow_document_upload && documents.length > 0) {
      const payload = new FormData();
      if (watchedCompany) payload.append('company', watchedCompany);
      payload.append('employee', watchedEmployee);
      payload.append('leave_policy', watchedPolicyId);
      payload.append('leave_start_date', watchedStartDate);
      payload.append('leave_end_date', watchedEndDate);
      payload.append('leave_reason', watchedReason);
      documents.forEach((file) => {
        payload.append('documents', file);
      });
      onSubmit(payload);
    } else {
      const payload = {
        ...(watchedCompany ? { company: watchedCompany } : {}),
        employee: watchedEmployee,
        leave_policy: Number(watchedPolicyId),
        leave_start_date: watchedStartDate,
        leave_end_date: watchedEndDate,
        leave_reason: watchedReason,
        documents: [],
      };
      onSubmit(payload);
    }
  };

  const isSubmitDisabled =
    submitting ||
    !watchedEmployee ||
    !watchedPolicyId ||
    !watchedStartDate ||
    !watchedEndDate ||
    !watchedReason.trim() ||
    isExceedingUsable ||
    hasZeroUsable ||
    (watchedStartDate && watchedEndDate && watchedEndDate < watchedStartDate);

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
            <Form.Group>
              <Form.Label className="fw-semibold">
                Employee <span className="text-danger">*</span>
              </Form.Label>
              <UniversalSearchableDropdown
                options={employeeField?.options || []}
                fetchOptions={employeeField?.fetchOptions}
                hasMore={employeeField?.hasMore}
                loading={employeeField?.loading}
                value={watchedEmployee}
                valueKey="employee_id"
                labelKey={(emp) => {
                  if (!emp) return '';
                  const nameParts = [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
                    .filter(Boolean)
                    .join(' ');
                  return `${nameParts || emp.employee_id} (${emp.employee_id})${
                    emp.employee_designation__title ? ` - ${emp.employee_designation__title}` : ''
                  }`;
                }}
                onChange={(e) => {
                  const val = e?.target ? e.target.value : e;
                  setValue('employee', val, { shouldValidate: true });
                  setValue('leave_policy', '');
                  setValue('leave_start_date', '');
                  setValue('leave_end_date', '');
                  setDocuments([]);
                }}
                placeholder="Search & Select Employee"
                disabled={!watchedCompany || employeeField?.loading || submitting}
                showIcon={false}
                isInvalid={!!formErrors.employee}
              />
              {formErrors.employee && (
                <div className="text-danger mt-1 small fw-semibold">
                  {Array.isArray(formErrors.employee) ? formErrors.employee.join(', ') : formErrors.employee}
                </div>
              )}
            </Form.Group>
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
            <Col {...guideAnchor('employee-leave-management.create.field.preview')} md={12}>
              <Card className="border bg-light mb-0 shadow-none">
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
                        policy ({breakdown.pending_leave_days || 0} days are pending approval).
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
            <UniversalDatePicker
              label="Start Date"
              required
              value={watchedStartDate}
              disabled={!watchedPolicyId || loadingBreakdown || hasZeroUsable}
              onChange={(e) => {
                const newStart = e.target.value;
                setValue('leave_start_date', newStart, { shouldValidate: true });
                if (watchedEndDate && watchedEndDate < newStart) {
                  setValue('leave_end_date', newStart, { shouldValidate: true });
                }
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
          <Col {...guideAnchor('employee-leave-management.create.field.leave_end_date')} md={6}>
            <UniversalDatePicker
              label="End Date"
              required
              value={watchedEndDate}
              min={watchedStartDate || undefined}
              disabled={!watchedPolicyId || !watchedStartDate || loadingBreakdown || hasZeroUsable}
              onChange={(e) => setValue('leave_end_date', e.target.value, { shouldValidate: true })}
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
            <Form.Group>
              <Form.Label className="fw-semibold">
                Reason for Leave <span className="text-danger">*</span>
              </Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                placeholder={
                  !watchedPolicyId
                    ? 'Select a leave policy first...'
                    : 'Provide clear justification for this leave request...'
                }
                value={watchedReason}
                disabled={!watchedPolicyId || loadingBreakdown || hasZeroUsable}
                onChange={(e) => setValue('leave_reason', e.target.value, { shouldValidate: true })}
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

          {/* Document Upload if allowed by policy */}
          {selectedPolicy?.allow_document_upload && (
            <Col {...guideAnchor('employee-leave-management.create.field.documents')} md={12}>
              <Form.Group>
                <Form.Label className="fw-semibold d-flex align-items-center justify-content-between">
                  <span>Attach Supporting Documents</span>
                  <small className="text-muted">PDF, PNG, JPG, DOC (Max 5MB)</small>
                </Form.Label>
                <Form.Control
                  type="file"
                  multiple
                  disabled={!watchedPolicyId || loadingBreakdown || hasZeroUsable}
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
      </CrudModal>

      <FilePreviewModal
        show={!!previewDoc}
        file={previewDoc}
        onHide={() => setPreviewDoc(null)}
      />
    </>
  );
}
