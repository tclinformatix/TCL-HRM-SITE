'use client';

import React, { useEffect, useState } from 'react';
import { Row, Col, Card } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFTextInput,
  RHFNumberInput,
  RHFSwitch,
  RHFTextarea,
  IconifyIcon,
  zodResolver,
  subAnchor,
} from '@/core';
import { leavePolicyApi } from '../utils/leavePolicyApi';
import { editLeavePolicySchema } from '../config/form.config';
import ApprovalWorkflowConfig from '../components/ApprovalWorkflowConfig';

const INITIAL_FORM_VALUES = {
  company: '',
  leave_type: '',
  leave_days_per_year: 0,
  max_carry_forward_percentage: 0,
  is_paid: true,
  is_active: true,
  include_holidays: false,
  allow_document_upload: false,
  allow_previous_date: false,
  terms_and_conditions: '',

  is_special_leave: false,
  include_earned_leave: false,

  employee_eligibilty: '',
  encashment_requests_per_year: 2,
  number_of_days: '',
  leave_earned_for_number_of_days: '',
  encashment_policy: '10.00',
  max_earned_leave_balance: '',

  is_line_manager_first_signatory: false,
  skip_line_manager_if_in_signatory: false,
  is_department_lead_first_signatory: false,
  skip_department_lead_if_in_signatory: false,
};

