'use client';

import { useEffect, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFDropdown,
  RHFNumberInput,
  RHFTextarea,
  zodResolver,
} from '@/core';
import { openingStockApi } from '../utils/opening-stockApi';
import {
  OPENING_STOCK_LINE_SCHEMA,
  getOpeningStockLineDefaultValues,
} from '../config/form.config';

export function LineEditorModal({
  show,
  onHide,
  onSubmit,
  companyId = '',
  warehouseId = '',
  lineItem = null,
  submitting = false,
}) {
  const isEdit = Boolean(lineItem);
  const defaultValues = useMemo(() => getOpeningStockLineDefaultValues(lineItem), [lineItem]);

  const form = useForm({
    resolver: zodResolver(OPENING_STOCK_LINE_SCHEMA),
    defaultValues,
  });

  const { reset, setValue, watch } = form;
  const watchedItemId = watch('item_id');

  const binDeps = useMemo(
    () => (warehouseId ? { warehouse_id: warehouseId } : {}),
    [warehouseId]
  );
  const batchDeps = useMemo(
    () => (watchedItemId ? { item_id: watchedItemId } : {}),
    [watchedItemId]
  );

  useEffect(() => {
    if (show) {
      reset(getOpeningStockLineDefaultValues(lineItem));
    }
  }, [show, lineItem, reset]);

  const handleFormSubmit = async (values) => {
    const qty = Number(values.quantity);
    const cost = Number(values.unit_cost);
    const parsedUom =
      values.entered_uom_id && values.entered_uom_id !== ''
        ? Number.isNaN(Number(values.entered_uom_id))
          ? values.entered_uom_id
          : Number(values.entered_uom_id)
        : undefined;

    const payload = isEdit
      ? {
          quantity: qty,
          entered_quantity: qty,
          entered_uom_id: parsedUom,
          unit_cost: cost,
          bin_id: values.bin_id || null,
          remarks: values.remarks?.trim() || '',
        }
      : {
          item_id: values.item_id,
          quantity: qty,
          entered_quantity: qty,
          entered_uom_id: parsedUom,
          unit_cost: cost,
          bin_id: values.bin_id || undefined,
          batch_id: values.batch_id || undefined,
          serial_numbers: [],
          remarks: values.remarks?.trim() || undefined,
        };

    await onSubmit(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && onHide?.()}
      title={isEdit ? 'Edit Opening Stock Line' : 'Add Line Item'}
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Line' : 'Add Line'}
    >
      <Row className="gy-3">
        <Col xs={12}>
          <RHFDropdown
            name="item_id"
            type="erp_inv_opening_item"
            utilsApi={openingStockApi.getUtils}
            companyId={companyId}
            label="Item"
            required
            disabled={isEdit || !companyId}
            resetFieldsOnChange={isEdit ? [] : ['batch_id']}
            initialLabel={
              lineItem?.item_name
                ? lineItem?.item_sku
                  ? `${lineItem.item_name} (${lineItem.item_sku})`
                  : lineItem.item_name
                : ''
            }
            onValueChange={(_, opt) => {
              const baseUom = opt?.raw?.base_uom__id ?? opt?.raw?.base_uom_id ?? opt?.raw?.base_uom;
              if (!isEdit && baseUom) {
                setValue('entered_uom_id', String(baseUom), { shouldValidate: true });
              }
            }}
          />
        </Col>

        <Col xs={12} sm={6}>
          <RHFNumberInput
            name="quantity"
            label="Quantity"
            required
            step="0.001"
            min={0.001}
            placeholder="0.000"
          />
        </Col>

        <Col xs={12} sm={6}>
          <RHFDropdown
            name="entered_uom_id"
            type="erp_inv_uom"
            utilsApi={openingStockApi.getUtils}
            companyId={companyId}
            label="Entered UoM"
            disabled={!companyId}
            initialLabel={lineItem?.entered_uom_symbol || ''}
          />
        </Col>

        <Col xs={12} sm={6}>
          <RHFNumberInput
            name="unit_cost"
            label="Unit Cost"
            required
            step="0.001"
            min={0}
            placeholder="0.000"
          />
        </Col>

        <Col xs={12} sm={6}>
          <RHFDropdown
            name="bin_id"
            type="erp_inv_opening_bin"
            utilsApi={openingStockApi.getUtils}
            companyId={companyId}
            dependencies={binDeps}
            label="Bin Location"
            disabled={!companyId || !warehouseId}
            initialLabel={lineItem?.bin_code || ''}
          />
        </Col>

        <Col xs={12}>
          <RHFDropdown
            name="batch_id"
            type="erp_inv_batch"
            utilsApi={openingStockApi.getUtils}
            companyId={companyId}
            dependencies={batchDeps}
            label="Batch"
            disabled={!companyId || !watchedItemId || isEdit}
            initialLabel={lineItem?.batch_number || ''}
          />
        </Col>

        <Col xs={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks"
            rows={2}
            placeholder="Enter comments or remarks"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}

export default LineEditorModal;
