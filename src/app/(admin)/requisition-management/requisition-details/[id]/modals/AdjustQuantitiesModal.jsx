'use client';

import { useEffect, useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import {
  CrudModal,
  RHFLineItemsGrid,
  RHFTextarea,
  formatAmount,
  formatNumber,
  mulMoney,
  subMoney,
  sumMoney,
  zodResolver,
} from '@/core';

const num = (v) => Number(v || 0);
const fmtQty = (v) => formatNumber(num(v), { maximumFractionDigits: 3 });

const ADJUST_LINE_SCHEMA = z
  .object({
    line_id: z.any(),
    line_no: z.any().optional(),
    item_name: z.string().optional(),
    item_sku: z.string().optional(),
    unit_symbol: z.string().optional(),
    requested_quantity: z.number(),
    current_quantity: z.number(),
    unit_price: z.number(),
    quantity: z.coerce
      .number({ invalid_type_error: 'Enter a quantity' })
      .positive('Must be above 0 — reject the requisition to refuse it'),
  })
  .superRefine((row, ctx) => {
    if (row.quantity > row.requested_quantity + 1e-9) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['quantity'],
        message: `No more than the ${fmtQty(row.requested_quantity)} requested`,
      });
    }
  });

const ADJUST_QUANTITIES_SCHEMA = z.object({
  reason: z.string().trim().min(1, 'Reason is required').max(1000, 'Reason is too long'),
  lines: z.array(ADJUST_LINE_SCHEMA),
});

/**
 * Signatory quantity adjustment modal before approval.
 * Built on Arch D `CrudModal` + `RHFLineItemsGrid` + exact fixed-point money helpers.
 */
