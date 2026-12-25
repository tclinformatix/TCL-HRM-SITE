'use client';

import { useEffect, useMemo } from 'react';
import { Col, Row, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  FEATURE_KEYS,
  RHFCompanyField,
  RHFDatePicker,
  RHFDropdown,
  RHFLineItemsGrid,
  RHFTextarea,
  showToast,
  todayDhaka,
  zodResolver,
} from '@/core';
import { grnApi } from '../utils/grnApi';
import { GRN_GENERAL_CREATE_SCHEMA } from '../config/form.config';

export function CreateGeneralGrnModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
}) {
  const form = useForm({
    resolver: zodResolver(GRN_GENERAL_CREATE_SCHEMA),
    defaultValues: {
      company: '',
      requisition_id: '',
      warehouse_id: '',
      receive_date: todayDhaka(),
      remarks: '',
      lines: [],
    },
  });

  const { reset, watch, setValue } = form;
  const companyId = watch('company');
  const requisitionId = watch('requisition_id');
  const warehouseId = watch('warehouse_id');

  const reqLookup = useMemo(() => (params) => grnApi.lookups.requisitions(params), []);

  useEffect(() => {
    if (show) {
      reset({
        company: form.getValues('company') || '',
        requisition_id: '',
        warehouse_id: '',
        receive_date: todayDhaka(),
        remarks: '',
        lines: [],
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  const { data: reqLinesData, isFetching: loadingLines } = useQuery({
    queryKey: [
      FEATURE_KEYS.MANAGE_METERIALS_RECEIVED,
      'req-general-lines',
      companyId,
      requisitionId,
      warehouseId || '',
    ],
    queryFn: () =>
      grnApi.getUtils({
        company_id: companyId,
        requisition_id: requisitionId,
        requisition_general_lines: 'true',
        ...(warehouseId ? { warehouse_id: warehouseId } : {}),
      }),
    enabled: Boolean(show && companyId && requisitionId),
  });

  useEffect(() => {
    if (!requisitionId) {
      setValue('lines', []);
      return;
    }
    if (!reqLinesData) return;

    setValue(
      'lines',
      (reqLinesData.requisition_general_lines || []).map((l) => {
        const pending = Number(l.pending_receive || 0);
        return {
          selected: pending > 0,
          requisition_line_id: l.requisition_line_id,
          item_id: l.item_id,
          item_name: l.item_name,
          item_sku: l.item_sku,
          requisition_quantity: Number(l.requisition_quantity || 0),
          prev_received_quantity: Number(l.received_quantity || 0),
          pending_receive: pending,
          received_quantity: pending > 0 ? String(pending) : '0',
          challan_quantity: '',
          received_unit_cost: String(Number(l.default_unit_cost || 0).toFixed(3)),
          remarks: '',
        };
      })
    );
  }, [requisitionId, reqLinesData, setValue]);

  const lineColumns = useMemo(
    () => [
      {
        key: 'item',
        label: 'Item',
        minWidth: 190,
        render: ({ row }) => (
          <div className="fs-12">
            <span className="fw-semibold text-dark d-block">{row.item_name}</span>
            <small className="text-muted font-monospace">{row.item_sku}</small>
          </div>
        ),
      },
      {
        name: 'requisition_quantity',
        label: 'Requisitioned',
        type: 'readonly',
        align: 'end',
        monospace: true,
        width: 95,
      },
      {
        name: 'prev_received_quantity',
        label: 'Received',
        type: 'readonly',
        align: 'end',
        monospace: true,
        width: 85,
      },
      {
        name: 'pending_receive',
        label: 'Pending',
        type: 'readonly',
        align: 'end',
        monospace: true,
        bold: true,
        cellClassName: 'text-danger',
        width: 85,
      },
      {
        name: 'challan_quantity',
        label: 'Challan Qty',
        type: 'quantity',
        minWidth: 110,
        placeholder: 'As per challan',
      },
      {
        name: 'received_quantity',
        label: 'Receive Qty',
        type: 'quantity',
        minWidth: 110,
        maxField: 'pending_receive',
        disabled: (row) => Number(row?.pending_receive || 0) <= 0,
      },
      {
        name: 'received_unit_cost',
        label: 'Unit Cost',
        type: 'currency',
        step: '0.001',
        minWidth: 115,
      },
      {
        name: 'remarks',
        label: 'Remarks',
        type: 'text',
        minWidth: 140,
        placeholder: 'Remarks',
      },
    ],
    []
  );

  const handleFormSubmit = async (values) => {
    const activeLines = (values.lines || []).filter(
      (l) => l.selected !== false && Number(l.received_quantity || 0) > 0
    );

    if (activeLines.length === 0) {
      showToast('Enter a received quantity greater than 0 for at least one item.', 'warning');
      return;
    }

    for (const l of activeLines) {
      const qty = Number(l.received_quantity || 0);
      if (qty > Number(l.pending_receive || 0)) {
        showToast(
          `Received quantity for "${l.item_name}" exceeds the pending-receive quantity (${l.pending_receive}).`,
          'warning'
        );
        return;
      }
      if (Number(l.received_unit_cost || 0) <= 0) {
        showToast(`Enter a unit cost for "${l.item_name}".`, 'warning');
        return;
      }
    }

    const submittedLines = activeLines.map((l) => ({
      requisition_line_id: String(l.requisition_line_id),
      received_quantity: String(Number(l.received_quantity || 0).toFixed(3)),
      challan_quantity:
        l.challan_quantity === '' || l.challan_quantity == null
          ? null
          : String(Number(l.challan_quantity).toFixed(3)),
      received_unit_cost: String(Number(l.received_unit_cost || 0).toFixed(3)),
      remarks: (l.remarks || '').trim() || null,
    }));

    await onSubmit(
      {
        requisition_id: values.requisition_id,
        warehouse_id: values.warehouse_id,
        receive_date: values.receive_date,
        remarks: values.remarks?.trim() || null,
        lines: submittedLines,
      },
      form
    );
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && onHide?.()}
      title="Receive General Items from Requisition"
      size="xl"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Receive General Items"
      submitDisabled={submitting || !requisitionId || !warehouseId || loadingLines}
    >
      <div style={{ maxHeight: '72vh', overflowY: 'auto', overflowX: 'hidden' }} className="pe-1">
        <Row className="g-3">
          <RHFCompanyField
            name="company"
            col={12}
            utilsApi={grnApi.getUtils}
            resetFieldsOnChange={['requisition_id', 'warehouse_id']}
            disabled={submitting}
          />

          <Col md={6}>
            <RHFDropdown
              name="requisition_id"
              type="erp_inv_grn_req_lookup"
              lookupFn={reqLookup}
              companyId={companyId}
              label="Requisition"
              required
              disabled={!companyId}
            />
          </Col>

          <Col md={6}>
            <RHFDropdown
              name="warehouse_id"
              type="erp_inv_grn_warehouse"
              utilsApi={grnApi.getUtils}
              companyId={companyId}
              label="Warehouse"
              required
              disabled={!companyId}
            />
          </Col>

          <Col md={6}>
            <RHFDatePicker
              name="receive_date"
              label="Receive Date"
              required
              max={todayDhaka()}
            />
          </Col>

          <Col md={12}>
            <RHFTextarea
              name="remarks"
              label="Remarks"
              rows={2}
              placeholder="Enter remarks…"
            />
          </Col>
        </Row>

        {requisitionId && (
          <div className="mt-4">
            {loadingLines ? (
              <div className="d-flex justify-content-center py-4">
                <Spinner animation="border" size="sm" variant="primary" />
              </div>
            ) : (
              <RHFLineItemsGrid
                control={form.control}
                setValue={form.setValue}
                name="lines"
                mode="pick"
                title="General Requisition Items"
                columns={lineColumns}
                showIndex={false}
                emptyText="No pending general items available to receive on this requisition."
                disabled={submitting}
              />
            )}
          </div>
        )}
      </div>
    </CrudModal>
  );
}

export default CreateGeneralGrnModal;
