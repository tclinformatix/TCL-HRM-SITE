'use client';

import { useEffect, useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  UniversalSearchableDropdown,
  applyServerErrors,
  showToast,
  zodResolver,
} from '@/core';
import { productionOrderApi } from './productionApi';
import { ORDER_SOURCES } from './productionHelpers';
import { Field, Section, readDropdownVal } from './ProductionFormParts';

const today = () => new Date().toISOString().slice(0, 10);

const EMPTY = {
  item: '',
  quantity: '',
  warehouse: '',
  cost_center: '',
  planned_start: '',
  planned_end: '',
  source: 'MANUAL',
  remarks: '',
};

const optStr = () =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v)));

export function buildOrderSchema({ hasSalesOrderLine = false } = {}) {
  return z
    .object({
      item: z
        .union([z.string(), z.number(), z.null(), z.undefined()])
        .transform((v) => String(v ?? '').trim())
        .refine((v) => v.length > 0, 'Choose the item to make.'),
      quantity: optStr(),
      warehouse: optStr(),
      cost_center: optStr(),
      planned_start: optStr(),
      planned_end: optStr(),
      source: z.string().default('MANUAL'),
      remarks: optStr(),
    })
    .superRefine((vals, ctx) => {
      if (!hasSalesOrderLine && !(Number(vals.quantity) > 0)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['quantity'],
          message: 'The quantity must be above zero.',
        });
      }
    });
}

/**
 * Create / edit a draft production order. The BOM in force for the item and its routing are snapshotted
 * by the ERP; the plant store and cost center default from the routing's first work center when left blank.
 * `salesOrderLine` makes it a make-to-order order for that line (item fixed, quantity defaults to what is open).
 */