export default function EditLeavePolicyModal({
  show,
  onHide,
  record,
  onSubmit,
  submitting = false,
  guideId = 'leave-policy/detail.edit',
}) {
  const [loadingDetail, setLoadingDetail] = useState(false);

  const form = useForm({
    resolver: zodResolver(editLeavePolicySchema),
    defaultValues: INITIAL_FORM_VALUES,
  });

  const { reset, watch, setValue } = form;
  const isSpecialLeave = watch('is_special_leave');
  const includeEarnedLeave = watch('include_earned_leave');
  const workflowFormData = {
    is_line_manager_first_signatory: watch('is_line_manager_first_signatory'),
    skip_line_manager_if_in_signatory: watch('skip_line_manager_if_in_signatory'),
    is_department_lead_first_signatory: watch('is_department_lead_first_signatory'),
    skip_department_lead_if_in_signatory: watch('skip_department_lead_if_in_signatory'),
  };

  const populateData = (data) => {
    const isEarned = Boolean(data.include_earned_leave);
    const isSpecial = Boolean(data.is_special_leave);

    reset({
      company: data.company || '',
      leave_type: data.leave_type || '',
      leave_days_per_year: isEarned ? 0 : data.leave_days_per_year ?? 0,
      max_carry_forward_percentage: isSpecial ? 0 : (data.max_carry_forward_percentage ?? 0),
      is_paid: Boolean(data.is_paid),
      is_active: data.is_active !== undefined ? Boolean(data.is_active) : true,
      include_holidays: Boolean(data.include_holidays),
      allow_document_upload: Boolean(data.allow_document_upload),
      allow_previous_date: Boolean(data.allow_previous_date),
      terms_and_conditions: data.terms_and_conditions || '',

      is_special_leave: isSpecial,
      include_earned_leave: isEarned,

      employee_eligibilty: data.employee_eligibilty ?? '',
      encashment_requests_per_year: data.encashment_requests_per_year ?? 2,
      number_of_days: data.number_of_days ?? '',
      leave_earned_for_number_of_days: data.leave_earned_for_number_of_days ?? '',
      encashment_policy:
        data.encashment_policy !== null && data.encashment_policy !== undefined && data.encashment_policy !== ''
          ? String(data.encashment_policy)
          : '10.00',
      max_earned_leave_balance: data.max_earned_leave_balance ?? '',

      is_line_manager_first_signatory: Boolean(data.is_line_manager_first_signatory),
      skip_line_manager_if_in_signatory: Boolean(data.skip_line_manager_if_in_signatory),
      is_department_lead_first_signatory: Boolean(data.is_department_lead_first_signatory),
      skip_department_lead_if_in_signatory: Boolean(data.skip_department_lead_if_in_signatory),
    });
  };

  useEffect(() => {
    if (!show || !record) {
      setLoadingDetail(false);
      return undefined;
    }
    let cancelled = false;
    const recordId = record.id || record.pk;

    if (
      record.is_department_lead_first_signatory !== undefined &&
      record.max_carry_forward_percentage !== undefined
    ) {
      setLoadingDetail(false);
      populateData(record);
      return undefined;
    }

    if (recordId) {
      setLoadingDetail(true);
      leavePolicyApi
        .getById(recordId)
        .then((data) => {
          if (!cancelled) populateData(data);
        })
        .catch(() => {
          if (!cancelled) populateData(record);
        })
        .finally(() => {
          if (!cancelled) setLoadingDetail(false);
        });
    } else {
      setLoadingDetail(false);
      populateData(record);
    }

    return () => {
      cancelled = true;
    };
  }, [show, record]);

  // Rule 1: Enabling Earned Leave disables & zeros out Days Per Year and disables Special Leave (Carry Forward (%) stays editable)
  const handleEarnedLeaveToggle = (checkedOrEvent) => {
    const checked =
      typeof checkedOrEvent === 'boolean'
        ? checkedOrEvent
        : Boolean(checkedOrEvent?.target?.checked);
    setValue('include_earned_leave', checked, { shouldValidate: true });
    if (checked) {
      setValue('leave_days_per_year', 0);
      setValue('is_special_leave', false);
    } else {
      setValue('employee_eligibilty', '');
      setValue('encashment_requests_per_year', 2);
      setValue('number_of_days', '');
      setValue('leave_earned_for_number_of_days', '');
      setValue('encashment_policy', '10.00');
      setValue('max_earned_leave_balance', '');
    }
  };

  // Rule 2: Enabling Special Leave disables & zeros out Carry Forward (%), and disables Earned Leave
  const handleSpecialLeaveToggle = (checkedOrEvent) => {
    const checked =
      typeof checkedOrEvent === 'boolean'
        ? checkedOrEvent
        : Boolean(checkedOrEvent?.target?.checked);
    setValue('is_special_leave', checked, { shouldValidate: true });
    if (checked) {
      setValue('max_carry_forward_percentage', 0);
      setValue('include_earned_leave', false);
      setValue('employee_eligibilty', '');
      setValue('encashment_requests_per_year', 2);
      setValue('number_of_days', '');
      setValue('leave_earned_for_number_of_days', '');
      setValue('encashment_policy', '10.00');
      setValue('max_earned_leave_balance', '');
    }
  };

  const handleFormSubmit = (data) => {
    const payload = {
      leave_type: data.leave_type.trim(),
      leave_days_per_year: data.include_earned_leave ? 0 : Number(data.leave_days_per_year || 0),
      max_carry_forward_percentage: data.is_special_leave
        ? 0
        : Number(data.max_carry_forward_percentage || 0),
      is_paid: Boolean(data.is_paid),
      is_active: Boolean(data.is_active),
      include_holidays: Boolean(data.include_holidays),
      allow_document_upload: Boolean(data.allow_document_upload),
      allow_previous_date: Boolean(data.allow_previous_date),
      terms_and_conditions: data.terms_and_conditions || '',
      is_special_leave: Boolean(data.is_special_leave),
      include_earned_leave: Boolean(data.include_earned_leave),
      is_line_manager_first_signatory: Boolean(data.is_line_manager_first_signatory),
      skip_line_manager_if_in_signatory: Boolean(
        data.is_line_manager_first_signatory && data.skip_line_manager_if_in_signatory
      ),
      is_department_lead_first_signatory: Boolean(data.is_department_lead_first_signatory),
      skip_department_lead_if_in_signatory: Boolean(
        data.is_department_lead_first_signatory && data.skip_department_lead_if_in_signatory
      ),
    };

    if (data.include_earned_leave) {
      if (data.employee_eligibilty !== '' && data.employee_eligibilty !== null && data.employee_eligibilty !== undefined) {
        payload.employee_eligibilty = Number(data.employee_eligibilty);
      }
      if (
        data.encashment_requests_per_year !== '' &&
        data.encashment_requests_per_year !== null &&
        data.encashment_requests_per_year !== undefined
      ) {
        payload.encashment_requests_per_year = Number(data.encashment_requests_per_year);
      }
      if (data.number_of_days !== '' && data.number_of_days !== null && data.number_of_days !== undefined) {
        payload.number_of_days = Number(data.number_of_days);
      }
      if (
        data.leave_earned_for_number_of_days !== '' &&
        data.leave_earned_for_number_of_days !== null &&
        data.leave_earned_for_number_of_days !== undefined
      ) {
        payload.leave_earned_for_number_of_days = Number(data.leave_earned_for_number_of_days);
      }
      if (data.encashment_policy !== '' && data.encashment_policy !== null && data.encashment_policy !== undefined) {
        payload.encashment_policy = String(data.encashment_policy);
      }
      payload.max_earned_leave_balance =
        data.max_earned_leave_balance !== '' &&
        data.max_earned_leave_balance !== null &&
        data.max_earned_leave_balance !== undefined
          ? Number(data.max_earned_leave_balance)
          : null;
    } else {
      payload.max_earned_leave_balance = null;
    }

    onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Edit Leave Policy"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      loading={loadingDetail}
      submitLabel="Save Changes"
      guideId={guideId}
    >
      <div className="d-flex flex-column gap-3">
        {/* 1. Basic Information */}
        <Card className="border shadow-none mb-0">
          <Card.Header className="py-2 px-3 bg-body-tertiary border-bottom">
            <span className="fw-semibold fs-13 text-body d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:document-text-broken" className="fs-16 text-primary me-1" />
              Basic Information
            </span>
          </Card.Header>
          <Card.Body className="p-3">
            <Row className="g-3">
              <RHFCompanyField
                name="company"
                record={record}
                isEdit={true}
                utilsApi={leavePolicyApi.getUtils}
              />
              <Col md={12} {...subAnchor(guideId, 'field.leave_type')}>
                <RHFTextInput
                  name="leave_type"
                  label="Leave Type Name"
                  placeholder="e.g. Annual Leave, Sick Leave..."
                  required
                />
              </Col>
              <Col md={6} {...subAnchor(guideId, 'field.leave_days_per_year')}>
                <RHFNumberInput
                  name="leave_days_per_year"
                  label="Leave Days Per Year"
                  min={0}
                  disabled={includeEarnedLeave}
                  helperText={includeEarnedLeave ? 'Earned leave policies calculate days dynamically.' : undefined}
                />
              </Col>
              <Col md={6} {...subAnchor(guideId, 'field.max_carry_forward_days')}>
                <RHFNumberInput
                  name="max_carry_forward_percentage"
                  label="Carry Forward (%)"
                  min={0}
                  max={100}
                  disabled={isSpecialLeave}
                  helperText={
                    isSpecialLeave
                      ? 'Carry forward is disabled for special leave.'
                      : undefined
                  }
                />
              </Col>
              <Col md={6} {...subAnchor(guideId, 'field.is_paid')}>
                <RHFSwitch name="is_paid" label="Is Paid Leave?" />
              </Col>
              <Col md={6} {...subAnchor(guideId, 'field.is_active')}>
                <RHFSwitch name="is_active" label="Active Policy Status" />
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {/* 2. Policy Settings */}
        <Card className="border shadow-none mb-0">
          <Card.Header className="py-2 px-3 bg-body-tertiary border-bottom">
            <span className="fw-semibold fs-13 text-body d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:settings-minimalistic-broken" className="fs-16 text-primary me-1" />
              Policy Settings
            </span>
          </Card.Header>
          <Card.Body className="p-3">
            <Row className="g-3">
              <Col md={6} {...subAnchor(guideId, 'field.include_holidays')}>
                <RHFSwitch name="include_holidays" label="Include Holidays & Weekends" />
              </Col>
              <Col md={6} {...subAnchor(guideId, 'field.allow_document_upload')}>
                <RHFSwitch name="allow_document_upload" label="Allow Document Upload" />
              </Col>
              <Col md={6} {...subAnchor(guideId, 'field.allow_previous_date')}>
                <RHFSwitch name="allow_previous_date" label="Allow Backdated Date" />
              </Col>
              <Col md={6} {...subAnchor(guideId, 'field.is_special_leave')}>
                <RHFSwitch
                  name="is_special_leave"
                  label="Is Special Leave?"
                  disabled={includeEarnedLeave}
                  onChange={handleSpecialLeaveToggle}
                />
              </Col>
              <Col md={12} {...subAnchor(guideId, 'field.include_earned_leave')}>
                <RHFSwitch
                  name="include_earned_leave"
                  label="Include Earned Leave?"
                  disabled={isSpecialLeave}
                  onChange={handleEarnedLeaveToggle}
                />
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {/* 3. Earned Leave Configuration (Conditional) */}
        {includeEarnedLeave && (
          <Card className="border shadow-none mb-0 bg-info bg-opacity-10 border-info border-opacity-25">
            <Card.Header className="py-2 px-3 bg-transparent border-bottom border-info border-opacity-25">
              <span className="fw-semibold fs-13 text-body d-flex align-items-center gap-2">
                <IconifyIcon icon="solar:star-broken" className="fs-16 text-info me-1" />
                Earned Leave & Encashment Settings
              </span>
            </Card.Header>
            <Card.Body className="p-3">
              <Row className="g-3">
                <Col md={6} {...subAnchor(guideId, 'field.employee_eligibilty')}>
                  <RHFNumberInput
                    name="employee_eligibilty"
                    label="Employee Eligibility (Months)"
                    min={0}
                    placeholder="e.g. 12"
                  />
                </Col>
                <Col md={6} {...subAnchor(guideId, 'field.encashment_requests_per_year')}>
                  <RHFNumberInput
                    name="encashment_requests_per_year"
                    label="Max Encashment Requests / Year"
                    min={0}
                  />
                </Col>
                <Col md={6} {...subAnchor(guideId, 'field.number_of_days')}>
                  <RHFNumberInput
                    name="number_of_days"
                    label="Working Days for Accrual"
                    min={1}
                    placeholder="e.g. 18"
                  />
                </Col>
                <Col md={6} {...subAnchor(guideId, 'field.leave_earned_for_number_of_days')}>
                  <RHFNumberInput
                    name="leave_earned_for_number_of_days"
                    label="Leave Earned Days"
                    min={1}
                    placeholder="e.g. 1"
                  />
                </Col>
                <Col md={6} {...subAnchor(guideId, 'field.encashment_policy')}>
                  <RHFTextInput
                    name="encashment_policy"
                    label="Encashment Policy (%)"
                    placeholder="10.00"
                  />
                </Col>
                <Col md={6} {...subAnchor(guideId, 'field.max_earned_leave_balance')}>
                  <RHFNumberInput
                    name="max_earned_leave_balance"
                    label="Max Balance Limit (Days)"
                    min={1}
                    placeholder="Leave empty for no limit"
                  />
                </Col>
              </Row>
            </Card.Body>
          </Card>
        )}

        {/* 4. Terms and Conditions */}
        <Card className="border shadow-none mb-0" {...subAnchor(guideId, 'field.terms_and_conditions')}>
          <Card.Header className="py-2 px-3 bg-body-tertiary border-bottom">
            <span className="fw-semibold fs-13 text-body d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:notes-broken" className="fs-16 text-primary me-1" />
              Terms and Conditions
            </span>
          </Card.Header>
          <Card.Body className="p-3">
            <RHFTextarea
              name="terms_and_conditions"
              label="Policy Terms & Notes"
              rows={3}
              placeholder="Enter optional terms, rules, or guidelines..."
            />
          </Card.Body>
        </Card>

        {/* 5. Approval Workflow Signatories */}
        <ApprovalWorkflowConfig
          formData={workflowFormData}
          onChange={(e) => {
            form.setValue(e.target.name, e.target.checked, { shouldValidate: true, shouldDirty: true });
          }}
          guideId={guideId}
        />
      </div>
    </CrudModal>
  );
}
