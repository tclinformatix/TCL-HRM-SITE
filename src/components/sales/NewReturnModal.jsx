'use client';

import { useEffect, useState } from 'react';
import { Alert, Col, Form, Row, Table } from 'react-bootstrap';
import { AppModal, UniversalSearchableDropdown, showToast } from '@/core';
import { salesReturnCrudApi } from '@/app/(admin)/sales-management/_shared/salesO2cApi';
import { Field } from './SalesDocumentModal';
import { RETURN_CONDITIONS, money, returnCap } from './salesHelpers';

const today = () => new Date().toISOString().slice(0, 10);
const readVal = (e) => {
  const raw = e && typeof e === 'object' && 'target' in e ? e.target?.value : e;
  return raw == null ? '' : String(raw);
};

/**
 * Take goods back from a delivery. With `invoiceId` the lines are the ones billed on that invoice
 * and receiving them raises a credit note; without it only delivered, unbilled goods can come back.
 */
const NewReturnModal = ({
  show,
  onHide,
  companyId,
  deliveryId,
  invoiceId,
  onCreated,
}) => {
  const [lines, setLines] = useState([]);
  const [picked, setPicked] = useState({});
  const [header, setHeader] = useState({
    return_date: today(),
    reason: '',
    warehouse: '',
  });
  const [warehouses, setWarehouses] = useState([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!show || !deliveryId) return;
    setPicked({});
    setHeader({ return_date: today(), reason: '', warehouse: '' });
    setLoading(true);
    Promise.all([
      salesReturnCrudApi.returnableLines(deliveryId, invoiceId || undefined),
      salesReturnCrudApi.getLookups(companyId),
    ])
      .then(([rows, lookups]) => {
        setLines(rows?.data || []);
        setWarehouses(lookups?.data?.warehouses || []);
      })
      .catch((err) => {
        setLines([]);
        showToast(err.message || 'Failed to load the delivery lines', 'danger');
      })
      .finally(() => setLoading(false));
  }, [show, deliveryId, invoiceId, companyId]);

  const set = (id, key, value) =>
    setPicked((p) => ({ ...p, [id]: { condition: 'GOOD', ...p[id], [key]: value } }));
  const chosen = lines.filter((l) => Number(picked[l.id]?.quantity) > 0);
  const invalid = chosen.some(
    (l) => Number(picked[l.id].quantity) > returnCap(l)
  );

  const submit = async () => {
    setBusy(true);
    try {
      const res = await salesReturnCrudApi.create({
        delivery: deliveryId,
        invoice: invoiceId || null,
        return_date: header.return_date,
        reason: header.reason,
        warehouse: header.warehouse || null,
        lines: chosen.map((l) => ({
          delivery_line: l.id,
          quantity: picked[l.id].quantity,
          condition: picked[l.id].condition,
        })),
      });
      onCreated?.(res?.data ?? res);
    } catch (err) {
      showToast(err.message || 'Could not create the return', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const available = lines.filter((l) => returnCap(l) > 0);
  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="Return Goods"
      size="lg"
      onSubmit={submit}
      submitLabel="Create Return"
      submitting={busy}
      loading={loading}
      submitDisabled={!chosen.length || invalid}
    >
      <Row className="g-2 mb-3">
        <Field label="Return Date" required>
          <Form.Control
            size="sm"
            type="date"
            value={header.return_date}
            onChange={(e) =>
              setHeader((h) => ({ ...h, return_date: e.target.value }))
            }
          />
        </Field>
        <Field
          label="Back Into Warehouse"
          hint="Blank: the warehouse the goods left from."
        >
          <UniversalSearchableDropdown
            showIcon={false}
            value={header.warehouse}
            placeholder="Same as delivery"
            options={warehouses.map((w) => ({
              value: String(w.id),
              label: `${w.name} (${w.code})`,
            }))}
            onChange={(e) =>
              setHeader((h) => ({ ...h, warehouse: readVal(e) }))
            }
          />
        </Field>
        <Field label="Reason">
          <Form.Control
            size="sm"
            value={header.reason}
            onChange={(e) =>
              setHeader((h) => ({ ...h, reason: e.target.value }))
            }
            placeholder="e.g. Damaged in transit"
          />
        </Field>
      </Row>
      {available.length === 0 ? (
        <Alert variant="info" className="fs-13 mb-0">
          {invoiceId
            ? 'Everything billed on this invoice has already been taken back.'
            : 'Nothing delivered and unbilled is left to take back. Return billed goods from their invoice.'}
        </Alert>
      ) : (
        <Table bordered size="sm" className="fs-13 align-middle mb-1">
          <thead className="table-light">
            <tr>
              <th>Item</th>
              <th className="text-end">Delivered</th>
              <th className="text-end">Can Return</th>
              {invoiceId && <th className="text-end">Price</th>}
              <th style={{ width: 120 }}>Return Qty</th>
              <th style={{ width: 200 }}>Condition</th>
            </tr>
          </thead>
          <tbody>
            {available.map((l) => (
              <tr key={l.id}>
                <td>{l.item_name}</td>
                <td className="text-end font-monospace">
                  {Number(l.delivered)} {l.uom_symbol}
                </td>
                <td className="text-end font-monospace">
                  {Number(l.returnable)}
                </td>
                {invoiceId && (
                  <td className="text-end font-monospace">
                    {money(l.unit_price)}
                  </td>
                )}
                <td>
                  <Form.Control
                    size="sm"
                    type="number"
                    min="0"
                    step="0.001"
                    value={picked[l.id]?.quantity || ''}
                    isInvalid={
                      Number(picked[l.id]?.quantity) > returnCap(l)
                    }
                    onChange={(e) => set(l.id, 'quantity', e.target.value)}
                  />
                </td>
                <td>
                  <UniversalSearchableDropdown
                    showIcon={false}
                    value={picked[l.id]?.condition || 'GOOD'}
                    options={RETURN_CONDITIONS}
                    onChange={(e) => set(l.id, 'condition', readVal(e))}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      {invoiceId && (
        <Col className="fs-11 text-muted">
          Receiving the return puts the stock back at its original cost and
          raises a draft credit note at these prices.
        </Col>
      )}
    </AppModal>
  );
};

export default NewReturnModal;
