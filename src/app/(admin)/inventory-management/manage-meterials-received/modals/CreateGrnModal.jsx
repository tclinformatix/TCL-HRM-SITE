'use client';

import { useEffect, useMemo, useState } from 'react';
import { Col, Form, Row, Spinner, Table } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  FEATURE_KEYS,
  RHFDatePicker,
  RHFDropdown,
  RHFTextInput,
  RHFTextarea,
  showToast,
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
  companyId = '',
  submitting = false,
}) {
  const [lines, setLines] = useState([]);
  const [poHeader, setPoHeader] = useState(null);

  const form = useForm({
    resolver: zodResolver(GRN_HEADER_CREATE_SCHEMA),
    defaultValues: {
      purchase_order_id: '',
      warehouse_id: '',
      challan_no: '',
      settlement_mode: 'SUPPLIER',
      receive_date: new Date().toLocaleDateString('en-CA'),
      transport_cost_currency_id: '',
      remarks: '',
    },
  });

  const { reset, watch, setValue } = form;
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
        purchase_order_id: '',
        warehouse_id: '',
        challan_no: '',
        settlement_mode: 'SUPPLIER',
        receive_date: new Date().toLocaleDateString('en-CA'),
        transport_cost_currency_id: baseCurrencyData?.base_currency_id
          ? String(baseCurrencyData.base_currency_id)
          : '',
        remarks: '',
      });
      setLines([]);
      setPoHeader(null);
    }
  }, [show, reset, baseCurrencyData?.base_currency_id]);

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
      setLines([]);
      setPoHeader(null);
      setValue('settlement_mode', 'SUPPLIER');
      return;
    }
    if (!poData) return;

    const header = poData.po_header || null;
    setPoHeader(header);
    setValue('settlement_mode', header?.settlement_mode || 'SUPPLIER');

    const poLines = poData.po_lines || [];
    setLines(
      poLines.map((line) => {
        const ordered = Number(line.ordered_quantity || 0);
        const received = Number(line.received_quantity || 0);
        const remaining = Math.max(0, ordered - received);
        return {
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

  const handleLineChange = (index, field, value) => {
    setLines((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleFormSubmit = async (values) => {
    if (transportRate.error) {
      showToast(transportRate.error, 'warning');
      return;
    }

    const submittedLines = lines
      .filter((l) => Number(l.received_quantity || 0) > 0)
      .map((l) => ({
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

    if (submittedLines.length === 0) {
      showToast('Please enter a received quantity greater than 0 for at least one item.', 'warning');
      return;
    }

    for (const l of lines) {
      const qty = Number(l.received_quantity || 0);
      if (qty > l.remaining_quantity) {
        showToast(
          `Received quantity for "${l.item_name}" exceeds the remaining ordered quantity (${l.remaining_quantity}).`,
          'warning'
        );
        return;
      }
    }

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
      <div style={{ maxHeight: '72vh', overflowY: 'auto' }} className="pe-1">
        <Row className="g-3">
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
              max={new Date().toLocaleDateString('en-CA')}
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
            <h6 className="fw-semibold text-primary border-bottom pb-1.5 mb-2 fs-13">
              Line Items
            </h6>
            {loadingLines ? (
              <div className="d-flex justify-content-center py-4">
                <Spinner animation="border" size="sm" variant="primary" />
              </div>
            ) : lines.length === 0 ? (
              <p className="text-muted fs-13 py-3 text-center">
                No receivable line items found on this Purchase Order.
              </p>
            ) : (
              <div className="table-responsive border rounded">
                <Table className="align-middle mb-0 table-sm" hover>
                  <thead className="table-light">
                    <tr>
                      {isEmployeeSettled && (
                        <th className="px-2 py-2 fs-11 text-muted" style={{ minWidth: 150 }}>
                          Shop &amp; Challan
                        </th>
                      )}
                      <th className="px-2 py-2 fs-11 text-muted" style={{ minWidth: 200 }}>
                        Item
                      </th>
                      <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 90 }}>
                        Ordered
                      </th>
                      <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 90 }}>
                        Prev Recv
                      </th>
                      <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 90 }}>
                        Remaining
                      </th>
                      <th
                        className="px-2 py-2 fs-11 text-muted text-end"
                        style={{ width: 110 }}
                        title="Quantity written on the supplier's challan (optional)"
                      >
                        Challan Qty
                      </th>
                      <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 110 }}>
                        Receive Qty
                      </th>
                      <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 110 }}>
                        Transport
                      </th>
                      <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 110 }}>
                        Load/Unload
                      </th>
                      <th className="px-2 py-2 fs-11 text-muted" style={{ minWidth: 150 }}>
                        Remarks
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((line, idx) => (
                      <tr key={line.po_line_item_id}>
                        {isEmployeeSettled && (
                          <td className="px-2 py-1.5 fs-12">
                            <span className="fw-semibold text-dark d-block">
                              {line.shop_name || '—'}
                            </span>
                            <small className="text-muted font-monospace">
                              {line.shop_challan_no || 'No challan'}
                            </small>
                          </td>
                        )}
                        <td className="px-2 py-1.5 fs-12">
                          <span className="fw-semibold text-dark d-block">{line.item_name}</span>
                          <small className="text-muted font-monospace">{line.item_sku}</small>
                        </td>
                        <td className="px-2 py-1.5 fs-12 text-end font-monospace">
                          {line.ordered_quantity}{' '}
                          <small className="text-muted">{line.unit_symbol}</small>
                        </td>
                        <td className="px-2 py-1.5 fs-12 text-end font-monospace">
                          {line.prev_received_quantity}{' '}
                          <small className="text-muted">{line.unit_symbol}</small>
                        </td>
                        <td className="px-2 py-1.5 fs-12 text-end font-monospace fw-semibold text-danger">
                          {line.remaining_quantity}{' '}
                          <small className="text-muted">{line.unit_symbol}</small>
                        </td>
                        <td className="px-2 py-1.5">
                          <Form.Control
                            type="number"
                            size="sm"
                            className="text-end font-monospace"
                            value={line.challan_quantity}
                            onChange={(e) =>
                              handleLineChange(idx, 'challan_quantity', e.target.value)
                            }
                            min={0}
                            step="0.001"
                            placeholder="As per challan"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <Form.Control
                            type="number"
                            size="sm"
                            className="text-end font-monospace"
                            value={line.received_quantity}
                            onChange={(e) =>
                              handleLineChange(idx, 'received_quantity', e.target.value)
                            }
                            min={0}
                            max={line.remaining_quantity}
                            step="0.001"
                            disabled={line.remaining_quantity <= 0}
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <Form.Control
                            type="number"
                            size="sm"
                            className="text-end font-monospace"
                            value={line.transport_cost}
                            onChange={(e) =>
                              handleLineChange(idx, 'transport_cost', e.target.value)
                            }
                            min={0}
                            step="0.001"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <Form.Control
                            type="number"
                            size="sm"
                            className="text-end font-monospace"
                            value={line.load_unload_cost}
                            onChange={(e) =>
                              handleLineChange(idx, 'load_unload_cost', e.target.value)
                            }
                            min={0}
                            step="0.001"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <Form.Control
                            as="textarea"
                            rows={2}
                            size="sm"
                            value={line.remarks}
                            onChange={(e) => handleLineChange(idx, 'remarks', e.target.value)}
                            placeholder="Remarks"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </div>
            )}
          </div>
        )}
      </div>
    </CrudModal>
  );
}

export default CreateGrnModal;
