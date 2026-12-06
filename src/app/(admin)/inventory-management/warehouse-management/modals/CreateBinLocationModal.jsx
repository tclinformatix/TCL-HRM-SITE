'use client';

import { useEffect } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CrudModal, RHFSwitch, RHFTextInput } from '@/core';
import {
  binLocationCreateSchema,
  binLocationEditSchema,
  getDefaultBinLocationValues,
  normalizeBinLocationPayload,
} from '../config/form.config';

export default function CreateBinLocationModal({
  show,
  onHide,
  record = null,
  warehouseId = '',
  warehouseCode = '',
  warehouseName = '',
  onSubmit,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record?.id);

  const form = useForm({
    resolver: zodResolver(isEdit ? binLocationEditSchema : binLocationCreateSchema),
    defaultValues: getDefaultBinLocationValues(record, warehouseId),
  });

  useEffect(() => {
    if (show) {
      form.reset(getDefaultBinLocationValues(record, warehouseId));
    }
  }, [show, record, warehouseId, form]);

  const handleValidSubmit = (values) => {
    const payload = normalizeBinLocationPayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  const resolvedWhName = warehouseName || record?.warehouse_name || '';
  const resolvedWhCode = warehouseCode || record?.warehouse_code || '';
  const warehouseLabel = resolvedWhName
    ? `${resolvedWhCode ? `${resolvedWhCode} — ` : ''}${resolvedWhName}`
    : resolvedWhCode || '—';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Bin Location' : 'Create Bin Location'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:map-point-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Bin Location'}
      size="md"
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={12}>
          <Form.Group>
            <Form.Label>Warehouse</Form.Label>
            <Form.Control type="text" value={warehouseLabel} disabled className="bg-light" />
          </Form.Group>
        </Col>

        <Col md={12}>
          <RHFTextInput
            control={form.control}
            name="name"
            label="Bin Location Name"
            required
            placeholder="e.g. Rack A - Shelf 1"
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <RHFSwitch
            control={form.control}
            name="is_active"
            label="Is Active"
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
