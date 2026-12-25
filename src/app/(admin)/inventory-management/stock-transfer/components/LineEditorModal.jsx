'use client';

import { useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFDropdown,
  RHFNumberInput,
  RHFTextarea,
  zodResolver,
} from '@/core';
import { stockTransferApi } from '../utils/stockTransferApi';
import {
  createStockTransferLineSchema,
  getStockTransferLineDefaultValues,
} from '../config/form.config';

export function LineEditorModal({
  show,
  onHide,
  onSubmit,
  companyId = '',
  sourceWarehouseId = '',
  destinationWarehouseId = '',
  requisitionId = '',
  lineItem = null,
  submitting = false,
}) {
  const isEdit = Boolean(lineItem);
  const [selectedItemMeta, setSelectedItemMeta] = useState(null);

  const defaultValues = useMemo(
    () => getStockTransferLineDefaultValues(lineItem, requisitionId),
    [lineItem, requisitionId]
  );

  const maxAtp = useMemo(() => {
    if (selectedItemMeta?.available_to_promise !== undefined) {
      return Number(selectedItemMeta.available_to_promise || 0);
    }
    return undefined;
  }, [selectedItemMeta]);

  const schema = useMemo(() => createStockTransferLineSchema({ maxAtp }), [maxAtp]);

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues,
  });

  const { reset, setValue, watch } = form;
  const watchedItemId = watch('item_id');
  const watchedQty = watch('quantity');

  // Requisition-governed transfers pick items strictly from the requisition's pending lines.
  const { data: reqLinesData } = useQuery({
    queryKey: ['stock-transfer-req-lines', companyId, sourceWarehouseId, requisitionId],
    queryFn: () =>
      stockTransferApi.getUtils(companyId, sourceWarehouseId, '', { requisitionId }),
    enabled: Boolean(show && companyId && sourceWarehouseId && requisitionId),
  });

  const reqItemOptions = useMemo(() => {
    if (!requisitionId) return [];
    const reqLines = reqLinesData?.requisition_lines || [];
    return reqLines.map((l) => ({
      value: String(l.requisition_line_id),
      label: `${l.item_name} (${l.item_sku || '—'}) — Avail: ${l.pending_transfer ?? 0}`,
      raw: {
        id: l.requisition_line_id,
        item_id: l.item_id,
        name: l.item_name,
        sku: l.item_sku,
        available_to_promise: l.pending_transfer,
        base_uom_symbol: l.base_uom_symbol,
        base_uom_id: l.base_uom_id,
      },
    }));
  }, [requisitionId, reqLinesData]);

  const sourceDeps = useMemo(
    () => (sourceWarehouseId ? { warehouse_id: sourceWarehouseId } : {}),
    [sourceWarehouseId]
  );
  const destDeps = useMemo(
    () => (destinationWarehouseId ? { warehouse_id: destinationWarehouseId } : {}),
    [destinationWarehouseId]
  );
  const realItemId = requisitionId
    ? selectedItemMeta?.item_id || lineItem?.item_id || lineItem?.item || ''
    : watchedItemId;
  const batchDeps = useMemo(
    () => (realItemId ? { item_id: realItemId } : {}),
    [realItemId]
  );

  useEffect(() => {
    if (show) {
      reset(getStockTransferLineDefaultValues(lineItem, requisitionId));
      setSelectedItemMeta(null);
    }
  }, [show, lineItem, requisitionId, reset]);

  const hasAtpData = selectedItemMeta?.available_to_promise !== undefined;
  const atpAmount = hasAtpData ? Number(selectedItemMeta.available_to_promise || 0) : 0;
  const remainingAfter = hasAtpData ? atpAmount - (Number(watchedQty) || 0) : null;

  const handleFormSubmit = async (values) => {
    const qty = Number(values.quantity);
    const parsedUom =
      values.entered_uom_id && values.entered_uom_id !== ''
        ? Number.isNaN(Number(values.entered_uom_id))
          ? values.entered_uom_id
          : Number(values.entered_uom_id)
        : undefined;

    const payload = {
      item_id: requisitionId ? selectedItemMeta?.item_id || lineItem?.item || values.item_id : values.item_id,
      quantity: qty,
      entered_quantity: qty,
      entered_uom_id: parsedUom,
      source_bin_id: values.source_bin_id || undefined,
      destination_bin_id: values.destination_bin_id || undefined,
      batch_id: values.batch_id || undefined,
      remarks: values.remarks?.trim() || undefined,
      ...(requisitionId ? { requisition_line_id: values.item_id } : {}),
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
            type="erp_inv_transfer_item"
            utilsApi={requisitionId ? undefined : stockTransferApi.getUtils}
            options={requisitionId ? reqItemOptions : undefined}
            companyId={companyId}
            dependencies={requisitionId ? undefined : sourceDeps}
            label="Item"
            required
            disabled={isEdit || !companyId || !sourceWarehouseId}
            resetFieldsOnChange={isEdit ? [] : ['batch_id']}
            initialLabel={
              lineItem?.item_name
                ? lineItem?.item_sku
                  ? `${lineItem.item_name} (${lineItem.item_sku})`
                  : lineItem.item_name
                : ''
            }
            onValueChange={(_, opt) => {
              const raw = opt?.raw || null;
              setSelectedItemMeta(raw);
              if (!isEdit && raw?.base_uom_id) {
                setValue('entered_uom_id', String(raw.base_uom_id), { shouldValidate: true });
              }
            }}
          />
        </Col>

        {selectedItemMeta && hasAtpData && (
          <Col xs={12}>
            <div className="bg-light p-2 rounded small text-dark">
              <div className="d-flex justify-content-between align-items-center">
                <span>Available in source:</span>
                <strong className="font-monospace text-primary">
                  {selectedItemMeta.available_to_promise || '0.000'}{' '}
                  {selectedItemMeta.base_uom_symbol || ''}
                </strong>
              </div>
              <div className="d-flex justify-content-between align-items-center mt-1">
                <span>Remaining after transfer:</span>
                <strong
                  className={`font-monospace ${remainingAfter < 0 ? 'text-danger' : 'text-dark'}`}
                >
                  {(remainingAfter ?? 0).toFixed(3)} {selectedItemMeta.base_uom_symbol || ''}
                </strong>
              </div>
            </div>
          </Col>
        )}

        <Col xs={6}>
          <RHFNumberInput
            name="quantity"
            label="Quantity"
            required
            step="0.001"
            min={0.001}
            max={maxAtp}
            placeholder="0.000"
          />
        </Col>

        <Col xs={6}>
          <RHFDropdown
            name="entered_uom_id"
            type="erp_inv_uom"
            utilsApi={stockTransferApi.getUtils}
            companyId={companyId}
            label="Entered UoM"
            disabled={!companyId}
            initialLabel={lineItem?.entered_uom_symbol || ''}
          />
        </Col>

        <Col xs={6}>
          <RHFDropdown
            name="source_bin_id"
            type="erp_inv_adj_bin"
            utilsApi={stockTransferApi.getUtils}
            companyId={companyId}
            dependencies={sourceDeps}
            label="Source Bin Location"
            disabled={!companyId || !sourceWarehouseId}
            initialLabel={lineItem?.source_bin_code || ''}
          />
        </Col>

        <Col xs={6}>
          <RHFDropdown
            name="destination_bin_id"
            type="erp_inv_adj_bin"
            utilsApi={stockTransferApi.getUtils}
            companyId={companyId}
            dependencies={destDeps}
            label="Destination Bin Location"
            disabled={!companyId || !destinationWarehouseId}
            initialLabel={lineItem?.destination_bin_code || ''}
          />
        </Col>

        <Col xs={12}>
          <RHFDropdown
            name="batch_id"
            type="erp_inv_batch"
            utilsApi={stockTransferApi.getUtils}
            companyId={companyId}
            dependencies={batchDeps}
            label="Batch"
            disabled={!companyId || !realItemId || isEdit}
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
