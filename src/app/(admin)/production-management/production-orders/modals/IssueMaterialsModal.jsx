'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import {
  AppButton,
  CrudModal,
  RHFCheckbox,
  RHFDatePicker,
  RHFLineItemsGrid,
  RHFTextInput,
  handleFormError,
  showToast,
  todayDhaka,
  zodResolver,
} from '@/core';
import { productionIssueApi } from '@/components/production/productionApi';
import {
  labelOf,
  outstandingQuantity,
} from '@/components/production/productionHelpers';

const qty = (v) => Number(v || 0).toFixed(3);

const ISSUE_SCHEMA = z
  .object({
    issue_date: z.string().trim().min(1, 'Date is required.'),
    remarks: z.string().optional().default(''),
    allow_excess: z.boolean().default(false),
    lines: z.array(z.any()).default([]),
  })
  .superRefine((vals, ctx) => {
    const active = (vals.lines || []).filter((r) => Number(r?.quantity) > 0);
    if (active.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['lines'],
        message: 'Enter a quantity on at least one line.',
      });
    }
  });

/**
 * Issue components to an order (or return unused ones) built on Arch D
 * `CrudModal` + `RHFLineItemsGrid` + `todayDhaka()` + `handleFormError`.
 */
const IssueMaterialsModal = ({
  show = false,
  onHide = () => {},
  order,
  kind = 'ISSUE',
  onSaved,
}) => {
  const isReturn = kind === 'RETURN';
  const [savingDraft, setSavingDraft] = useState(false);

  const form = useForm({
    resolver: zodResolver(ISSUE_SCHEMA),
    defaultValues: {
      issue_date: todayDhaka(),
      remarks: '',
      allow_excess: false,
      lines: [],
    },
  });

  const {
    control,
    setValue,
    reset,
    handleSubmit,
    formState: { isSubmitting },
  } = form;

  const initializedKeyRef = useRef(null);
  useEffect(() => {
    if (!show || !order) {
      initializedKeyRef.current = null;
      return;
    }
    const key = `${order.id}:${kind}`;
    if (initializedKeyRef.current === key) return;
    initializedKeyRef.current = key;
    const rows = (order.components || [])
      .filter((c) =>
        isReturn
          ? Number(c.issued_quantity) > 0
          : c.issue_method === 'MANUAL' || outstandingQuantity(c) > 0
      )
      .map((c) => ({
        component: c.id,
        item_name: c.item_name,
        item_sku: c.item_sku,
        issue_method: c.issue_method,
        uom_symbol: c.uom_symbol || '',
        required_quantity: Number(c.required_quantity || 0),
        issued_quantity: Number(c.issued_quantity || 0),
        available_qty: isReturn
          ? Number(c.issued_quantity || 0)
          : outstandingQuantity(c),
        quantity:
          isReturn || c.issue_method === 'BACKFLUSH'
            ? ''
            : String(outstandingQuantity(c) || ''),
      }));
    reset({
      issue_date: todayDhaka(),
      remarks: '',
      allow_excess: false,
      lines: rows,
    });
  }, [show, order, kind, isReturn, reset]);

  const columns = useMemo(
    () => [
      {
        key: 'item_name',
        name: 'item_name',
        label: 'Component',
        minWidth: 200,
        render: ({ row }) => (
          <div>
            <span className="fw-semibold">{row.item_name}</span>{' '}
            <span className="text-muted fs-11">{row.item_sku}</span>
            {row.issue_method === 'BACKFLUSH' && (
              <div className="text-muted fs-11">
                Backflushed on receipt — issue here only to get ahead of it.
              </div>
            )}
          </div>
        ),
      },
      {
        key: 'required_quantity',
        name: 'required_quantity',
        label: 'Required',
        type: 'computed',
        align: 'end',
        monospace: true,
        minWidth: 105,
        compute: (row) => `${qty(row.required_quantity)} ${row.uom_symbol}`,
      },
      {
        key: 'issued_quantity',
        name: 'issued_quantity',
        label: 'Issued',
        type: 'computed',
        align: 'end',
        monospace: true,
        minWidth: 90,
        compute: (row) => qty(row.issued_quantity),
      },
      {
        key: 'available_qty',
        name: 'available_qty',
        label: isReturn ? 'Can Return' : 'Outstanding',
        type: 'computed',
        align: 'end',
        monospace: true,
        minWidth: 105,
        compute: (row) => qty(row.available_qty),
      },
      {
        key: 'quantity',
        name: 'quantity',
        label: 'Quantity',
        type: 'quantity',
        minWidth: 140,
        step: '0.001',
      },
    ],
    [isReturn]
  );

  const submitPayload = async (vals, post) => {
    const activeLines = (vals.lines || []).filter((r) => Number(r?.quantity) > 0);
    if (!post) setSavingDraft(true);
    try {
      const res = await productionIssueApi.create({
        order: order.id,
        kind,
        issue_date: vals.issue_date,
        remarks: vals.remarks,
        allow_excess: vals.allow_excess,
        post,
        lines: activeLines.map((r) => ({
          component: r.component,
          quantity: r.quantity,
        })),
      });
      showToast(res?.message || 'Saved', 'success');
      onSaved?.(res?.data);
    } catch (err) {
      handleFormError(err, form, 'Failed to save issue.');
    } finally {
      if (!post) setSavingDraft(false);
    }
  };

  const kindLabel = labelOf(
    [
      { value: 'ISSUE', label: 'Issue to Production' },
      { value: 'RETURN', label: 'Return from Production' },
    ],
    kind
  );

  const busy = Boolean(isSubmitting || savingDraft);

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`${kindLabel} — ${order?.order_no || ''}`}
      size="lg"
      form={form}
      onSubmit={(vals) => submitPayload(vals, true)}
      submitLabel={isReturn ? 'Post Return' : 'Post Issue'}
      submitting={busy}
      extraRight={
        <AppButton
          size="sm"
          variant="outline-primary"
          disabled={busy}
          onClick={handleSubmit((vals) => submitPayload(vals, false))}
        >
          Save Draft
        </AppButton>
      }
    >
      <Row className="g-3">
        <Col md={4}>
          <RHFDatePicker
            name="issue_date"
            label="Date"
            required
            max={todayDhaka()}
          />
        </Col>
        <Col md={8}>
          <RHFTextInput name="remarks" label="Remarks" />
        </Col>
        <Col xs={12}>
          <RHFLineItemsGrid
            control={control}
            setValue={setValue}
            name="lines"
            mode="editable"
            columns={columns}
            allowAdd={false}
            allowRemove={false}
            showIndex={false}
            emptyText={
              isReturn
                ? 'Nothing has been issued to return.'
                : 'No components to issue.'
            }
          />
          {!isReturn && (
            <div className="mt-2">
              <RHFCheckbox
                name="allow_excess"
                label="Issue more than required (the extra shows as usage variance at close)"
              />
            </div>
          )}
          <div className="text-muted fs-12 mt-1">
            {isReturn
              ? 'Returned stock goes back at the average cost it was issued at.'
              : 'Stock leaves at its moving-average cost into production WIP.'}
          </div>
        </Col>
      </Row>
    </CrudModal>
  );
};

export default IssueMaterialsModal;
