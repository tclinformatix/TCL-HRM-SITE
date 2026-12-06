'use client';

import { useEffect, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFNumberInput,
  RHFTextarea,
  showToast,
  zodResolver,
} from '@/core';
import { GRN_LINE_EDIT_SCHEMA } from '../config/form.config';

export function GrnLineEditorModal({
  show,
  onHide,
  lineItem = null,
  onSubmit,
  submitting = false,
}) {
  const defaultValues = useMemo(
    () => ({
      received_quantity: lineItem?.received_quantity ?? '',
      challan_quantity: lineItem?.challan_quantity ?? '',
      transport_cost: lineItem?.transport_cost ?? '0.00',
      load_unload_cost: lineItem?.load_unload_cost ?? '0.00',
      remarks: lineItem?.remarks ?? '',
    }),
    [lineItem]
  );

  const form = useForm({
    resolver: zodResolver(GRN_LINE_EDIT_SCHEMA),
    defaultValues,
  });

  useEffect(() => {
    if (show) {
      form.reset(defaultValues);
    }
  }, [show, defaultValues, form]);

  const handleFormSubmit = async (values) => {
    const qty = Number(values.received_quantity);
    const maxQty = Number(lineItem?.po_ordered_quantity || lineItem?.ordered_quantity || 0);
    if (maxQty > 0 && qty > maxQty) {
      showToast(`Received quantity cannot exceed ordered quantity (${maxQty}).`, 'warning');
      return;
    }

    const payload = {
      received_quantity: String(qty.toFixed(3)),
      challan_quantity:
        values.challan_quantity === '' || values.challan_quantity == null
          ? null
          : String(Number(values.challan_quantity).toFixed(3)),
      transport_cost: String(Number(values.transport_cost || 0).toFixed(3)),
      load_unload_cost: String(Number(values.load_unload_cost || 0).toFixed(3)),
      remarks: values.remarks?.trim() || null,
    };

    await onSubmit(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && onHide?.()}
      title={lineItem ? `Edit Line #${lineItem.line_no || ''} — ${lineItem.item_name || ''}` : 'Edit Line Item'}
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Save Line"
    >
      <Row className="gy-3">
        <Col xs={12} sm={6}>
          <RHFNumberInput
            name="received_quantity"
            label="Received Qty"
            required
            step="0.001"
            min={0.001}
          />
        </Col>
        <Col xs={12} sm={6}>
          <RHFNumberInput
            name="challan_quantity"
            label="Challan Qty"
            step="0.001"
            min={0}
            placeholder="Optional"
          />
        </Col>
        <Col xs={12} sm={6}>
          <RHFNumberInput
            name="transport_cost"
            label="Third-Party Transport"
            step="0.001"
            min={0}
          />
        </Col>
        <Col xs={12} sm={6}>
          <RHFNumberInput
            name="load_unload_cost"
            label="Load / Unload Cost"
            step="0.001"
            min={0}
          />
        </Col>
        <Col xs={12}>
          <RHFTextarea name="remarks" label="Remarks" rows={2} placeholder="Enter remarks…" />
        </Col>
      </Row>
    </CrudModal>
  );
}

export default GrnLineEditorModal;
