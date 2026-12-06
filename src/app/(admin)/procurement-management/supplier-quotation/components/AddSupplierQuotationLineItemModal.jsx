'use client';

import { useCallback, useEffect, useMemo } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { Controller, useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFNumberInput,
  RHFTextarea,
  zodResolver,
} from '@/core';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';
import {
  SQ_LINE_ITEM_DEFAULTS,
  SQ_LINE_ITEM_SCHEMA,
  computeSqLinePreviewTotal,
  toSqLineItemPayload,
} from '../config/form.config';

export function AddSupplierQuotationLineItemModal({
  show = false,
  onHide = () => {},
  availableRfqLineItems = [],
  onSubmit = () => {},
  submitting = false,
  guideId,
}) {
  const form = useForm({
    resolver: zodResolver(SQ_LINE_ITEM_SCHEMA),
    defaultValues: SQ_LINE_ITEM_DEFAULTS,
  });

  const { control, reset, watch, formState: { errors } } = form;
  const rfqLineItemId = watch('rfq_line_item_id') || '';
  const unitPrice = watch('unit_price');
  const vatPercentage = watch('value_added_tax_percentage');
  const aitPercentage = watch('advance_income_tax_percentage');
  const discountAmount = watch('discount_amount');

  useEffect(() => {
    if (!show) return;
    reset({ ...SQ_LINE_ITEM_DEFAULTS });
  }, [show, reset]);

  const rfqItemOptions = useMemo(
    () =>
      (availableRfqLineItems || []).map((item) => {
        const val = String(
          item.id || item.rfq_line_item_id || item.rfq_line_item || ''
        );
        const name =
          item.item_name || item.item?.name || item.name || 'Unnamed Item';
        const sku = item.item_sku || item.item?.sku || item.sku || 'No SKU';
        const qty =
          item.quantity ||
          item.requested_quantity ||
          item.ordered_quantity ||
          0;
        return {
          value: val,
          label: `${name} (${sku}) - Required Qty: ${Number(qty).toFixed(3)}`,
        };
      }),
    [availableRfqLineItems]
  );

  const selectedQuantity = useMemo(() => {
    const selectedItem = (availableRfqLineItems || []).find((item) => {
      const itemId = item.id || item.rfq_line_item_id || item.rfq_line_item || '';
      return String(itemId) === String(rfqLineItemId);
    });
    return Number(selectedItem?.quantity || 0);
  }, [availableRfqLineItems, rfqLineItemId]);

  const totalPrice = useMemo(
    () =>
      computeSqLinePreviewTotal({
        quantity: selectedQuantity,
        unitPrice,
        vatPercentage,
        aitPercentage,
        discountAmount,
      }),
    [selectedQuantity, unitPrice, vatPercentage, aitPercentage, discountAmount]
  );

  const handleFormSubmit = useCallback(
    async (values) => {
      const payload = toSqLineItemPayload(values);
      return onSubmit(payload, form);
    },
    [onSubmit, form]
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Add Quotation Line Item"
      icon="solar:list-arrow-down-broken"
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Add Item"
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={12}>
          <Controller
            name="rfq_line_item_id"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={rfqItemOptions}
                value={field.value || ''}
                onChange={(e) => field.onChange(e.target.value)}
                label="RFQ Line Item"
                placeholder="Select RFQ Line Item..."
                showIcon={false}
                required
                disabled={submitting}
              />
            )}
          />
          {errors?.rfq_line_item_id && (
            <div className="text-danger small mt-1">
              {errors.rfq_line_item_id.message}
            </div>
          )}
        </Col>

        <Col md={6}>
          <RHFNumberInput
            name="unit_price"
            label="Unit Price"
            required
            step="0.001"
            min="0"
            placeholder="0.000"
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFNumberInput
            name="discount_amount"
            label="Discount Amount"
            step="0.001"
            min="0"
            placeholder="0.000"
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFNumberInput
            name="value_added_tax_percentage"
            label="VAT Percentage (%)"
            step="0.001"
            min="0"
            max="100"
            placeholder="0.000"
            disabled={submitting}
          />
        </Col>

        <Col md={6}>
          <RHFNumberInput
            name="advance_income_tax_percentage"
            label="AIT Percentage (%)"
            step="0.001"
            min="0"
            max="100"
            placeholder="0.000"
            disabled={submitting}
          />
        </Col>

        <Col md={12}>
          <Form.Group>
            <Form.Label className="fw-semibold">Total Price</Form.Label>
            <Form.Control
              type="text"
              value={totalPrice.toFixed(3)}
              readOnly
              className="bg-light fw-semibold font-monospace"
              aria-label="Calculated total price"
            />
          </Form.Group>
        </Col>

        <Col md={12}>
          <RHFTextarea
            name="notes"
            label="Notes"
            rows={2}
            placeholder="Enter notes/remarks for this offer..."
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}

export default AddSupplierQuotationLineItemModal;
