'use client';

import React, { useEffect, useRef } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useSearchParams } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import {
  CrudModal,
  RHFDropdown,
  RHFTimePicker,
  RHFTextarea,
  zodResolver,
  guideAnchor,
} from '@/core';
import { employeeRegularizationApi } from '../utils/employeeRegularizationApi';
import {
  reviewRegularizationSchema,
  buildReviewRegularizationPayload,
  extractTimeValue,
} from '../config/form.config';

/**
 * EditEmployeeRegularizationModal
 * Approver / HR review modal built with @/core CrudModal + RHF suite.
 */
export default function EditEmployeeRegularizationModal({
  show,
  onHide,
  onSubmit,
  record = null,
  submitting = false,
  guideId = 'attendance-regularization/detail.review',
}) {
  const searchParams = useSearchParams();

  const companyId =
    searchParams?.get('company_id') ||
    searchParams?.get('company') ||
    record?.employee_details?.company_id ||
    record?.company_id ||
    record?.company ||
    '';

  const wasOpenRef = useRef(false);
  const lastRecordIdRef = useRef(null);

  const form = useForm({
    resolver: zodResolver(reviewRegularizationSchema),
    defaultValues: {
      approved_status: '',
      leave_type: '',
      check_in_time: '09:00',
      check_out_time: '18:00',
      reviewer_comments: '',
    },
  });

  const { reset, setValue, clearErrors, control } = form;
  const watchedStatus = useWatch({ control, name: 'approved_status' });

  useEffect(() => {
    if (!show) {
      wasOpenRef.current = false;
      lastRecordIdRef.current = null;
      return;
    }

    const recordKey = record?.id ?? null;
    if (record && (!wasOpenRef.current || lastRecordIdRef.current !== recordKey)) {
      const reg = record.regularization_details || {};
      const apr = record.approval_details || {};
      const rawAprLeave =
        typeof apr.leave_type === 'object' && apr.leave_type !== null
          ? apr.leave_type.id
          : apr.leave_type;
      const resolvedLeaveType =
        rawAprLeave ?? apr.approved_leave_type?.id ?? reg.requested_leave_type?.id ?? '';

      reset({
        approved_status: apr.approved_requested_status || reg.requested_status || '',
        leave_type: resolvedLeaveType !== '' ? String(resolvedLeaveType) : '',
        check_in_time: extractTimeValue(
          apr.approved_check_in_time || reg.requested_check_in_time,
          '09:00'
        ),
        check_out_time: extractTimeValue(
          apr.approved_check_out_time || reg.requested_check_out_time,
          '18:00'
        ),
        reviewer_comments: apr.reviewer_comments || '',
      });
      wasOpenRef.current = true;
      lastRecordIdRef.current = recordKey;
    }
  }, [show, record, reset]);

  const handleStatusChange = (val) => {
    clearErrors(['check_in_time', 'check_out_time', 'leave_type']);
    if (val === 'on_leave') {
      setValue('check_in_time', '');
      setValue('check_out_time', '');
    } else {
      setValue('leave_type', '');
    }
  };

  const handleFormSubmit = (values) => {
    if (!record) return;
    const dateVal = record.regularization_details?.date || record.attendance_details?.date;
    onSubmit?.(buildReviewRegularizationPayload(values, dateVal), form);
  };

  return (
    <CrudModal
      guideId={guideId}
      show={show}
      onHide={onHide}
      title="Review Regularization Request"
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Save Decision"
    >
      <Row className="g-3">
        <Col
          md={12}
          {...guideAnchor('attendance-regularization/detail.review.field.approved_status')}
        >
          <RHFDropdown
            name="approved_status"
            type="requested_status"
            label="Approved Status"
            placeholder="Select Status"
            utilsApi={employeeRegularizationApi.getUtils}
            onValueChange={handleStatusChange}
            isClearable={false}
            required
          />
        </Col>

        {watchedStatus === 'on_leave' ? (
          <Col
            md={12}
            {...guideAnchor('attendance-regularization/detail.review.field.leave_type')}
          >
            <RHFDropdown
              name="leave_type"
              type="leave_policy"
              label="Leave Type"
              placeholder="Select Leave Type"
              companyId={companyId}
              utilsApi={employeeRegularizationApi.getUtils}
              isClearable={false}
              required
            />
          </Col>
        ) : (
          <>
            <Col
              md={6}
              {...guideAnchor('attendance-regularization/detail.review.field.check_in_time')}
            >
              <RHFTimePicker
                name="check_in_time"
                label="Approved Check-in Time"
                className="mb-0"
              />
            </Col>
            <Col
              md={6}
              {...guideAnchor('attendance-regularization/detail.review.field.check_out_time')}
            >
              <RHFTimePicker
                name="check_out_time"
                label="Approved Check-out Time"
                className="mb-0"
              />
            </Col>
          </>
        )}

        <Col
          md={12}
          {...guideAnchor('attendance-regularization/detail.review.field.reviewer_comments')}
        >
          <RHFTextarea
            name="reviewer_comments"
            label="Reviewer Comments"
            rows={3}
            placeholder="Enter review or approval comments"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
