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
import { stockAdjustmentApi } from '../utils/stockAdjustmentApi';
import {
  STOCK_ADJUSTMENT_LINE_SCHEMA,
  getStockAdjustmentLineDefaultValues,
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
  const defaultValues = useMemo(
    () => getStockAdjustmentLineDefaultValues(lineItem),
    [lineItem]
  );

  const form = useForm({
    resolver: zodResolver(STOCK_ADJUSTMENT_LINE_SCHEMA),
    defaultValues,
  });

  const { reset, setValue, watch } = form;
  const watchedItemId = watch('item_id');
  const watchedDirection = watch('direction');

  const warehouseDeps = useMemo(
    () => (warehouseId ? { warehouse_id: warehouseId } : {}),
    [warehouseId]
  );
  const batchDeps = useMemo(
    () => (watchedItemId ? { item_id: watchedItemId } : {}),
    [watchedItemId]
  );

  useEffect(() => {
    if (show) {
      reset(getStockAdjustmentLineDefaultValues(lineItem));
    }
  }, [show, lineItem, reset]);

  const handleFormSubmit = async (values) => {
    const qty = Number(values.quantity);
    const cost = values.direction === 'IN' ? Number(values.unit_cost) : 0;
    const parsedUom =
      values.entered_uom_id && values.entered_uom_id !== ''
        ? Number.isNaN(Number(values.entered_uom_id))
          ? values.entered_uom_id
          : Number(values.entered_uom_id)
        : undefined;

    const payload = {
      item_id: values.item_id,
      direction: values.direction,
      quantity: qty,
      entered_quantity: qty,
      entered_uom_id: parsedUom,
      bin_id: values.bin_id || undefined,
      batch_id: values.batch_id || undefined,
      unit_cost: cost,
      remarks: values.remarks?.trim() || undefined,
    };

    await onSubmit(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && onHide?.()}
      title={isEdit ? 'Edit Line Item' : 'Add Line Item'}
      size="md"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Save'}
      submittingLabel="Saving…"
    >
      <Row className="gy-3">
        <Col xs={12}>
          <RHFDropdown
            name="item_id"
            type="erp_inv_adj_available_item"
            utilsApi={stockAdjustmentApi.getUtils}
            companyId={companyId}
            dependencies={warehouseDeps}
            label="Item"
            required
            disabled={isEdit || !companyId || !warehouseId}
            resetFieldsOnChange={isEdit ? [] : ['batch_id']}
            initialLabel={
              lineItem?.item_name
                ? lineItem?.item_sku
                  ? `${lineItem.item_name} (${lineItem.item_sku})`
                  : lineItem.item_name
                : ''
            }
          />
        </Col>

        <Col xs={12}>
          <RHFDropdown
            name="direction"
            type="erp_inv_adj_direction"
            utilsApi={stockAdjustmentApi.getUtils}
            companyId={companyId}
            label="Direction (IN/OUT)"
            required
            disabled={!companyId}
            initialLabel={lineItem?.direction_display || ''}
            onValueChange={(nextDir) => {
              if (nextDir === 'OUT') {
                setValue('unit_cost', '', { shouldValidate: true });
              }
            }}
          />
        </Col>

        <Col xs={6}>
          <RHFNumberInput
            name="quantity"
            label="Quantity"
            required
            step="0.001"
            min={0.001}
            placeholder="0.000"
          />
        </Col>

        <Col xs={6}>
          <RHFNumberInput
            name="unit_cost"
            label="Unit Cost"
            required={watchedDirection === 'IN'}
            step="0.01"
            min={0.01}
            disabled={watchedDirection === 'OUT'}
            placeholder={
              watchedDirection === 'OUT' ? 'Server WAVG cost used' : 'Enter unit cost'
            }
          />
        </Col>

        <Col xs={6}>
          <RHFDropdown
            name="entered_uom_id"
            type="erp_inv_uom"
            utilsApi={stockAdjustmentApi.getUtils}
            companyId={companyId}
            label="Entered UoM"
            disabled={!companyId}
            initialLabel={lineItem?.entered_uom_symbol || ''}
          />
        </Col>

        <Col xs={6}>
          <RHFDropdown
            name="bin_id"
            type="erp_inv_adj_bin"
            utilsApi={stockAdjustmentApi.getUtils}
            companyId={companyId}
            dependencies={warehouseDeps}
            label="Bin Location"
            disabled={!companyId || !warehouseId}
            initialLabel={lineItem?.bin_code || ''}
          />
        </Col>

        <Col xs={12}>
          <RHFDropdown
            name="batch_id"
            type="erp_inv_batch"
            utilsApi={stockAdjustmentApi.getUtils}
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
