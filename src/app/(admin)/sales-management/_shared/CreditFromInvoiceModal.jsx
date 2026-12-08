'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFLineItemsGrid,
  RHFTextInput,
  UniversalSearchableDropdown,
  formatAmount,
  handleFormError,
  readEventValue,
  showToast,
  todayDhaka,
  zodResolver,
} from '@/core';
import { CREDIT_NOTE_REASONS } from '@/components/sales/salesHelpers';
import { creditNoteCrudApi } from './salesO2cApi';

const CREDITABLE_REASONS = CREDIT_NOTE_REASONS.filter(
  (r) => r.value !== 'RETURN'
);

const CREDIT_FROM_INVOICE_SCHEMA = z
  .object({
    reason: z.string().trim().min(1, 'Reason is required.'),
    document_date: z.string().trim().min(1, 'Date is required.'),
    notes: z.string().optional().default(''),
    lines: z.array(z.any()).default([]),
  })
  .superRefine((vals, ctx) => {
    const chosen = (vals.lines || []).filter((l) => Number(l?.credit_qty) > 0);
    if (chosen.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['lines'],
        message: 'Enter a credit quantity for at least one line.',
      });
      return;
    }
    chosen.forEach((l) => {
      const idx = (vals.lines || []).indexOf(l);
      if (Number(l.credit_qty) > Number(l.billed_qty)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['lines', idx, 'credit_qty'],
          message: `Cannot exceed billed quantity (${l.billed_qty}).`,
        });
      }
    });
  });

/** Credit chosen lines of a posted invoice at the invoice's own prices. */
const CreditFromInvoiceModal = ({
  show = false,
  onHide = () => {},
  invoiceId,
  onCreated,
}) => {
  const form = useForm({
    resolver: zodResolver(CREDIT_FROM_INVOICE_SCHEMA),
    defaultValues: {
      reason: 'PRICE_ADJUSTMENT',
      document_date: todayDhaka(),
      notes: '',
      lines: [],
    },
  });

  const {
    control,
    setValue,
    reset,
    formState: { isSubmitting },
  } = form;

  const { data: res, isLoading } = useQuery({
    queryKey: ['credit-note-creditable-lines', invoiceId],
    enabled: Boolean(show && invoiceId),
    queryFn: () => creditNoteCrudApi.creditableLines(invoiceId),
  });

  const creditableData = res?.data || null;

  const initializedKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initializedKeyRef.current = null;
      return;
    }
    if (!creditableData) return;
    const key = String(invoiceId || '');
    if (initializedKeyRef.current === key) return;
    initializedKeyRef.current = key;
    reset({
      reason: 'PRICE_ADJUSTMENT',
      document_date: todayDhaka(),
      notes: '',
      lines: (creditableData.lines || []).map((l) => ({
        invoice_line: l.id,
        item_name: l.item_name,
        billed_qty: Number(l.quantity ?? 0),
        uom_symbol: l.uom_symbol || '',
        unit_price: l.unit_price ?? 0,
        credited: Number(l.credited ?? 0),
        credit_qty: '',
      })),
    });
  }, [show, invoiceId, creditableData, reset]);

  const watchedLines = useWatch({ control, name: 'lines' }) || [];
  const chosen = watchedLines.filter((l) => Number(l?.credit_qty) > 0);
  const overLimit = chosen.some(
    (l) => Number(l.credit_qty) > Number(l.billed_qty)
  );

  const columns = useMemo(
    () => [
      {
        key: 'item_name',
        name: 'item_name',
        label: 'Item',
        type: 'readonly',
        minWidth: 190,
      },
      {
        key: 'billed_qty',
        name: 'billed_qty',
        label: 'Billed',
        type: 'computed',
        align: 'end',
        monospace: true,
        minWidth: 100,
        compute: (row) => `${row.billed_qty} ${row.uom_symbol || ''}`.trim(),
      },
      {
        key: 'unit_price',
        name: 'unit_price',
        label: 'Price',
        type: 'computed',
        align: 'end',
        isMoney: true,
        minWidth: 105,
        compute: (row) => Number(row.unit_price || 0),
      },
      {
        key: 'credited',
        name: 'credited',
        label: 'Credited',
        type: 'readonly',
        align: 'end',
        monospace: true,
        minWidth: 90,
      },
      {
        key: 'credit_qty',
        name: 'credit_qty',
        label: 'Credit Qty',
        type: 'quantity',
        minWidth: 130,
        maxField: 'billed_qty',
        step: '0.001',
      },
    ],
    []
  );

  const handleValidSubmit = async (vals) => {
    const selectedLines = (vals.lines || []).filter(
      (l) => Number(l?.credit_qty) > 0
    );
    try {
      const response = await creditNoteCrudApi.fromInvoice({
        invoice: invoiceId,
        reason: vals.reason,
        document_date: vals.document_date,
        notes: vals.notes,
        lines: selectedLines.map((l) => ({
          invoice_line: l.invoice_line,
          quantity: l.credit_qty,
        })),
      });
      showToast(response?.message || 'Credit note created', 'success');
      onCreated?.(response?.data ?? response);
    } catch (err) {
      handleFormError(err, form, 'Could not create the credit note');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Credit Note from Invoice"
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Create Credit Note"
      submitting={isSubmitting}
      loading={isLoading}
      submitDisabled={!chosen.length || overLimit}
    >
      <Row className="g-2 mb-3">
        <Col md={4}>
          <Form.Group>
            <Form.Label className="text-dark fs-12 mb-1 fw-semibold">
              Reason <span className="text-danger">*</span>
            </Form.Label>
            <Controller
              control={control}
              name="reason"
              render={({ field }) => (
                <UniversalSearchableDropdown
                  showIcon={false}
                  isClearable={false}
                  value={field.value || ''}
                  options={CREDITABLE_REASONS}
                  onChange={(e) => field.onChange(readEventValue(e))}
                />
              )}
            />
          </Form.Group>
        </Col>
        <Col md={4}>
          <RHFDatePicker name="document_date" label="Date" required />
        </Col>
        <Col md={4}>
          <RHFTextInput name="notes" label="Notes" />
        </Col>
      </Row>

      {creditableData && (
        <Alert variant="light" className="fs-12 py-2">
          Up to {formatAmount(creditableData.room)} of this invoice can still be
          credited. Returned goods are credited from their sales return.
        </Alert>
      )}

      <RHFLineItemsGrid
        control={control}
        setValue={setValue}
        name="lines"
        mode="editable"
        columns={columns}
        allowAdd={false}
        allowRemove={false}
        showIndex={false}
        emptyText="No creditable lines on this invoice."
      />
    </CrudModal>
  );
};

export default CreditFromInvoiceModal;
