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
  RHFTextarea,
  showToast,
  zodResolver,
} from '@/core';
import { grnApi } from '../utils/grnApi';
import { GRN_GENERAL_CREATE_SCHEMA } from '../config/form.config';

export function CreateGeneralGrnModal({
  show,
  onHide,
  onSubmit,
  companyId = '',
  submitting = false,
}) {
  const [lines, setLines] = useState([]);

  const form = useForm({
    resolver: zodResolver(GRN_GENERAL_CREATE_SCHEMA),
    defaultValues: {
      requisition_id: '',
      warehouse_id: '',
      receive_date: new Date().toLocaleDateString('en-CA'),
      remarks: '',
    },
  });

  const { reset, watch } = form;
  const requisitionId = watch('requisition_id');
  const warehouseId = watch('warehouse_id');

  const reqLookup = useMemo(() => (params) => grnApi.lookups.requisitions(params), []);

  useEffect(() => {
    if (show) {
      reset({
        requisition_id: '',
        warehouse_id: '',
        receive_date: new Date().toLocaleDateString('en-CA'),
        remarks: '',
      });
      setLines([]);
    }
  }, [show, reset]);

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
      setLines([]);
      return;
    }
    if (!reqLinesData) return;

    setLines(
      (reqLinesData.requisition_general_lines || []).map((l) => {
        const pending = Number(l.pending_receive || 0);
        return {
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
  }, [requisitionId, reqLinesData]);

  const handleLineChange = (index, field, value) => {
    setLines((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], [field]: value };
      return next;
    });
  };

  const handleFormSubmit = async (values) => {
    const submittedLines = lines
      .filter((l) => Number(l.received_quantity || 0) > 0)
      .map((l) => ({
        requisition_line_id: String(l.requisition_line_id),
        received_quantity: String(Number(l.received_quantity || 0).toFixed(3)),
        challan_quantity:
          l.challan_quantity === '' || l.challan_quantity == null
            ? null
            : String(Number(l.challan_quantity).toFixed(3)),
        received_unit_cost: String(Number(l.received_unit_cost || 0).toFixed(3)),
        remarks: (l.remarks || '').trim() || null,
      }));

    if (submittedLines.length === 0) {
      showToast('Enter a received quantity greater than 0 for at least one item.', 'warning');
      return;
    }

    for (const l of lines) {
      const qty = Number(l.received_quantity || 0);
      if (qty > l.pending_receive) {
        showToast(
          `Received quantity for "${l.item_name}" exceeds the pending-receive quantity (${l.pending_receive}).`,
          'warning'
        );
        return;
      }
      if (qty > 0 && Number(l.received_unit_cost || 0) <= 0) {
        showToast(`Enter a unit cost for "${l.item_name}".`, 'warning');
        return;
      }
    }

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
      <div style={{ maxHeight: '72vh', overflowY: 'auto' }} className="pe-1">
        <Row className="g-3">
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
              max={new Date().toLocaleDateString('en-CA')}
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
            <h6 className="fw-semibold text-primary border-bottom pb-1.5 mb-2 fs-13">
              General Requisition Items
            </h6>
            {loadingLines ? (
              <div className="d-flex justify-content-center py-4">
                <Spinner animation="border" size="sm" variant="primary" />
              </div>
            ) : lines.length === 0 ? (
              <p className="text-muted fs-13 py-3 text-center">
                No pending general items available to receive on this requisition.
              </p>
            ) : (
              <div className="table-responsive border rounded">
                <Table className="align-middle mb-0 table-sm" hover>
                  <thead className="table-light">
                    <tr>
                      <th className="px-2 py-2 fs-11 text-muted" style={{ minWidth: 200 }}>
                        Item
                      </th>
                      <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 90 }}>
                        Requisitioned
                      </th>
                      <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 90 }}>
                        Received
                      </th>
                      <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 90 }}>
                        Pending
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
                      <th className="px-2 py-2 fs-11 text-muted text-end" style={{ width: 120 }}>
                        Unit Cost
                      </th>
                      <th className="px-2 py-2 fs-11 text-muted" style={{ minWidth: 150 }}>
                        Remarks
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((line, idx) => (
                      <tr key={line.requisition_line_id}>
                        <td className="px-2 py-1.5 fs-12">
                          <span className="fw-semibold text-dark d-block">{line.item_name}</span>
                          <small className="text-muted font-monospace">{line.item_sku}</small>
                        </td>
                        <td className="px-2 py-1.5 fs-12 text-end font-monospace">
                          {line.requisition_quantity}
                        </td>
                        <td className="px-2 py-1.5 fs-12 text-end font-monospace">
                          {line.prev_received_quantity}
                        </td>
                        <td className="px-2 py-1.5 fs-12 text-end font-monospace fw-semibold text-danger">
                          {line.pending_receive}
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
                            max={line.pending_receive}
                            step="0.001"
                            disabled={line.pending_receive <= 0}
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <Form.Control
                            type="number"
                            size="sm"
                            className="text-end font-monospace"
                            value={line.received_unit_cost}
                            onChange={(e) =>
                              handleLineChange(idx, 'received_unit_cost', e.target.value)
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

export default CreateGeneralGrnModal;