const OrderModal = ({
  show = false,
  onHide = () => {},
  companyId = '',
  company = '',
  orderId = null,
  record = null,
  recordId = null,
  salesOrderLine = null,
  onSaved,
  onSubmit,
  onSuccess,
  submitting = false,
  guideId,
}) => {
  const resolvedId = orderId || record?.id || recordId || null;
  const isEdit = Boolean(resolvedId);
  const resolvedCompanyId = companyId || company || record?.company || '';

  const schema = useMemo(
    () => buildOrderSchema({ hasSalesOrderLine: Boolean(salesOrderLine) }),
    [salesOrderLine]
  );

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { ...EMPTY, planned_start: today() },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const selectedItemId = useWatch({ control, name: 'item' }) || '';

  const { data: lookupRes, isLoading: loadingLookups } = useQuery({
    queryKey: ['prod-order-lookups', resolvedCompanyId],
    enabled: Boolean(show && resolvedCompanyId),
    staleTime: 60_000,
    queryFn: () => productionOrderApi.lookups(resolvedCompanyId),
  });

  const { data: detailRes, isLoading: loadingDetail } = useQuery({
    queryKey: ['prod-order-detail', resolvedId],
    enabled: Boolean(show && isEdit),
    queryFn: () => productionOrderApi.detail(resolvedId),
  });

  const detailDoc = isEdit ? detailRes?.data : null;
  const fixedItem = isEdit
    ? Boolean(detailDoc?.sales_order_line)
    : Boolean(salesOrderLine);

  useEffect(() => {
    if (!show) return;
    if (isEdit) {
      if (!detailDoc || !detailDoc.id) return;
      reset({
        ...Object.fromEntries(
          Object.keys(EMPTY).map((k) => [
            k,
            detailDoc[k] == null ? '' : String(detailDoc[k]),
          ])
        ),
        quantity: String(Number(detailDoc.quantity)),
      });
    } else {
      reset({
        ...EMPTY,
        planned_start: today(),
        item: salesOrderLine?.item ? String(salesOrderLine.item) : '',
        source: salesOrderLine ? 'SALES_ORDER' : 'MANUAL',
      });
    }
  }, [show, isEdit, detailDoc, salesOrderLine, reset]);

  const lookups = lookupRes?.data || {};
  const items = lookups.items || [];
  const item = items.find((i) => String(i.id) === String(selectedItemId));

  const handleValidSubmit = async (vals) => {
    if (item && !item.bom) {
      showToast(`${item.name} has no approved BOM in force.`, 'warning');
      return;
    }

    const payload = {
      company: resolvedCompanyId,
      quantity: vals.quantity || undefined,
      warehouse: vals.warehouse || null,
      cost_center: vals.cost_center || null,
      planned_start: vals.planned_start || undefined,
      planned_end: vals.planned_end || null,
      remarks: vals.remarks || '',
    };
    if (!fixedItem) {
      Object.assign(payload, { item: vals.item, source: vals.source });
    }

    try {
      if (!salesOrderLine && onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      let res;
      if (isEdit) {
        res = await productionOrderApi.update(resolvedId, payload);
      } else if (salesOrderLine) {
        res = await productionOrderApi.fromSalesLine({
          ...payload,
          sales_order_line: salesOrderLine.id,
        });
      } else {
        res = await productionOrderApi.create(payload);
      }
      showToast(res?.message || 'Saved', 'success');
      onSaved?.(res?.data);
      onSuccess?.();
      onHide?.();
    } catch (err) {
      const mapped = applyServerErrors(err, form.setError);
      if (!mapped) showToast(err?.message || 'Save failed', 'danger');
    }
  };

  const pick = (name, list, placeholder, extraProps = {}) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <UniversalSearchableDropdown
          options={list}
          value={field.value ? String(field.value) : ''}
          onChange={(e) => field.onChange(readDropdownVal(e))}
          placeholder={placeholder}
          showIcon={false}
          disabled={extraProps.disabled}
        />
      )}
    />
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Production Order' : 'New Production Order'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Create Order'}
      submitting={submitting || isSubmitting}
      loading={loadingLookups || loadingDetail}
      guideId={guideId}
    >
      <Row className="g-3">
        <Section title="Production Order" icon="solar:factory-broken" />
        <Field
          label="Make"
          required
          md={6}
          error={errors.item?.message}
          hint={
            item?.bom
              ? `BOM ${item.bom.code} v${item.bom.version} (batch ${Number(item.bom.output_quantity)} ${item.base_uom_symbol})`
              : 'Only producible items with an approved BOM.'
          }
        >
          {pick(
            'item',
            items.map((i) => ({
              value: String(i.id),
              label: `${i.name} (${i.sku})`,
            })),
            'Select item',
            { disabled: fixedItem }
          )}
        </Field>
        <Field
          label={`Quantity${item ? ` (${item.base_uom_symbol})` : ''}`}
          required={!salesOrderLine}
          md={3}
          error={errors.quantity?.message}
          hint={salesOrderLine ? 'Blank = what the line still needs.' : undefined}
        >
          <Controller
            control={control}
            name="quantity"
            render={({ field }) => (
              <Form.Control
                size="sm"
                type="number"
                min="0"
                step="0.001"
                value={field.value ?? ''}
                onChange={field.onChange}
                isInvalid={Boolean(errors.quantity)}
              />
            )}
          />
        </Field>
        <Field label="Source" md={3}>
          {pick(
            'source',
            ORDER_SOURCES.filter((s) =>
              fixedItem ? s.value === 'SALES_ORDER' : s.value !== 'SALES_ORDER'
            ),
            'Source',
            { disabled: fixedItem }
          )}
        </Field>
        <Field
          label="Plant Store"
          md={6}
          hint="Components come from here and output goes here. Blank = the first work center's store."
        >
          {pick(
            'warehouse',
            (lookups.warehouses || []).map((w) => ({
              value: String(w.id),
              label: `${w.name} (${w.code})`,
            })),
            'Default'
          )}
        </Field>
        <Field
          label="Cost Center"
          md={6}
          hint="WIP vouchers are booked here. Blank = the first work center's."
        >
          {pick(
            'cost_center',
            (lookups.cost_centers || []).map((c) => ({
              value: String(c.id),
              label: c.name,
            })),
            'Default'
          )}
        </Field>
        <Field label="Planned Start" required md={3}>
          <RHFDatePicker control={control} name="planned_start" />
        </Field>
        <Field label="Planned End" md={3}>
          <RHFDatePicker control={control} name="planned_end" />
        </Field>
        <Field label="Remarks" md={6}>
          <Controller
            control={control}
            name="remarks"
            render={({ field }) => (
              <Form.Control
                size="sm"
                value={field.value ?? ''}
                onChange={field.onChange}
              />
            )}
          />
        </Field>
      </Row>
    </CrudModal>
  );
};

export default OrderModal;
