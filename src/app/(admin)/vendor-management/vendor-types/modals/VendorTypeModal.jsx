'use client';

import { useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CrudModal,
  RHFTextInput,
  RHFTextarea,
  RHFSwitch,
  subAnchor,
} from '@/core';
import {
  VENDOR_TYPE_DEFAULTS,
  vendorTypeSchema,
  normalizeVendorTypePayload,
} from '../config/form.config';

const VendorTypeModal = ({
  show = false,
  onHide,
  record = null,
  onSubmit,
  submitting = false,
  guideId,
}) => {
  const isEdit = Boolean(record);

  const form = useForm({
    resolver: zodResolver(vendorTypeSchema),
    defaultValues: VENDOR_TYPE_DEFAULTS,
  });

  useEffect(() => {
    if (!show) return;
    if (record) {
      form.reset({
        name: record.name || '',
        description: record.description || '',
        is_active: record.is_active !== false,
      });
    } else {
      form.reset(VENDOR_TYPE_DEFAULTS);
    }
  }, [show, record, form]);

  const handleValidSubmit = (values) => {
    onSubmit?.(normalizeVendorTypePayload(values), form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Vendor Type' : 'Create Vendor Type'}
      size="md"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Vendor Type'}
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={12} {...subAnchor(guideId, 'field.name')}>
          <RHFTextInput
            name="name"
            label="Name"
            placeholder="e.g. Raw Material Supplier"
            required
          />
        </Col>
        <Col md={12} {...subAnchor(guideId, 'field.description')}>
          <RHFTextarea
            name="description"
            label="Description"
            rows={2}
            placeholder="e.g. Supplies raw materials"
          />
        </Col>
        <Col md={12} {...subAnchor(guideId, 'field.is_active')}>
          <RHFSwitch name="is_active" label="Active" />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default VendorTypeModal;
