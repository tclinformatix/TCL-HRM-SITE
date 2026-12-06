'use client';

import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Alert, Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFNumberInput,
  RHFTextarea,
  IconifyIcon,
} from '@/core';
import { formatCeil3Decimals } from '@/utils/numberFormatter';
import {
  recordConsumptionSchema,
  normalizeConsumptionPayload,
} from '../../config/form.config';

const fmt = (v) => formatCeil3Decimals(v);
const toNum = (v) => Number(v) || 0;

/**
 * Record manual consumption directly against a BOQ budgeting line.
 * Positive quantity consumes (depletes available); negative releases.
 */
export default function RecordConsumptionModal({
  show,
  item,
  onHide,
  onSave,
  submitting = false,
}) {
  const form = useForm({
    resolver: zodResolver(recordConsumptionSchema),
    defaultValues: { quantity: '', note: '' },
  });

  const { reset, watch } = form;
  const watchedQuantity = watch('quantity');

  useEffect(() => {
    if (show) {
      reset({ quantity: '', note: '' });
    }
  }, [show, item?.id, reset]);

  const planned = toNum(item?.planned_quantity);
  const consumed = toNum(item?.consumption);
  const currentAvailable =
    item?.available != null ? toNum(item.available) : planned - consumed;

  const parsedDelta =
    watchedQuantity === '' || watchedQuantity === '-' ? 0 : toNum(watchedQuantity);
  const hasNonZeroDelta =
    watchedQuantity !== '' && watchedQuantity !== '-' && parsedDelta !== 0;

  const projectedConsumed = Math.max(0, consumed + parsedDelta);
  const projectedAvailable = planned - projectedConsumed;
  const overBudget = planned > 0 && projectedConsumed > planned;

  const itemName = item?.boq_item?.name || '—';
  const uom = item?.boq_item?.base_uom_name || '';

  const handleFormSubmit = (values) => {
    return onSave?.(normalizeConsumptionPayload(values), form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Record Consumption"
      icon="solar:cart-large-minimalistic-broken"
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Record Consumption"
      submitDisabled={!hasNonZeroDelta}
    >
      <div className="mb-3">
        <div className="fw-semibold">{itemName}</div>
        {uom && <div className="text-muted small">Unit: {uom}</div>}
      </div>

      <Row className="g-2 mb-3 text-center">
        <Col xs={4}>
          <div className="border rounded p-2">
            <div className="text-muted text-uppercase" style={{ fontSize: '0.62rem' }}>
              Planned
            </div>
            <div className="fw-semibold">{fmt(planned)}</div>
          </div>
        </Col>
        <Col xs={4}>
          <div className="border rounded p-2">
            <div className="text-muted text-uppercase" style={{ fontSize: '0.62rem' }}>
              Consumed
            </div>
            <div className="fw-semibold">{fmt(consumed)}</div>
          </div>
        </Col>
        <Col xs={4}>
          <div className="border rounded p-2">
            <div className="text-muted text-uppercase" style={{ fontSize: '0.62rem' }}>
              Available
            </div>
            <div className="fw-semibold text-primary">{fmt(currentAvailable)}</div>
          </div>
        </Col>
      </Row>

      <div className="mb-3">
        <RHFNumberInput
          name="quantity"
          label="Consumption Quantity"
          required
          step="0.001"
          placeholder="Positive to consume, negative to release"
          helpText="Enter a negative value to release previously recorded consumption."
        />
      </div>

      <div className="mb-2">
        <RHFTextarea
          name="note"
          label="Note"
          rows={2}
          placeholder="Reason for this adjustment (optional)"
        />
      </div>

      {hasNonZeroDelta && (
        <div className="d-flex justify-content-between align-items-center rounded p-2 bg-light mt-2">
          <span className="text-muted small">Resulting available</span>
          <span
            className={`fw-semibold ${projectedAvailable < 0 ? 'text-danger' : 'text-dark'}`}
          >
            {fmt(projectedAvailable)}
          </span>
        </div>
      )}

      {overBudget && (
        <Alert variant="warning" className="py-2 mt-2 mb-0 small">
          <IconifyIcon icon="solar:danger-triangle-broken" className="me-1" />
          This exceeds the planned quantity. It will still be recorded (over-budget).
        </Alert>
      )}
    </CrudModal>
  );
}
