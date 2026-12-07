'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { Alert, Badge, Col, Form, Row, Spinner, Table } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFNumberInput,
  RHFTextInput,
  showToast,
} from '@/core';
import { vendorBillApi } from '../utils/vendorBillApi';
import { fmt } from '../utils/helper';
import {
  BILL_EDIT_LINE_FIELDS,
  EDIT_VENDOR_BILL_SCHEMA,
  blankValue,
  buildEditVendorBillDiffPayload,
  getEditVendorBillDefaults,
} from '../config/form.config';

const num = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : 0;
};

const lineMapFrom = (bill) =>
  Object.fromEntries(
    (bill?.line_items || []).map((l) => [
      l.id,
      Object.fromEntries(
        BILL_EDIT_LINE_FIELDS.map((f) => [
          f,
          blankValue(l[f]) ? '' : String(l[f]),
        ])
      ),
    ])
  );

const adjMapFrom = (bill) =>
  Object.fromEntries(
    (bill?.adjustments || []).map((a) => [
      a.id,
      blankValue(a.amount) ? '' : String(a.amount),
    ])
  );

const VendorBillEditModal = ({
  show = false,
  billId = null,
  record = null,
  recordId = null,
  onHide = () => {},
  onSaved = null,
  onSubmit = null,
  onSuccess = null,
  submitting = false,
  showAlert = null,
  guideId = 'vendor-bill/detail.edit',
}) => {
  const notify = showAlert || showToast;
  const resolvedId = billId || recordId || record?.id;

  const form = useForm({
    resolver: zodResolver(EDIT_VENDOR_BILL_SCHEMA),
    defaultValues: getEditVendorBillDefaults(null),
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    formState: { isSubmitting },
  } = form;

  const otherCharges = useWatch({ control, name: 'other_charges' }) || '';

  const [lines, setLines] = useState({});
  const [adjustments, setAdjustments] = useState({});
  const [error, setError] = useState('');

  const {
    data: bill,
    isFetching: loading,
    error: fetchError,
  } = useQuery({
    queryKey: ['vendor-bill-edit-detail', resolvedId],
    enabled: Boolean(show && resolvedId),
    staleTime: 0,
    queryFn: () => vendorBillApi.getById(resolvedId),
  });

  useEffect(() => {
    if (!show || !bill) return;
    reset(getEditVendorBillDefaults(bill));
    setLines(lineMapFrom(bill));
    setAdjustments(adjMapFrom(bill));
    setError('');
  }, [show, bill, reset]);

  const setLine = (id, field, value) =>
    setLines((prev) => ({
      ...prev,
      [id]: { ...prev[id], [field]: value },
    }));

  const lineItems = useMemo(() => bill?.line_items || [], [bill]);
  const billAdjustments = useMemo(() => bill?.adjustments || [], [bill]);

  const estimate = useMemo(() => {
    let goods = 0;
    let discount = 0;
    lineItems.forEach((l) => {
      const edited = lines[l.id] || {};
      goods += num(edited.billed_quantity) * num(edited.invoice_unit_price);
      discount += num(
        blankValue(edited.discount_amount)
          ? l.discount_amount
          : edited.discount_amount
      );
    });
    const adjusted = billAdjustments.reduce((sum, a) => {
      const typed = adjustments[a.id];
      const amount = blankValue(typed) ? num(a.amount) : num(typed);
      return sum + (a.direction === 'DEDUCT' ? -amount : amount);
    }, 0);
    return {
      goods,
      discount,
      adjusted,
      net: goods - discount + adjusted + num(otherCharges),
    };
  }, [lineItems, lines, billAdjustments, adjustments, otherCharges]);

  const handleValidSubmit = async (values) => {
    setError('');
    if (!bill) return;

    const badQty = lineItems.find((l) => {
      const qty = lines[l.id]?.billed_quantity;
      return !blankValue(qty) && num(qty) <= 0;
    });
    if (badQty) {
      setError(`Line ${badQty.line_no}: billed quantity must be greater than zero.`);
      return;
    }

    const badDiscount = lineItems.find(
      (l) => num(lines[l.id]?.discount_amount) < 0
    );
    if (badDiscount) {
      setError(`Line ${badDiscount.line_no}: discount cannot be negative.`);
      return;
    }

    const badAdjustment = billAdjustments.find((a) => {
      const typed = adjustments[a.id];
      return (
        !blankValue(typed) &&
        (!Number.isFinite(parseFloat(typed)) || parseFloat(typed) < 0)
      );
    });
    if (badAdjustment) {
      setError(`${badAdjustment.name}: amount must be zero or more.`);
      return;
    }

    const payload = buildEditVendorBillDiffPayload(
      values,
      bill,
      lines,
      adjustments
    );
    if (Object.keys(payload).length === 0) {
      setError('Nothing has changed.');
      return;
    }

    if (onSubmit) {
      await onSubmit(payload, form);
      return;
    }

    const saved = await vendorBillApi.update(resolvedId, payload);
    notify('Vendor Bill updated', 'success');
    onSaved?.(saved?.data ?? saved);
    onSuccess?.();
    onHide?.();
  };

  const busy = Boolean(submitting || isSubmitting);
  const displayError = error || fetchError?.message || '';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={
        <span className="d-flex align-items-center gap-2">
          <span>Edit Vendor Bill</span>
          {bill?.bill_no && (
            <span className="font-monospace fs-16 text-muted">
              {bill.bill_no}
            </span>
          )}
          {bill?.status && (
            <Badge bg="secondary">{bill.status_display || bill.status}</Badge>
          )}
        </span>
      }
      size="xl"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={busy}
      submitDisabled={loading || !bill}
      submitLabel="Save Changes"
      submitIcon="solar:diskette-broken"
      guideId={guideId}
      extraFooterContent={
        <span className="fw-semibold fs-13">
          <Badge bg="info" className="me-2">
            {lineItems.length} line(s)
          </Badge>
          Est. before tax: {fmt(estimate.net)}
          <span className="text-muted small ms-1">
            (goods {fmt(estimate.goods)} − discount {fmt(estimate.discount)} ±
            adjustments {fmt(estimate.adjusted)}; VAT/AIT recomputed on save)
          </span>
        </span>
      }
    >
      {displayError && <Alert variant="danger">{displayError}</Alert>}

      {loading || !bill ? (
        <div className="text-center py-5">
          <Spinner animation="border" size="sm" className="me-2" />
          Loading bill…
        </div>
      ) : (
        <Row className="g-3">
          <Col xs={12}>
            <div className="small text-muted">
              Supplier{' '}
              <span className="fw-semibold text-dark">
                {bill.supplier_name || '—'}
              </span>
              {' · '}PO{' '}
              <span className="fw-semibold text-dark font-monospace">
                {bill.po_no || '—'}
              </span>
              {' · '}Type{' '}
              <span className="fw-semibold text-dark">
                {bill.bill_type_display || bill.bill_type}
              </span>
              <span className="ms-1">— fixed when the bill was created.</span>
            </div>
          </Col>

          <Col md={4}>
            <RHFTextInput
              name="supplier_invoice_no"
              label="Supplier Invoice No"
              placeholder="e.g. INV-2026-001"
              required
            />
          </Col>

          <Col md={4}>
            <RHFDatePicker
              name="supplier_invoice_date"
              label="Invoice Date"
              required
            />
          </Col>

          <Col md={4}>
            <RHFDatePicker
              name="supplier_invoice_received_date"
              label="Invoice Received Date"
            />
          </Col>

          <Col md={4}>
            <RHFNumberInput
              name="exchange_rate"
              label="Exchange Rate"
              step="0.000001"
              min="0"
              placeholder="from PO"
            />
          </Col>

          <Col md={4}>
            <RHFNumberInput
              name="other_charges"
              label="Unplanned Charges (price variance)"
              step="0.001"
              min="0"
              placeholder="0.000"
            />
          </Col>

          <Col md={4}>
            <RHFTextInput name="remarks" label="Remarks" />
          </Col>

          <Col xs={12}>
            <div className="border rounded p-2 bg-light-subtle">
              <div className="small text-muted mb-2">
                Billed lines — the GRN receipts this bill was raised against. To
                bill a different receipt, reject this draft and raise a new
                bill.
              </div>
              {lineItems.length === 0 ? (
                <div className="text-muted p-2">
                  This bill has no line items.
                </div>
              ) : (
                <div className="table-responsive">
                  <Table size="sm" className="align-middle mb-0">
                    <thead>
                      <tr>
                        <th style={{ width: 40 }}>#</th>
                        <th>Item</th>
                        <th>GRN</th>
                        <th className="text-end">Received</th>
                        <th className="text-end" style={{ width: 120 }}>
                          Bill Qty
                        </th>
                        <th className="text-end" style={{ width: 130 }}>
                          Inv. Price
                        </th>
                        <th
                          className="text-end"
                          style={{ width: 120 }}
                          title="Clear the box and the PO share follows the billed quantity you set"
                        >
                          Discount
                        </th>
                        <th className="text-end" style={{ width: 90 }}>
                          VAT %
                        </th>
                        <th className="text-end" style={{ width: 90 }}>
                          AIT %
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {lineItems.map((l) => {
                        const edited = lines[l.id] || {};
                        return (
                          <tr key={l.id}>
                            <td className="font-monospace text-muted">
                              {l.line_no ?? '—'}
                            </td>
                            <td>{l.item_name || l.item || '—'}</td>
                            <td className="small text-muted">
                              {l.grn_no || '—'}
                            </td>
                            <td className="text-end">
                              {fmt(l.received_quantity)}
                            </td>
                            <td className="text-end">
                              <Form.Control
                                size="sm"
                                type="number"
                                step="0.001"
                                min="0"
                                value={edited.billed_quantity ?? ''}
                                onChange={(e) =>
                                  setLine(l.id, 'billed_quantity', e.target.value)
                                }
                              />
                            </td>
                            <td className="text-end">
                              <Form.Control
                                size="sm"
                                type="number"
                                step="0.000001"
                                min="0"
                                placeholder={
                                  l.po_unit_price != null
                                    ? fmt(l.po_unit_price)
                                    : ''
                                }
                                value={edited.invoice_unit_price ?? ''}
                                onChange={(e) =>
                                  setLine(
                                    l.id,
                                    'invoice_unit_price',
                                    e.target.value
                                  )
                                }
                              />
                            </td>
                            <td className="text-end">
                              <Form.Control
                                size="sm"
                                type="number"
                                step="0.001"
                                min="0"
                                title={
                                  l.expected_discount_amount != null
                                    ? `PO share: ${fmt(
                                        l.expected_discount_amount
                                      )}`
                                    : undefined
                                }
                                placeholder={
                                  l.expected_discount_amount != null
                                    ? fmt(l.expected_discount_amount)
                                    : 'PO'
                                }
                                value={edited.discount_amount ?? ''}
                                onChange={(e) =>
                                  setLine(
                                    l.id,
                                    'discount_amount',
                                    e.target.value
                                  )
                                }
                              />
                            </td>
                            <td className="text-end">
                              <Form.Control
                                size="sm"
                                type="number"
                                step="0.01"
                                min="0"
                                value={edited.vat_percentage ?? ''}
                                onChange={(e) =>
                                  setLine(l.id, 'vat_percentage', e.target.value)
                                }
                              />
                            </td>
                            <td className="text-end">
                              <Form.Control
                                size="sm"
                                type="number"
                                step="0.01"
                                min="0"
                                value={edited.ait_percentage ?? ''}
                                onChange={(e) =>
                                  setLine(l.id, 'ait_percentage', e.target.value)
                                }
                              />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </Table>
                </div>
              )}
            </div>
          </Col>

          {billAdjustments.length > 0 && (
            <Col xs={12}>
              <div className="border rounded p-2">
                <div className="small text-muted mb-2">
                  PO charges &amp; deductions for the billed quantity — clear a
                  box to follow the PO; type the invoiced amount if the supplier
                  billed a different figure (the difference shows as a
                  variance).
                </div>
                <Table size="sm" className="align-middle mb-0">
                  <thead>
                    <tr>
                      <th>Adjustment</th>
                      <th>Treatment</th>
                      <th className="text-end">Per PO</th>
                      <th className="text-end" style={{ width: 160 }}>
                        Invoiced
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {billAdjustments.map((a) => (
                      <tr key={a.id}>
                        <td>
                          <span
                            className={`font-monospace fw-bold me-1 ${
                              a.direction === 'DEDUCT'
                                ? 'text-danger'
                                : 'text-success'
                            }`}
                          >
                            {a.direction === 'DEDUCT' ? '−' : '+'}
                          </span>
                          {a.name}
                        </td>
                        <td className="small text-muted">
                          {a.in_item_cost
                            ? 'In item cost (clears GR-IR)'
                            : 'Not in item cost (expense account)'}
                        </td>
                        <td className="text-end font-monospace">
                          {fmt(a.expected_amount)}
                        </td>
                        <td className="text-end">
                          <Form.Control
                            size="sm"
                            type="number"
                            step="0.001"
                            min="0"
                            placeholder={fmt(a.expected_amount)}
                            value={adjustments[a.id] ?? ''}
                            onChange={(e) =>
                              setAdjustments((prev) => ({
                                ...prev,
                                [a.id]: e.target.value,
                              }))
                            }
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            </Col>
          )}
        </Row>
      )}
    </CrudModal>
  );
};

export default VendorBillEditModal;
