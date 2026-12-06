'use client';

import { useEffect } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { CrudModal, RHFTextInput } from '@/core';
import { cloneItemSchema } from '../config/form.config';

export default function CloneItemModal({
  show,
  onHide,
  onSubmit,
  item = null,
  submitting = false,
  guideId,
}) {
  const form = useForm({
    resolver: zodResolver(cloneItemSchema),
    defaultValues: { new_name: '' },
  });

  useEffect(() => {
    if (show && item) {
      form.reset({
        new_name: item.name ? `${item.name} (Copy)` : '',
      });
    }
  }, [show, item, form]);

  const handleValidSubmit = (values) => {
    const trimmed = String(values?.new_name || '').trim();
    onSubmit?.({ new_name: trimmed || undefined }, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Clone Item"
      icon="solar:copy-broken"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel="Clone Item"
      size="md"
      guideId={guideId}
    >
      <div className="mb-3">
        <span className="text-muted">You are cloning item: </span>
        <strong className="text-dark">
          {item?.name} {item?.sku ? `(${item.sku})` : ''}
        </strong>
      </div>
      <Row className="g-3">
        <Col md={12}>
          <RHFTextInput
            control={form.control}
            name="new_name"
            label="New Name (Optional)"
            placeholder="Leave blank to use original name"
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
