'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import { Row, Col } from 'react-bootstrap';
import { useSearchParams } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  RHFDropdown,
  RHFTimePicker,
  RHFTextarea,
  zodResolver,
  guideAnchor,
} from '@/core';
import { myRegularizationRequestApi } from '../utils/myRegularizationRequestApi';
import {
  editRegularizationRequestSchema,
  buildEditRegularizationPayload,
  extractTimeValue,
} from '../config/form.config';

const EXCLUDED_SELF_SERVICE_STATUSES = ['on_leave', 'half_day'];

/**
 * EditMyRegularizationRequestModal
 * Built with @/core CrudModal + RHF suite.
 */
export default function EditMyRegularizationRequestModal({
  show,
  onHide,
  onSubmit,
  record = null,
  submitting = false,
  guideId = 'attendance-regularization-request/detail.edit',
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
    resolver: zodResolver(editRegularizationRequestSchema),
    defaultValues: {
      requested_status: '',
      leave_type: '',
      check_in_time: '09:00',
      check_out_time: '18:00',
      reason: '',
    },
  });

  const { reset, setValue, clearErrors, control } = form;
  const watchedStatus = useWatch({ control, name: 'requested_status' });

  const { data: staticUtils } = useQuery({
    queryKey: ['utils', 'my-regularization-request', 'static'],
    queryFn: () => myRegularizationRequestApi.getUtils({ static: 'true' }),
    enabled: Boolean(show),
    staleTime: 5 * 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const currentRecordStatus =
    record?.regularization_details?.requested_status || record?.requested_status || '';

  const attendanceChoices = useMemo(() => {
    const raw = staticUtils?.attendance_choices || [];
    return raw.filter(
      (choice) =>
        !EXCLUDED_SELF_SERVICE_STATUSES.includes(choice.value) ||
        choice.value === currentRecordStatus
    );
  }, [staticUtils, currentRecordStatus]);

  useEffect(() => {
    if (!show) {
      wasOpenRef.current = false;
      lastRecordIdRef.current = null;
      return;
    }

    const recordKey = record?.id ?? null;
    if (record && (!wasOpenRef.current || lastRecordIdRef.current !== recordKey)) {
      const reg = record.regularization_details || {};
      reset({
        requested_status: reg.requested_status || record.requested_status || '',
        leave_type: reg.requested_leave_type?.id ? String(reg.requested_leave_type.id) : '',
        check_in_time: extractTimeValue(reg.requested_check_in_time, '09:00'),
        check_out_time: extractTimeValue(reg.requested_check_out_time, '18:00'),
        reason: reg.reason || record.reason || '',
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
    onSubmit?.(buildEditRegularizationPayload(values, dateVal), form);
  };

  return (
    <CrudModal
      guideId={guideId}
      show={show}
      onHide={onHide}
      title="Edit Regularization Request"
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Save Changes"
    >
      <Row className="g-3">
        <Col
          md={12}
          {...guideAnchor('attendance-regularization-request/detail.edit.field.requested_status')}
        >
          <RHFDropdown
            name="requested_status"
            type="requested_status"
            label="Requested Status"
            placeholder="Select Status"
            options={attendanceChoices}
            onValueChange={handleStatusChange}
            isClearable={false}
            required
          />
        </Col>

        {watchedStatus === 'on_leave' ? (
          <Col
            md={12}
            {...guideAnchor('attendance-regularization-request/detail.edit.field.leave_type')}
          >
            <RHFDropdown
              name="leave_type"
              type="leave_policy"
              label="Leave Type"
              placeholder="Select Leave Type"
              companyId={companyId}
              utilsApi={myRegularizationRequestApi.getUtils}
              isClearable={false}
              required
            />
          </Col>
        ) : (
          <>
            <Col
              md={6}
              {...guideAnchor('attendance-regularization-request/detail.edit.field.check_in_time')}
            >
              <RHFTimePicker
                name="check_in_time"
                label="Requested Check-in Time"
                className="mb-0"
              />
            </Col>
            <Col
              md={6}
              {...guideAnchor('attendance-regularization-request/detail.edit.field.check_out_time')}
            >
              <RHFTimePicker
                name="check_out_time"
                label="Requested Check-out Time"
                className="mb-0"
              />
            </Col>
          </>
        )}

        <Col
          md={12}
          {...guideAnchor('attendance-regularization-request/detail.edit.field.reason')}
        >
          <RHFTextarea
            name="reason"
            label="Reason"
            rows={3}
            placeholder="Enter reason for regularization"
            required
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
