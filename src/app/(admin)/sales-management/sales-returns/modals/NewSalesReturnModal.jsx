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
  handleFormError,
  readEventValue,
  showToast,
  todayDhaka,
  zodResolver,
} from '@/core';
import { RETURN_CONDITIONS, returnCap } from '@/components/sales/salesHelpers';
import { salesReturnCrudApi } from '../../_shared/salesO2cApi';

const NEW_RETURN_SCHEMA = z
  .object({
    return_date: z.string().trim().min(1, 'Return date is required.'),
    warehouse: z.string().optional().default(''),
    reason: z.string().optional().default(''),
    lines: z.array(z.any()).default([]),
  })
  .superRefine((vals, ctx) => {
    const chosen = (vals.lines || []).filter((l) => Number(l?.quantity) > 0);
    if (chosen.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['lines'],
        message: 'Enter a return quantity for at least one line.',
      });
      return;
    }
    chosen.forEach((l) => {
      const idx = (vals.lines || []).indexOf(l);
      if (Number(l.quantity) > Number(l.returnable)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['lines', idx, 'quantity'],
          message: `Cannot exceed returnable quantity (${l.returnable}).`,
        });
      }
    });
  });

/**
 * Take goods back from a delivery. With `invoiceId` the lines are the ones billed on that invoice
 * and receiving them raises a credit note; without it only delivered, unbilled goods can come back.
 */
