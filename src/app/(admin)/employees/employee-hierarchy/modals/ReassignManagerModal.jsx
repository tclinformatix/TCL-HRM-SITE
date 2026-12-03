'use client';

import React, { useEffect } from 'react';
import { Alert, Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFDropdown,
  RHFSwitch,
  zodResolver,
  subAnchor,
} from '@/core';

import { hierarchyApi } from '../utils/hierarchyApi';
import {
  buildReassignManagerPayload,
  reassignManagerSchema,
} from '../schemas/hierarchySchema';

/**
 * Reassign all direct reports from a departing/changing manager to another.
 * Also opened from the integrity check's "Reassign" button with the manager pre-filled.
 */
export default function ReassignManagerModal({
  show,
  onHide,
  onSubmit,
  company,
  presetFromManagerId = '',
  submitting = false,
  error = null,
}) {
  const guideId = 'employee-hierarchy.reassign';

  const form = useForm({
    resolver: zodResolver(reassignManagerSchema),
    defaultValues: {
      from_manager: '',
      to_manager: '',
      leave_unassigned: false,
    },
  });

  const { reset, watch, setValue, formState } = form;
  const leaveUnassigned = Boolean(watch('leave_unassigned'));

  useEffect(() => {
    if (!show) return;
    reset({
      from_manager: presetFromManagerId ? String(presetFromManagerId) : '',
      to_manager: '',
      leave_unassigned: false,
    });
  }, [show, presetFromManagerId, reset]);

  const serverError =
    error ||
    formState.errors?.root?.serverError?.message ||
    formState.errors?.non_field_errors?.message ||
    null;

  const handleValidSubmit = (values) => {
    const payload = buildReassignManagerPayload(values);
    onSubmit(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Reassign Direct Reports"
      titleIcon="solar:transfer-horizontal-broken"
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel="Reassign"
      guideId={guideId}
    >
      {serverError && (
        <Alert variant="danger" className="mb-3">
          {serverError}
        </Alert>
      )}

      <p className="text-muted fs-13 mb-3">
        Moves everyone currently reporting to the selected manager to a new manager.
        Indirect reports stay with their own managers; only the direct line changes.
      </p>

      <Row className="g-3">
        <Col md={6} {...subAnchor(guideId, 'field.current_manager')}>
          <RHFDropdown
            name="from_manager"
            type="employee"
            label="Current Manager"
            utilsApi={hierarchyApi.getUtils}
            companyId={company}
            placeholder="Select current manager..."
            required
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.new_manager')}>
          <RHFDropdown
            name="to_manager"
            type="employee"
            label="New Manager"
            utilsApi={hierarchyApi.getUtils}
            companyId={company}
            placeholder={
              leaveUnassigned
                ? 'No manager (leaving reports unassigned)'
                : 'Select new manager...'
            }
            disabled={leaveUnassigned}
            required={!leaveUnassigned}
            isClearable
          />
        </Col>

        <Col xs={12} {...subAnchor(guideId, 'field.leave_unassigned')}>
          <RHFSwitch
            name="leave_unassigned"
            label="Leave the reports with no manager for now"
            onChange={(checked) => {
              if (checked) {
                setValue('to_manager', '', { shouldValidate: true });
              }
            }}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
