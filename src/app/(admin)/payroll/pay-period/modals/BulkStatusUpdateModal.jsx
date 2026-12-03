'use client';

import React, { useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { CrudModal, RHFSearchableDropdown, zodResolver } from '@/core';

import { bulkStatusUpdateSchema } from '../schemas/payPeriodSchema';

export default function BulkStatusUpdateModal({
  show,
  onHide,
  onSubmit,
  selectedCount = 0,
  statusOptions = [],
  submitting = false,
}) {
  const form = useForm({
    resolver: zodResolver(bulkStatusUpdateSchema),
    defaultValues: { status: '' },
  });

  const { control, reset, handleSubmit } = form;

  useEffect(() => {
    if (show) {
      reset({ status: '' });
    }
  }, [show, reset]);

  const handleFormSubmit = handleSubmit((values) => onSubmit?.(values.status, form));

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Bulk Update Status"
      size="md"
      onSubmit={handleFormSubmit}
      submitLabel="Update Status"
      submitting={submitting}
    >
      <Row className="g-3">
        <Col md={12}>
          <div className="alert alert-info py-2 px-3 fs-13 mb-0">
            You have selected <strong>{selectedCount}</strong> pay period
            {selectedCount !== 1 ? 's' : ''} to update.
          </div>
        </Col>

        <Col md={12}>
          <RHFSearchableDropdown
            control={control}
            name="status"
            label="New Status"
            options={statusOptions}
            placeholder="Select Status"
            isClearable={false}
            required
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
