'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Form } from 'react-bootstrap';
import {
  CrudModal,
  RHFLineItemsGrid,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  zodResolver,
} from '@/core';

const PICK_LINES_SCHEMA = z
  .object({
    warehouse: z.string().optional().default(''),
    lines: z.array(z.any()).default([]),
  })
  .superRefine((vals, ctx) => {
    const picked = (vals.lines || []).filter(
      (r) => Boolean(r?.selected) && Number(r?.quantity) > 0
    );
    if (picked.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['lines'],
        message: 'Select at least one line with a quantity greater than 0.',
      });
      return;
    }
    picked.forEach((r) => {
      const idx = (vals.lines || []).indexOf(r);
      if (Number(r.quantity) > Number(r.left)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['lines', idx, 'quantity'],
          message: `Cannot exceed remaining quantity (${r.left}).`,
        });
      }
    });
  });

/**
 * Standard Architecture D Pick-Lines Modal for Sales O2C document conversions
 * (Quotation → Sales Order, Blanket Call-off, Sales Order → Delivery).
 *
 * Built on `@/core` CrudModal + RHFLineItemsGrid (`mode="pick"`).
 */
const SalesPickLinesModal = ({
  show = false,
  onHide = () => {},
  title = 'Select Lines',
  submitLabel = 'Confirm',
  lines = [],
  warehouses = [],
  showWarehousePicker = true,
  warehouseLabel = 'Ship From Warehouse',
  warehousePlaceholder = "Keep each line's warehouse",
  onSubmit,
  emptyText = 'Nothing is left to order.',
  guideId,
}) => {
  const form = useForm({
    resolver: zodResolver(PICK_LINES_SCHEMA),
    defaultValues: {
      warehouse: '',
      lines: [],
    },
  });

  const {
    control,
    reset,
    setValue,
    formState: { isSubmitting },
  } = form;

  const initializedRef = useRef(false);

  useEffect(() => {
    if (!show) {
      initializedRef.current = false;
      return;
    }
    if (initializedRef.current) return;
    initializedRef.current = true;
    const initialRows = (lines || [])
      .filter((l) => Number(l.left) > 0)
      .map((l) => ({
        line: l.id,
        name: l.item_name,
        uom: l.uom_symbol || '',
        left: Number(l.left),
        quantity: String(Number(l.left)),
        selected: true,
      }));
    reset({
      warehouse: '',
      lines: initialRows,
    });
  }, [show, lines, reset]);

  const watchedRows = useWatch({ control, name: 'lines' }) || [];
  const pickedRows = watchedRows.filter(
    (r) => Boolean(r?.selected) && Number(r?.quantity) > 0
  );
  const exceedsRemaining = pickedRows.some(
    (r) => Number(r.quantity) > Number(r.left)
  );

  const warehouseOptions = useMemo(
    () =>
      (warehouses || []).map((w) => ({
        value: String(w.id),
        label: `${w.name} (${w.code})`,
      })),
    [warehouses]
  );

  const columns = useMemo(
    () => [
      {
        key: 'name',
        name: 'name',
        label: 'Item',
        type: 'readonly',
        minWidth: 200,
      },
      {
        key: 'left',
        name: 'left',
        label: 'Left',
        type: 'computed',
        align: 'end',
        monospace: true,
        minWidth: 110,
        compute: (row) => `${row.left} ${row.uom || ''}`.trim(),
      },
      {
        key: 'quantity',
        name: 'quantity',
        label: 'Quantity',
        type: 'quantity',
        minWidth: 140,
        maxField: 'left',
        step: '0.001',
      },
    ],
    []
  );

  const handleValidSubmit = async (vals) => {
    const picked = (vals.lines || []).filter(
      (r) => Boolean(r?.selected) && Number(r?.quantity) > 0
    );
    try {
      await onSubmit?.({
        lines: picked.map((r) => ({ line: r.line, quantity: r.quantity })),
        warehouse: vals.warehouse || null,
      });
    } catch (err) {
      handleFormError(err, form, 'Failed to process selected lines.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={title}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={isSubmitting}
      submitLabel={submitLabel}
      submitDisabled={!pickedRows.length || exceedsRemaining}
      guideId={guideId}
    >
      {showWarehousePicker && (
        <Form.Group className="mb-3">
          <Form.Label className="fs-12 fw-semibold">{warehouseLabel}</Form.Label>
          <Controller
            control={control}
            name="warehouse"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={warehouseOptions}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder={warehousePlaceholder}
                showIcon={false}
              />
            )}
          />
        </Form.Group>
      )}

      <RHFLineItemsGrid
        control={control}
        setValue={setValue}
        name="lines"
        mode="pick"
        pickField="selected"
        columns={columns}
        showIndex={false}
        allowAdd={false}
        allowRemove={false}
        emptyText={emptyText}
      />
    </CrudModal>
  );
};

export default SalesPickLinesModal;
