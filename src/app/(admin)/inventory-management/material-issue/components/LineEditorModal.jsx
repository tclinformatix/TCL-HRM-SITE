'use client';

import { useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  FEATURE_KEYS,
  RHFDropdown,
  RHFNumberInput,
  RHFTextInput,
  RHFTextarea,
  showToast,
  zodResolver,
} from '@/core';
import { materialIssueApi } from '../utils/materialIssueApi';
import { MATERIAL_ISSUE_LINE_SCHEMA } from '../config/form.config';

export function LineEditorModal({
  show,
  onHide,
  onSubmit,
  companyId = '',
  projectCode = '',
  requisitionId = '',
  sourceGrnId = '',
  warehouseId = '',
  lineItem = null,
  submitting = false,
}) {
  const isEdit = Boolean(lineItem);
  const isFreeForm = !sourceGrnId && !requisitionId;
  const [pickedItemMeta, setPickedItemMeta] = useState(null);

  const initialValues = useMemo(
    () =>
      lineItem
        ? {
            item_id: String(lineItem.item_id || lineItem.item || ''),
            quantity: lineItem.entered_quantity ?? lineItem.quantity ?? '',
            entered_uom_id:
              lineItem.entered_uom_id !== undefined && lineItem.entered_uom_id !== null
                ? String(lineItem.entered_uom_id)
                : lineItem.entered_uom !== undefined && lineItem.entered_uom !== null
                  ? String(lineItem.entered_uom)
                  : '',
            bin_id: String(lineItem.bin_id || lineItem.bin || ''),
            batch_id: String(lineItem.batch_id || lineItem.batch || ''),
            serial_numbers_text: Array.isArray(lineItem.serial_numbers)
              ? lineItem.serial_numbers.join(', ')
              : '',
            remarks: lineItem.remarks || '',
          }
        : {
            item_id: '',
            quantity: '',
            entered_uom_id: '',
            bin_id: '',
            batch_id: '',
            serial_numbers_text: '',
            remarks: '',
          },
    [lineItem]
  );

  const form = useForm({
    resolver: zodResolver(MATERIAL_ISSUE_LINE_SCHEMA),
    defaultValues: initialValues,
  });

  const { reset, watch } = form;
  const itemId = watch('item_id');

  // Bounded item options for GRN / requisition modes
  const { data: boundedGrnRes } = useQuery({
    queryKey: [FEATURE_KEYS.MATERIAL_ISSUE, 'grn-line-options', sourceGrnId],
    queryFn: () => materialIssueApi.issuableGrnLines(sourceGrnId),
    enabled: Boolean(show && sourceGrnId && !isEdit),
  });

  const { data: boundedReqRes } = useQuery({
    queryKey: [FEATURE_KEYS.MATERIAL_ISSUE, 'req-line-options', companyId, projectCode, requisitionId],
    queryFn: () =>
      materialIssueApi.getUtils({
        company_id: companyId,
        project_code: projectCode || '',
        requisition_id: requisitionId,
        requisition_lines: 'true',
      }),
    enabled: Boolean(show && requisitionId && !sourceGrnId && !isEdit && companyId),
  });

  const boundedItems = useMemo(() => {
    if (sourceGrnId) {
      return (boundedGrnRes?.data?.lines || [])
        .filter((line) => Number(line.remaining_issuable) > 0)
        .map((line) => ({
          id: line.grn_line_id,
          item_id: line.item_id,
          item_name: line.item_name,
          item_sku: line.item_sku,
          available_to_promise: line.remaining_issuable,
          base_uom_symbol: line.base_uom_symbol,
          bin_id: line.bin_id,
          batch_id: line.batch_id,
          label: `${line.item_name} (${line.item_sku}) - Avail: ${Number(line.remaining_issuable || 0).toFixed(3)}`,
        }));
    }
    if (requisitionId) {
      return (boundedReqRes?.requisition_lines || []).map((line) => {
        const hierarchy = [line.item_category, line.item_sub_category, line.item_name]
          .filter(Boolean)
          .join(' -> ');
        return {
          id: line.id,
          requisition_line_id: line.id,
          item_id: line.item_id,
          item_name: line.item_name,
          item_sku: line.item_sku,
          available_to_promise: line.pending_issue_quantity ?? 0,
          base_uom_symbol: line.unit_symbol || line.unit_name,
          is_serial_tracked: line.is_serial_tracked || false,
          label: `${hierarchy} (${line.item_sku})`,
        };
      });
    }
    return [];
  }, [sourceGrnId, requisitionId, boundedGrnRes, boundedReqRes]);

  const boundedOptions = useMemo(
    () =>
      boundedItems.map((it) => ({
        value: String(it.id),
        label: it.label,
        raw: it,
      })),
    [boundedItems]
  );

  useEffect(() => {
    if (show) {
      reset(initialValues);
      setPickedItemMeta(null);
    }
  }, [show, initialValues, reset]);

  const freeFormItemLookup = useMemo(
    () => (params) =>
      materialIssueApi.lookups.items({
        ...params,
        warehouse: warehouseId,
        stock: true,
      }),
    [warehouseId]
  );

  const realItemId = useMemo(() => {
    if (isEdit) return String(lineItem?.item_id || lineItem?.item || '');
    if (sourceGrnId || requisitionId) {
      return boundedItems.find((i) => String(i.id) === String(itemId))?.item_id || '';
    }
    return itemId || '';
  }, [isEdit, lineItem, sourceGrnId, requisitionId, boundedItems, itemId]);

  const binDeps = useMemo(
    () => (warehouseId ? { warehouse: warehouseId } : {}),
    [warehouseId]
  );
  const batchDeps = useMemo(
    () => (realItemId ? { item: realItemId } : {}),
    [realItemId]
  );

  const binLookup = useMemo(() => (params) => materialIssueApi.lookups.bins(params), []);
  const batchLookup = useMemo(() => (params) => materialIssueApi.lookups.batches(params), []);

  const selectedMeta = useMemo(() => {
    if (isFreeForm) return pickedItemMeta;
    return boundedItems.find((it) => String(it.id) === String(itemId)) || null;
  }, [isFreeForm, pickedItemMeta, boundedItems, itemId]);

  const hasAtpData = selectedMeta?.available_to_promise !== undefined;
  const atpLimit = hasAtpData ? Number(selectedMeta.available_to_promise || 0) : 999999;

  const handleFormSubmit = async (values) => {
    const qty = Number(values.quantity);
    if (hasAtpData && qty > atpLimit) {
      showToast(`Entered quantity (${qty}) exceeds the available stock (${atpLimit}).`, 'warning');
      return;
    }

    const serials = (values.serial_numbers_text || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const isSerialTracked = Boolean(
      selectedMeta?.is_serial_tracked || selectedMeta?.serial_required
    );
    if (isSerialTracked && serials.length !== qty) {
      showToast(
        `This item is serial-tracked. Provide exactly ${qty} serial number(s) (found: ${serials.length}).`,
        'warning'
      );
      return;
    }

    const parsedUom =
      values.entered_uom_id && values.entered_uom_id !== ''
        ? Number.isNaN(Number(values.entered_uom_id))
          ? values.entered_uom_id
          : Number(values.entered_uom_id)
        : undefined;

    const payload = {
      ...(isEdit ? {} : { item_id: realItemId || values.item_id }),
      quantity: qty,
      entered_quantity: qty,
      entered_uom_id: parsedUom,
      bin_id: values.bin_id || undefined,
      batch_id: values.batch_id || undefined,
      serial_numbers: serials,
      remarks: values.remarks?.trim() || undefined,
      ...(!isEdit && sourceGrnId ? { grn_line_id: values.item_id } : {}),
      ...(!isEdit && requisitionId
        ? { requisition_line_id: selectedMeta?.requisition_line_id || values.item_id }
        : {}),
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
      submitLabel={isEdit ? 'Save Line' : 'Add Line'}
    >
      <Row className="gy-3">
        <Col xs={12}>
          <RHFDropdown
            name="item_id"
            type="erp_inv_mi_item"
            lookupFn={isFreeForm ? freeFormItemLookup : undefined}
            options={!isFreeForm ? boundedOptions : null}
            companyId={companyId}
            label="Item"
            required
            disabled={isEdit || !companyId || (!warehouseId && isFreeForm)}
            resetFieldsOnChange={isEdit ? [] : ['batch_id']}
            initialLabel={
              lineItem?.item_name
                ? lineItem?.item_sku
                  ? `${lineItem.item_name} (${lineItem.item_sku})`
                  : lineItem.item_name
                : ''
            }
            onValueChange={(_, opt) => {
              setPickedItemMeta(opt?.raw || null);
            }}
          />
          {hasAtpData && (
            <div className="text-muted fs-11 mt-1">
              Available to promise: <strong className="font-monospace">{atpLimit}</strong>{' '}
              {selectedMeta?.base_uom_symbol || ''}
            </div>
          )}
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
            utilsApi={materialIssueApi.getUtils}
            companyId={companyId}
            label="Entered UoM"
            disabled={!companyId}
            initialLabel={lineItem?.entered_uom_symbol || ''}
          />
        </Col>

        <Col xs={12} sm={6}>
          <RHFDropdown
            name="bin_id"
            type="erp_inv_mi_bin"
            lookupFn={binLookup}
            companyId={companyId}
            dependencies={binDeps}
            label="Bin Location"
            disabled={!companyId || !warehouseId}
            initialLabel={lineItem?.bin_code || ''}
          />
        </Col>

        <Col xs={12} sm={6}>
          <RHFDropdown
            name="batch_id"
            type="erp_inv_mi_batch"
            lookupFn={batchLookup}
            companyId={companyId}
            dependencies={batchDeps}
            label="Batch"
            disabled={!companyId || !realItemId || isEdit}
            initialLabel={lineItem?.batch_number || ''}
          />
        </Col>

        <Col xs={12}>
          <RHFTextInput
            name="serial_numbers_text"
            label="Serial Numbers (comma-separated)"
            placeholder="e.g. SN-001, SN-002"
          />
        </Col>

        <Col xs={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks"
            rows={2}
            placeholder="Optional remarks"
          />
        </Col>
      </Row>
    </CrudModal>
  );
}

export default LineEditorModal;
