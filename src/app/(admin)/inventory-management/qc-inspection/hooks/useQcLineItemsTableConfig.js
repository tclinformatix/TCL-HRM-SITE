'use client';

import { useMemo } from 'react';
import { Form } from 'react-bootstrap';
import { AppBadge } from '@/core';
import CopyButton from '@/components/ui/CopyButton';

export function useQcLineItemsTableConfig({
  isEditing = false,
  setLineItemsData = () => {},
  dispositionOptions = [],
  submitting = false,
} = {}) {
  const handleCellChange = (lineId, field, value) => {
    setLineItemsData((prev) =>
      prev.map((item) => {
        if (item.line_id !== lineId) return item;
        const updated = { ...item, [field]: value };
        if (field === 'inspected_quantity' || field === 'accepted_quantity') {
          const inspected = Number(updated.inspected_quantity || 0);
          const accepted = Number(updated.accepted_quantity || 0);
          updated.rejected_quantity =
            inspected >= accepted ? String((inspected - accepted).toFixed(3)) : '0.000';
        }
        return updated;
      })
    );
  };

  const columns = useMemo(
    () => [
      {
        key: 'item_name',
        label: 'Item',
        width: 170,
        render: (_, record) => (
          <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '140px' }}>
            <span className="fw-semibold text-dark d-block">{record?.item_name || '—'}</span>
            <span className="d-flex gap-1 justify-content-between">
              <span className="fs-12 text-muted d-block">
                SKU:{' '}
                <span className="font-monospace text-secondary fw-semibold">
                  {record?.item_sku || '—'}
                </span>
              </span>
              {record?.item_sku && <CopyButton text={record.item_sku} label="Item SKU" />}
            </span>
          </div>
        ),
      },
      {
        key: 'quantity',
        label: 'Qty / Cost',
        align: 'right',
        width: 110,
        render: (_, record) => {
          const qty = record?.quantity ?? record?.received_quantity ?? 0;
          const cost = record?.unit_cost ?? record?.unit_price ?? 0;
          return (
            <div className="text-end font-monospace fs-12">
              <span className="text-dark fw-semibold d-block">
                {Number(qty).toLocaleString('en-US', {
                  minimumFractionDigits: 3,
                  maximumFractionDigits: 3,
                })}
              </span>
              <span className="text-muted d-block small">
                Cost:{' '}
                {Number(cost).toLocaleString('en-US', {
                  minimumFractionDigits: 3,
                  maximumFractionDigits: 3,
                })}
              </span>
            </div>
          );
        },
      },
      {
        key: 'line_total',
        label: 'Amounts',
        align: 'right',
        width: 120,
        render: (_, record) => {
          const qty = Number(record?.quantity ?? record?.received_quantity ?? 0);
          const cost = Number(record?.unit_cost ?? record?.unit_price ?? 0);
          const gross =
            record?.gross_amount != null ? Number(record.gross_amount) : qty * cost;
          const tax = Number(record?.tax_amount ?? 0);
          const total = record?.line_total != null ? Number(record.line_total) : gross + tax;
          return (
            <div className="text-end font-monospace fs-12">
              <span className="fw-semibold text-dark d-block">
                Total:{' '}
                {Number(total).toLocaleString('en-US', {
                  minimumFractionDigits: 3,
                  maximumFractionDigits: 3,
                })}
              </span>
              <span className="text-muted d-block small">
                G: {Number(gross).toFixed(2)} | T: {Number(tax).toFixed(2)}
              </span>
            </div>
          );
        },
      },
      {
        key: 'inspected_quantity',
        label: 'Inspected (Accepted/Rejected)',
        align: 'right',
        width: 140,
        render: (_, record) => {
          if (isEditing) {
            const maxVal = Number(record?.quantity ?? record?.received_quantity ?? 0);
            return (
              <div className="d-flex flex-column gap-1" style={{ minWidth: '110px' }}>
                <div>
                  <Form.Label className="text-muted mb-0 d-block" style={{ fontSize: '10px' }}>
                    Inspected
                  </Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    min="0"
                    max={maxVal}
                    size="sm"
                    className="font-monospace text-end px-1"
                    style={{ height: '24px', fontSize: '11px' }}
                    value={record.inspected_quantity}
                    onChange={(e) =>
                      handleCellChange(record.line_id, 'inspected_quantity', e.target.value)
                    }
                    disabled={submitting}
                    required
                  />
                </div>
                <div className="d-flex gap-1">
                  <div className="w-50">
                    <Form.Label className="text-muted mb-0 d-block" style={{ fontSize: '10px' }}>
                      Accepted
                    </Form.Label>
                    <Form.Control
                      type="number"
                      step="0.001"
                      min="0"
                      max={Number(record.inspected_quantity || 0)}
                      size="sm"
                      className="font-monospace text-end px-1 w-100"
                      style={{ height: '24px', fontSize: '11px' }}
                      value={record.accepted_quantity}
                      onChange={(e) =>
                        handleCellChange(record.line_id, 'accepted_quantity', e.target.value)
                      }
                      disabled={submitting}
                      required
                    />
                  </div>
                  <div className="w-50">
                    <Form.Label className="text-muted mb-0 d-block" style={{ fontSize: '10px' }}>
                      Rejected
                    </Form.Label>
                    <Form.Control
                      type="number"
                      step="0.001"
                      min="0"
                      size="sm"
                      className="font-monospace text-end px-1 w-100"
                      style={{ height: '24px', fontSize: '11px' }}
                      value={record.rejected_quantity}
                      onChange={(e) =>
                        handleCellChange(record.line_id, 'rejected_quantity', e.target.value)
                      }
                      disabled={submitting}
                      required
                    />
                  </div>
                </div>
              </div>
            );
          }
          return (
            <div className="d-flex flex-column text-end font-monospace fs-12">
              <span className="text-dark d-block">
                Insp: {Number(record?.inspected_quantity || 0).toFixed(3)}
              </span>
              <span className="text-success small fw-semibold">
                Accepted: {Number(record?.accepted_quantity || 0).toFixed(3)}
              </span>
              <span className="text-danger small fw-semibold">
                Rejected: {Number(record?.rejected_quantity || 0).toFixed(3)}
              </span>
            </div>
          );
        },
      },
      {
        key: 'disposition',
        label: 'Disposition / Adj.',
        align: 'center',
        width: 140,
        render: (_, record) => {
          if (isEditing) {
            return (
              <div className="d-flex flex-column gap-1" style={{ minWidth: '120px' }}>
                <div>
                  <Form.Label
                    className="text-muted mb-0 d-block text-start"
                    style={{ fontSize: '10px' }}
                  >
                    Disposition
                  </Form.Label>
                  <Form.Select
                    size="sm"
                    value={record.disposition || ''}
                    onChange={(e) =>
                      handleCellChange(record.line_id, 'disposition', e.target.value)
                    }
                    disabled={submitting}
                    style={{ height: '26px', fontSize: '11px' }}
                  >
                    <option value="">Select…</option>
                    {dispositionOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </Form.Select>
                </div>
                <div>
                  <Form.Label
                    className="text-muted mb-0 d-block text-start"
                    style={{ fontSize: '10px' }}
                  >
                    Price Adj.
                  </Form.Label>
                  <Form.Control
                    type="number"
                    step="0.001"
                    size="sm"
                    className="font-monospace text-end px-1"
                    style={{ height: '24px', fontSize: '11px' }}
                    value={record.price_adjustment}
                    onChange={(e) =>
                      handleCellChange(record.line_id, 'price_adjustment', e.target.value)
                    }
                    disabled={submitting}
                  />
                </div>
              </div>
            );
          }

          const dispVal = record?.disposition_display || record?.disposition;
          let variant = 'soft-secondary';
          if (dispVal) {
            const upper = dispVal.toUpperCase();
            if (upper.includes('ACCEPT')) variant = 'soft-success';
            else if (upper.includes('REJECT')) variant = 'soft-danger';
            else if (upper.includes('REWORK')) variant = 'soft-warning';
          }
          return (
            <div className="d-inline-flex flex-column align-items-center text-center font-monospace fs-12">
              {dispVal && <AppBadge variant={variant} size="sm">{dispVal}</AppBadge>}
              <span className="text-muted d-block small">
                Adj: {Number(record?.price_adjustment || 0).toFixed(3)}
              </span>
            </div>
          );
        },
      },
      {
        key: 'defect_reason',
        label: 'Defect Reason / Remarks',
        width: 140,
        render: (_, record) => {
          if (isEditing) {
            return (
              <div className="d-flex flex-column gap-1" style={{ minWidth: '110px' }}>
                <div>
                  <Form.Label className="text-muted mb-0 d-block" style={{ fontSize: '10px' }}>
                    Defect Reason
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={1}
                    size="sm"
                    className="px-1 py-0.5"
                    style={{ fontSize: '11px' }}
                    value={record.defect_reason || ''}
                    onChange={(e) =>
                      handleCellChange(record.line_id, 'defect_reason', e.target.value)
                    }
                    disabled={submitting}
                    placeholder="Reason"
                  />
                </div>
                <div>
                  <Form.Label className="text-muted mb-0 d-block" style={{ fontSize: '10px' }}>
                    Remarks
                  </Form.Label>
                  <Form.Control
                    as="textarea"
                    rows={1}
                    size="sm"
                    className="px-1 py-0.5"
                    style={{ fontSize: '11px' }}
                    value={record.remarks || ''}
                    onChange={(e) => handleCellChange(record.line_id, 'remarks', e.target.value)}
                    disabled={submitting}
                    placeholder="Remarks"
                  />
                </div>
              </div>
            );
          }
          return (
            <div
              className="text-wrap text-muted fs-12"
              style={{ whiteSpace: 'normal', minWidth: '100px', maxWidth: '180px' }}
            >
              {record?.defect_reason && (
                <div className="text-truncate" title={record.defect_reason}>
                  <strong>Reason:</strong> {record.defect_reason}
                </div>
              )}
              {record?.remarks && (
                <div className="text-truncate" title={record.remarks}>
                  <strong>Remarks:</strong> {record.remarks}
                </div>
              )}
              {!record?.defect_reason && !record?.remarks && '—'}
            </div>
          );
        },
      },
    ],
    [isEditing, dispositionOptions, submitting]
  );

  return { columns };
}

export default useQcLineItemsTableConfig;
