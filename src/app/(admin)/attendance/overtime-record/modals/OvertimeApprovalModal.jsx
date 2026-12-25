'use client';

import React, { useEffect, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { CrudModal, RHFTextarea, zodResolver, guideAnchor } from '@/core';
import { overtimeApprovalSchema } from '../config/form.config';

/**
 * OvertimeApprovalModal
 * Approve / Reject decision modal for pending Overtime Records.
 */
export default function OvertimeApprovalModal({
  show,
  onHide,
  approvalType = 'APPROVED',
  onSubmit,
  submitting = false,
}) {
  const isReject = approvalType === 'REJECTED';
  const wasOpenRef = useRef(false);
  const lastTypeRef = useRef(approvalType);

  const form = useForm({
    resolver: zodResolver(overtimeApprovalSchema),
    defaultValues: {
      status: approvalType,
      remarks: '',
    },
  });

  const { reset } = form;

  useEffect(() => {
    if (!show) {
      wasOpenRef.current = false;
      return;
    }
    if (!wasOpenRef.current || lastTypeRef.current !== approvalType) {
      reset({
        status: approvalType,
        remarks: '',
      });
      wasOpenRef.current = true;
      lastTypeRef.current = approvalType;
    }
  }, [show, approvalType, reset]);

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isReject ? 'Reject Overtime Record' : 'Approve Overtime Record'}
      size="md"
      form={form}
      onSubmit={(values) => onSubmit?.(values, form)}
      submitting={submitting}
      submitLabel="Confirm"
      submitVariant={isReject ? 'danger' : 'success'}
    >
      <div {...guideAnchor('overtime/detail.approval.remarks')}>
        <RHFTextarea
          name="remarks"
          label={isReject ? 'Remarks' : 'Remarks (Optional)'}
          rows={3}
          placeholder={
            isReject ? 'Please provide rejection remarks...' : 'Provide decision comments...'
          }
          required={isReject}
        />
      </div>
    </CrudModal>
  );
}
