'use client';

import { useEffect, useState } from 'react';
import { Col, Form, Row, Table } from 'react-bootstrap';
import { AppButton, AppModal, UniversalDatePicker, showToast } from '@/core';
import { productionIssueApi } from './productionApi';
import { labelOf, outstandingQuantity } from './productionHelpers';
import { Field, Section, readDropdownVal } from './ProductionFormParts';

const today = () => new Date().toISOString().slice(0, 10);
const qty = (v) => Number(v || 0).toFixed(3);

/**
 * Issue components to an order (or return unused ones). One row per order component; blank quantity = skip.
 * Issues default to what is still outstanding; more than that needs "issue more than required" (usage variance).
 */
const IssueModal = ({ show = false, onHide = () => {}, order, kind = 'ISSUE', onSaved }) => {
  const isReturn = kind === 'RETURN';
  const [rows, setRows] = useState([]);
  const [header, setHeader] = useState({
    issue_date: today(),
    remarks: '',
    allow_excess: false,
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!show || !order) return;
    setHeader({ issue_date: today(), remarks: '', allow_excess: false });
    setRows(
      order.components
        .filter((c) =>
          isReturn
            ? Number(c.issued_quantity) > 0
            : c.issue_method === 'MANUAL' || outstandingQuantity(c) > 0
        )
        .map((c) => ({
          component: c,
          quantity:
            isReturn || c.issue_method === 'BACKFLUSH'
              ? ''
              : String(outstandingQuantity(c) || ''),
          batch_note: '',
        }))
    );
  }, [show, order, isReturn]);

  const submit = async (post) => {
    const lines = rows.filter((r) => Number(r.quantity) > 0);
    if (!lines.length) {
      showToast('Enter a quantity on at least one line.', 'warning');
      return;
    }
    setSubmitting(true);
    try {
      const res = await productionIssueApi.create({
        order: order.id,
        kind,
        issue_date: header.issue_date,
        remarks: header.remarks,
        allow_excess: header.allow_excess,
        post,
        lines: lines.map((r) => ({
          component: r.component.id,
          quantity: r.quantity,
        })),
      });
      showToast(res?.message || 'Saved', 'success');
      onSaved?.(res?.data);
    } catch (err) {
      showToast(err?.message || 'Save failed', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const kindLabel = labelOf(
    [
      { value: 'ISSUE', label: 'Issue to Production' },
      { value: 'RETURN', label: 'Return from Production' },
    ],
    kind
  );

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={`${kindLabel} — ${order?.order_no || ''}`}
      size="lg"
      onSubmit={() => submit(true)}
      submitLabel={isReturn ? 'Post Return' : 'Post Issue'}
      submitting={submitting}
      extraRight={
        <AppButton
          size="sm"
          variant="outline-primary"
          disabled={submitting}
          onClick={() => submit(false)}
        >
          Save Draft
        </AppButton>
      }
    >
      <Row className="g-3">
        <Section
          title={kindLabel}
          icon={
            isReturn ? 'solar:undo-left-broken' : 'solar:box-minimalistic-broken'
          }
        />
        <Field label="Date" required md={4}>
          <UniversalDatePicker
            value={header.issue_date}
            max={today()}
            onChange={(e) =>
              setHeader((h) => ({ ...h, issue_date: readDropdownVal(e) }))
            }
          />
        </Field>
        <Field label="Remarks" md={8}>
          <Form.Control
            size="sm"
            value={header.remarks}
            onChange={(e) =>
              setHeader((h) => ({ ...h, remarks: e.target.value }))
            }
          />
        </Field>
        <Col xs={12}>
          <div className="table-responsive">
            <Table bordered size="sm" className="align-middle fs-13 mb-2">
              <thead className="table-light">
                <tr>
                  <th>Component</th>
                  <th className="text-end">Required</th>
                  <th className="text-end">Issued</th>
                  <th className="text-end">
                    {isReturn ? 'Can Return' : 'Outstanding'}
                  </th>
                  <th style={{ width: 150 }}>Quantity</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.component.id}>
                    <td>
                      <span className="fw-semibold">
                        {r.component.item_name}
                      </span>{' '}
                      <span className="text-muted fs-11">
                        {r.component.item_sku}
                      </span>
                      {r.component.issue_method === 'BACKFLUSH' && (
                        <div className="text-muted fs-11">
                          Backflushed on receipt — issue here only to get ahead
                          of it.
                        </div>
                      )}
                    </td>
                    <td className="text-end font-monospace">
                      {qty(r.component.required_quantity)}{' '}
                      {r.component.uom_symbol}
                    </td>
                    <td className="text-end font-monospace">
                      {qty(r.component.issued_quantity)}
                    </td>
                    <td className="text-end font-monospace">
                      {qty(
                        isReturn
                          ? r.component.issued_quantity
                          : outstandingQuantity(r.component)
                      )}
                    </td>
                    <td>
                      <Form.Control
                        size="sm"
                        type="number"
                        min="0"
                        step="0.001"
                        value={r.quantity}
                        onChange={(e) =>
                          setRows((list) =>
                            list.map((x, idx) =>
                              idx === i ? { ...x, quantity: e.target.value } : x
                            )
                          )
                        }
                      />
                    </td>
                  </tr>
                ))}
                {!rows.length && (
                  <tr>
                    <td colSpan={5} className="text-center text-muted">
                      {isReturn
                        ? 'Nothing has been issued to return.'
                        : 'No components to issue.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          </div>
          {!isReturn && (
            <Form.Check
              type="checkbox"
              id="issue-excess"
              className="fs-13"
              checked={header.allow_excess}
              label="Issue more than required (the extra shows as usage variance at close)"
              onChange={(e) =>
                setHeader((h) => ({ ...h, allow_excess: e.target.checked }))
              }
            />
          )}
          <div className="text-muted fs-12 mt-1">
            {isReturn
              ? 'Returned stock goes back at the average cost it was issued at.'
              : 'Stock leaves at its moving-average cost into production WIP.'}
          </div>
        </Col>
      </Row>
    </AppModal>
  );
};

export default IssueModal;