const NewSalesReturnModal = ({
  show = false,
  onHide = () => {},
  company = '',
  deliveryId,
  invoiceId = null,
  onCreated,
}) => {
  const form = useForm({
    resolver: zodResolver(NEW_RETURN_SCHEMA),
    defaultValues: {
      return_date: todayDhaka(),
      warehouse: '',
      reason: '',
      lines: [],
    },
  });

  const {
    control,
    setValue,
    reset,
    formState: { isSubmitting },
  } = form;

  const { data: linesRes, isLoading: loadingLines } = useQuery({
    queryKey: ['sales-return-returnable-lines', deliveryId, invoiceId],
    enabled: Boolean(show && deliveryId),
    queryFn: () =>
      salesReturnCrudApi.returnableLines(deliveryId, invoiceId || undefined),
  });

  const { data: lookupsRes, isLoading: loadingLookups } = useQuery({
    queryKey: ['sales-return-lookups', company],
    enabled: Boolean(show && company),
    staleTime: 60_000,
    queryFn: () => salesReturnCrudApi.getLookups(company),
  });

  const warehouses = useMemo(
    () =>
      (lookupsRes?.data?.warehouses || []).map((w) => ({
        value: String(w.id),
        label: `${w.name} (${w.code})`,
      })),
    [lookupsRes]
  );

  const availableLines = useMemo(
    () => (linesRes?.data || []).filter((l) => returnCap(l) > 0),
    [linesRes]
  );

  const initializedKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initializedKeyRef.current = null;
      return;
    }
    if (!linesRes) return;
    const key = `${deliveryId || ''}:${invoiceId || ''}`;
    if (initializedKeyRef.current === key) return;
    initializedKeyRef.current = key;
    reset({
      return_date: todayDhaka(),
      warehouse: '',
      reason: '',
      lines: availableLines.map((l) => ({
        delivery_line: l.id,
        item_name: l.item_name,
        delivered: Number(l.delivered ?? 0),
        uom_symbol: l.uom_symbol || '',
        returnable: returnCap(l),
        unit_price: l.unit_price ?? 0,
        quantity: '',
        condition: 'GOOD',
      })),
    });
  }, [show, deliveryId, invoiceId, linesRes, availableLines, reset]);

  const watchedLines = useWatch({ control, name: 'lines' }) || [];
  const chosen = watchedLines.filter((l) => Number(l?.quantity) > 0);
  const exceedsCap = chosen.some(
    (l) => Number(l.quantity) > Number(l.returnable)
  );

  const columns = useMemo(
    () => [
      {
        key: 'item_name',
        name: 'item_name',
        label: 'Item',
        type: 'readonly',
        minWidth: 180,
      },
      {
        key: 'delivered',
        name: 'delivered',
        label: 'Delivered',
        type: 'computed',
        align: 'end',
        monospace: true,
        minWidth: 100,
        compute: (row) => `${row.delivered} ${row.uom_symbol || ''}`.trim(),
      },
      {
        key: 'returnable',
        name: 'returnable',
        label: 'Can Return',
        type: 'readonly',
        align: 'end',
        monospace: true,
        minWidth: 96,
      },
      ...(invoiceId
        ? [
            {
              key: 'unit_price',
              name: 'unit_price',
              label: 'Price',
              type: 'computed',
              align: 'end',
              isMoney: true,
              minWidth: 100,
              compute: (row) => Number(row.unit_price || 0),
            },
          ]
        : []),
      {
        key: 'quantity',
        name: 'quantity',
        label: 'Return Qty',
        type: 'quantity',
        minWidth: 120,
        maxField: 'returnable',
        step: '0.001',
      },
      {
        key: 'condition',
        name: 'condition',
        label: 'Condition',
        type: 'select',
        minWidth: 195,
        isClearable: false,
        options: RETURN_CONDITIONS,
      },
    ],
    [invoiceId]
  );

  const handleValidSubmit = async (vals) => {
    const selectedLines = (vals.lines || []).filter(
      (l) => Number(l?.quantity) > 0
    );
    try {
      const res = await salesReturnCrudApi.create({
        delivery: deliveryId,
        invoice: invoiceId || null,
        return_date: vals.return_date,
        reason: vals.reason,
        warehouse: vals.warehouse || null,
        lines: selectedLines.map((l) => ({
          delivery_line: l.delivery_line,
          quantity: l.quantity,
          condition: l.condition || 'GOOD',
        })),
      });
      showToast(res?.message || 'Return created', 'success');
      onCreated?.(res?.data ?? res);
    } catch (err) {
      handleFormError(err, form, 'Could not create the return');
    }
  };

  const loading = Boolean(loadingLines || loadingLookups);

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Return Goods"
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Create Return"
      submitting={isSubmitting}
      loading={loading}
      submitDisabled={!chosen.length || exceedsCap}
    >
      <Row className="g-2 mb-3">
        <Col md={4}>
          <RHFDatePicker name="return_date" label="Return Date" required />
        </Col>
        <Col md={4}>
          <Form.Group>
            <Form.Label className="text-dark fs-12 mb-1 fw-semibold">
              Back Into Warehouse
            </Form.Label>
            <Controller
              control={control}
              name="warehouse"
              render={({ field }) => (
                <UniversalSearchableDropdown
                  showIcon={false}
                  value={field.value || ''}
                  placeholder="Same as delivery"
                  options={warehouses}
                  onChange={(e) => field.onChange(readEventValue(e))}
                />
              )}
            />
            <Form.Text className="text-muted fs-11">
              Blank: the warehouse the goods left from.
            </Form.Text>
          </Form.Group>
        </Col>
        <Col md={4}>
          <RHFTextInput
            name="reason"
            label="Reason"
            placeholder="e.g. Damaged in transit"
          />
        </Col>
      </Row>

      {!loading && availableLines.length === 0 ? (
        <Alert variant="info" className="fs-13 mb-0">
          {invoiceId
            ? 'Everything billed on this invoice has already been taken back.'
            : 'Nothing delivered and unbilled is left to take back. Return billed goods from their invoice.'}
        </Alert>
      ) : (
        <RHFLineItemsGrid
          control={control}
          setValue={setValue}
          name="lines"
          mode="editable"
          columns={columns}
          allowAdd={false}
          allowRemove={false}
          showIndex={false}
          emptyText="No returnable lines."
        />
      )}

      {invoiceId && (
        <div className="fs-11 text-muted mt-2">
          Receiving the return puts the stock back at its original cost and
          raises a draft credit note at these prices.
        </div>
      )}
    </CrudModal>
  );
};

export default NewSalesReturnModal;
