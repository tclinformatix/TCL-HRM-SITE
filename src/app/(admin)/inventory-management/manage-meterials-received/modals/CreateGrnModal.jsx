'use client';

import { useEffect, useMemo, useState } from 'react';
import { Col, Form, Row, Spinner } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  FEATURE_KEYS,
  RHFCompanyField,
  RHFDatePicker,
  RHFDropdown,
  RHFLineItemsGrid,
  RHFTextInput,
  RHFTextarea,
  showToast,
  todayDhaka,
  zodResolver,
} from '@/core';
import { grnApi } from '../utils/grnApi';
import { GRN_HEADER_CREATE_SCHEMA } from '../config/form.config';
import useTransportRate from '../hooks/useTransportRate';
import TransportRateField from '../components/TransportRateField';

export function CreateGrnModal({
  show,
  onHide,
  onSubmit,
  submitting = false,
}) {
  const [poHeader, setPoHeader] = useState(null);

  const form = useForm({
    resolver: zodResolver(GRN_HEADER_CREATE_SCHEMA),
    defaultValues: {
      company: '',
      purchase_order_id: '',
      warehouse_id: '',
      challan_no: '',
      settlement_mode: 'SUPPLIER',
      receive_date: todayDhaka(),
      transport_cost_currency_id: '',
      remarks: '',
      lines: [],
    },
  });

  const { reset, watch, setValue } = form;
  const companyId = watch('company');
  const poId = watch('purchase_order_id');
  const currencyId = watch('transport_cost_currency_id');
  const receiveDate = watch('receive_date');
  const warehouseId = watch('warehouse_id');
  const challanNo = watch('challan_no');

  const isEmployeeSettled = poHeader?.settlement_mode === 'EMPLOYEE';
  const purchasedBy = poHeader?.settlement_employee__employee_full_name || '';

  const poLookup = useMemo(
    () => (params) => grnApi.lookups.purchaseOrders(params),
    []
  );

  // Default currency from company accounting config
  const { data: baseCurrencyData } = useQuery({
    queryKey: [FEATURE_KEYS.MANAGE_METERIALS_RECEIVED, 'base-currency', companyId],
    queryFn: () => grnApi.getUtils({ company_id: companyId, base_currency_id: 'true' }),
    enabled: Boolean(show && companyId),
  });

  useEffect(() => {
    if (show) {
      reset({
        company: form.getValues('company') || '',
        purchase_order_id: '',
        warehouse_id: '',
        challan_no: '',
        settlement_mode: 'SUPPLIER',
        receive_date: todayDhaka(),
        transport_cost_currency_id: baseCurrencyData?.base_currency_id
          ? String(baseCurrencyData.base_currency_id)
          : '',
        remarks: '',
        lines: [],
      });
      setPoHeader(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  useEffect(() => {
    if (show && baseCurrencyData?.base_currency_id && !form.getValues('transport_cost_currency_id')) {
      setValue('transport_cost_currency_id', String(baseCurrencyData.base_currency_id));
    }
  }, [show, baseCurrencyData?.base_currency_id, form, setValue]);

  // Fetch PO lines and header metadata when PO changes
  const { data: poData, isFetching: loadingLines } = useQuery({
    queryKey: [FEATURE_KEYS.MANAGE_METERIALS_RECEIVED, 'po-lines', companyId, poId],
    queryFn: () =>
      grnApi.getUtils({
        company_id: companyId,
        po_id: poId,
        po_lines: 'true',
      }),
    enabled: Boolean(show && companyId && poId),
  });

  useEffect(() => {
    if (!poId) {
      setValue('lines', []);
      setPoHeader(null);
      setValue('settlement_mode', 'SUPPLIER');
      return;
    }
    if (!poData) return;

    const header = poData.po_header || null;
    setPoHeader(header);
    setValue('settlement_mode', header?.settlement_mode || 'SUPPLIER');

    const poLines = poData.po_lines || [];
    setValue(
      'lines',
      poLines.map((line) => {
        const ordered = Number(line.ordered_quantity || 0);
        const received = Number(line.received_quantity || 0);
        const remaining = Math.max(0, ordered - received);
        return {
          selected: remaining > 0,
          po_line_item_id: line.id,
          item_name: line.item_name,
          item_sku: line.item_sku,
          ordered_quantity: ordered,
          prev_received_quantity: received,
          remaining_quantity: remaining,
          unit_symbol: line.unit_symbol || 'UOM',
          shop_name: line.shop_name || '',
          shop_challan_no:
            line.challan_document_no || line.challan_no || line.challan_invoice_no || '',
          received_quantity: remaining > 0 ? String(remaining) : '0',
          challan_quantity: '',
          transport_cost: '0.00',
          load_unload_cost: '0.00',
          remarks: '',
        };
      })
    );
  }, [poId, poData, setValue]);

  const transportRate = useTransportRate(companyId, currencyId, receiveDate);

  const lineColumns = useMemo(
    () => [
      ...(isEmployeeSettled
        ? [
            {
              key: 'shop_challan',
              label: 'Shop & Challan',
              minWidth: 150,
              render: ({ row }) => (
                <div className="fs-12">
                  <span className="fw-semibold text-dark d-block">{row.shop_name || '—'}</span>
                  <small className="text-muted font-monospace">
                    {row.shop_challan_no || 'No challan'}
                  </small>
                </div>
              ),
            },
          ]
        : []),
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
        key: 'ordered',
        label: 'Ordered',
        align: 'end',
        width: 90,
        render: ({ row }) => (
          <span className="fs-12 font-monospace">
            {row.ordered_quantity} <small className="text-muted">{row.unit_symbol}</small>
          </span>
        ),
      },
      {
        key: 'prev_recv',
        label: 'Prev Recv',
        align: 'end',
        width: 90,
        render: ({ row }) => (
          <span className="fs-12 font-monospace">
            {row.prev_received_quantity} <small className="text-muted">{row.unit_symbol}</small>
          </span>
        ),
      },
      {
        key: 'remaining',
        label: 'Remaining',
        align: 'end',
        width: 95,
        render: ({ row }) => (
          <span className="fs-12 font-monospace fw-semibold text-danger">
            {row.remaining_quantity} <small className="text-muted">{row.unit_symbol}</small>
          </span>
        ),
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
        maxField: 'remaining_quantity',
        disabled: (row) => Number(row?.remaining_quantity || 0) <= 0,
      },
      {
        name: 'transport_cost',
        label: 'Transport',
        type: 'currency',
        step: '0.001',
        minWidth: 105,
      },
      {
        name: 'load_unload_cost',
        label: 'Load/Unload',
        type: 'currency',
        step: '0.001',
        minWidth: 105,
      },
      {
        name: 'remarks',
        label: 'Remarks',
        type: 'text',
        minWidth: 140,
        placeholder: 'Remarks',
      },
    ],
    [isEmployeeSettled]
  );

  const handleFormSubmit = async (values) => {
    if (transportRate.error) {
      showToast(transportRate.error, 'warning');
      return;
    }

    const activeLines = (values.lines || []).filter(
      (l) => l.selected !== false && Number(l.received_quantity || 0) > 0
    );

    if (activeLines.length === 0) {
      showToast('Please enter a received quantity greater than 0 for at least one item.', 'warning');
      return;
    }

    for (const l of activeLines) {
      const qty = Number(l.received_quantity || 0);
      if (qty > Number(l.remaining_quantity || 0)) {
        showToast(
          `Received quantity for "${l.item_name}" exceeds the remaining ordered quantity (${l.remaining_quantity}).`,
          'warning'
        );
        return;
      }
    }

    const submittedLines = activeLines.map((l) => ({
      po_line_item_id: String(l.po_line_item_id),
      received_quantity: String(Number(l.received_quantity || 0).toFixed(3)),
      challan_quantity:
        l.challan_quantity === '' || l.challan_quantity == null
          ? null
          : String(Number(l.challan_quantity).toFixed(3)),
      transport_cost: String(Number(l.transport_cost || 0).toFixed(3)),
      load_unload_cost: String(Number(l.load_unload_cost || 0).toFixed(3)),
      remarks: l.remarks?.trim() || null,
    }));

    const payload = {
      purchase_order_id: values.purchase_order_id,
      warehouse_id: values.warehouse_id,
      challan_no: isEmployeeSettled ? null : values.challan_no?.trim() || null,
      receive_date: values.receive_date,
      transport_cost_currency_id: Number(values.transport_cost_currency_id),
      remarks: values.remarks?.trim() || null,
      lines: submittedLines,
    };

    await onSubmit(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && onHide?.()}
      title="Create Materials Received (GRN)"
      size="xl"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Create Materials Received"
      submitDisabled={
        submitting ||
        !poId ||
        !warehouseId ||
        (!isEmployeeSettled && !String(challanNo || '').trim()) ||
        loadingLines
      }
    >
      <div style={{ maxHeight: '72vh', overflowY: 'auto', overflowX: 'hidden' }} className="pe-1">
        <Row className="g-3">
          <RHFCompanyField
            name="company"
            col={12}
            utilsApi={grnApi.getUtils}
            resetFieldsOnChange={[
              'purchase_order_id',
              'warehouse_id',
              'transport_cost_currency_id',
            ]}
            disabled={submitting}
          />

          <Col md={6}>
            <RHFDropdown
              name="purchase_order_id"
              type="erp_inv_grn_po_lookup"
              lookupFn={poLookup}
              companyId={companyId}
              label="Purchase Order"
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
            {isEmployeeSettled ? (
              <Form.Group>
                <Form.Label className="fs-12 text-muted mb-1">Challan Number</Form.Label>
                <div className="border rounded bg-light-subtle px-2 py-2 fs-12 text-muted">
                  Not needed — this purchase was paid in cash
                  {purchasedBy ? ` by ${purchasedBy}` : ''}, and one receipt covers every shop. Each
                  item keeps its own shop&apos;s challan, shown in the table below.
                </div>
              </Form.Group>
            ) : (
              <RHFTextInput
                name="challan_no"
                label="Challan Number"
                required
                placeholder="e.g. CH-2026-001"
              />
            )}
          </Col>

          <Col md={6}>
            <RHFDatePicker
              name="receive_date"
              label="Receive Date"
              required
              max={todayDhaka()}
            />
          </Col>

          <Col md={6}>
            <RHFDropdown
              name="transport_cost_currency_id"
              type="erp_inv_currency"
              utilsApi={grnApi.getUtils}
              companyId={companyId}
              label="Transport Cost Currency"
              required
              disabled={!companyId}
            />
          </Col>

          <Col md={6}>
            <TransportRateField {...transportRate} />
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

        {poId && (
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
                title="Purchase Order Line Items"
                columns={lineColumns}
                showIndex={false}
                emptyText="No receivable line items found on this Purchase Order."
                disabled={submitting}
              />
            )}
          </div>
        )}
      </div>
    </CrudModal>
  );
}

export default CreateGrnModal;