const AdjustQuantitiesModal = ({ show, onHide, lineItems = [], onSave, saving = false }) => {
  const form = useForm({
    resolver: zodResolver(ADJUST_QUANTITIES_SCHEMA),
    mode: 'onChange',
    defaultValues: {
      reason: '',
      lines: [],
    },
  });

  const { control, reset, setValue } = form;
  const watchedLines = useWatch({ control, name: 'lines' });
  const watchedReason = useWatch({ control, name: 'reason' });

  useEffect(() => {
    if (!show) return;
    reset({
      reason: '',
      lines: lineItems.map((l) => ({
        line_id: l.id,
        line_no: l.line_no,
        item_name: l.item_name || '',
        item_sku: l.item_sku || '',
        unit_symbol: l.unit_symbol || '',
        requested_quantity: num(l.requested_quantity ?? l.requisition_quantity),
        current_quantity: num(l.requisition_quantity),
        unit_price: num(l.unit_price),
        quantity: String(num(l.requisition_quantity)),
      })),
    });
  }, [show, lineItems, reset]);

  const analysis = useMemo(() => {
    const rows = Array.isArray(watchedLines) ? watchedLines : [];
    const evaluated = rows.map((row) => {
      const next = row?.quantity === '' || row?.quantity == null ? NaN : Number(row.quantity);
      const valid =
        !Number.isNaN(next) &&
        next > 0 &&
        next <= Number(row.requested_quantity || 0) + 1e-9;
      const diffQty = valid ? subMoney(next, row.current_quantity || 0, 3) : 0;
      const changed = valid && Math.abs(diffQty) > 1e-9;
      const deltaValue = changed ? mulMoney(diffQty, row.unit_price || 0, 2) : 0;
      return { row, next, valid, changed, deltaValue };
    });

    const changedRows = evaluated.filter((e) => e.changed);
    const hasInvalid = evaluated.some((e) => !e.valid);
    const valueChange = sumMoney(changedRows, 2, (e) => e.deltaValue);

    return { evaluated, changedRows, hasInvalid, valueChange };
  }, [watchedLines]);

  const columns = useMemo(
    () => [
      {
        key: 'line_no',
        label: '#',
        width: 50,
        render: ({ row }) => (
          <span className="font-monospace text-muted fs-12">{row.line_no}</span>
        ),
      },
      {
        key: 'item',
        label: 'Item',
        minWidth: 200,
        render: ({ row }) => (
          <div className="fs-13">
            <div className="fw-medium text-dark">{row.item_name}</div>
            {row.item_sku && <div className="text-muted fs-11 font-monospace">{row.item_sku}</div>}
          </div>
        ),
      },
      {
        key: 'requested',
        label: 'Requested',
        align: 'end',
        width: 120,
        render: ({ row }) => (
          <span className="font-monospace fs-13">
            {fmtQty(row.requested_quantity)}{' '}
            <span className="text-muted fs-11">{row.unit_symbol}</span>
          </span>
        ),
      },
      {
        key: 'current',
        label: 'Current',
        align: 'end',
        width: 110,
        render: ({ row }) => (
          <span className="font-monospace fs-13">{fmtQty(row.current_quantity)}</span>
        ),
      },
      {
        name: 'quantity',
        label: 'Approve Quantity',
        type: 'quantity',
        min: 0.001,
        step: '0.001',
        maxField: 'requested_quantity',
        minWidth: 165,
      },
      {
        key: 'delta_value',
        label: 'Value Change',
        align: 'end',
        width: 135,
        render: ({ row }) => {
          const next = row?.quantity === '' || row?.quantity == null ? NaN : Number(row.quantity);
          const valid =
            !Number.isNaN(next) &&
            next > 0 &&
            next <= Number(row.requested_quantity || 0) + 1e-9;
          const diffQty = valid ? subMoney(next, row.current_quantity || 0, 3) : 0;
          const changed = valid && Math.abs(diffQty) > 1e-9;
          if (!changed) return <span className="text-muted">—</span>;
          const deltaValue = mulMoney(diffQty, row.unit_price || 0, 2);
          const colorClass =
            deltaValue < 0 ? 'text-success' : deltaValue > 0 ? 'text-danger' : 'text-muted';
          return (
            <span className={`font-monospace fs-13 ${colorClass}`}>
              {deltaValue > 0 ? '+' : '−'} {formatAmount(Math.abs(deltaValue))}
            </span>
          );
        },
      },
    ],
    []
  );

  const canSave =
    !saving &&
    !analysis.hasInvalid &&
    analysis.changedRows.length > 0 &&
    String(watchedReason || '').trim().length > 0;

  const handleFormSubmit = async (values) => {
    const changed = (values.lines || []).filter(
      (row) => Math.abs(subMoney(row.quantity, row.current_quantity, 3)) > 1e-9
    );
    if (!changed.length) return;
    await onSave?.({
      reason: values.reason.trim(),
      lines: changed.map((r) => ({
        line_id: r.line_id,
        quantity: String(r.quantity),
      })),
    });
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !saving && onHide?.()}
      title="Adjust Quantities Before Approval"
      size="xl"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={saving}
      submitLabel="Save Adjustments"
      submitDisabled={!canSave}
      extraFooterContent={
        <span className="fs-13 text-muted">
          {analysis.changedRows.length > 0 ? (
            <>
              {analysis.changedRows.length} line
              {analysis.changedRows.length === 1 ? '' : 's'} changed · value{' '}
              {analysis.valueChange <= 0 ? 'down' : 'up'} by{' '}
              <b className="text-dark font-monospace">
                {formatAmount(Math.abs(analysis.valueChange))}
              </b>
            </>
          ) : (
            'No changes yet'
          )}
        </span>
      }
    >
      <div className="small text-muted mb-2">
        Lower what should be approved. A line can be set anywhere above zero up to the quantity
        requested; the requester is notified with your reason. Approve or reject the requisition
        separately once you are done.
      </div>

      <div className="mb-3">
        <RHFLineItemsGrid
          control={control}
          setValue={setValue}
          name="lines"
          mode="editable"
          columns={columns}
          allowAdd={false}
          allowRemove={false}
          showIndex={false}
          emptyText="No requisition line items to adjust."
          disabled={saving}
        />
      </div>

      <RHFTextarea
        name="reason"
        label="Reason"
        required
        rows={2}
        maxLength={1000}
        placeholder="e.g. Only half is needed this month; the rest will be requested with phase 2."
      />
    </CrudModal>
  );
};

export default AdjustQuantitiesModal;
