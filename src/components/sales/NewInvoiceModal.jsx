'use client';

import { useEffect, useMemo, useState } from 'react';
import { Alert, ButtonGroup, Form, Table } from 'react-bootstrap';
import {
  AppButton,
  AppModal,
  UniversalSearchableDropdown,
  showToast,
} from '@/core';
import {
  salesInvoiceCrudApi,
  salesOrderCrudApi,
} from '@/app/(admin)/sales-management/_shared/salesO2cApi';

const INVOICEABLE = 'APPROVED,PARTIALLY_DELIVERED,DELIVERED,ON_HOLD,CLOSED';
const readVal = (e) => {
  const raw = e && typeof e === 'object' && 'target' in e ? e.target?.value : e;
  return raw == null ? '' : String(raw);
};

/**
 * Raise an invoice from dispatched deliveries (one or multiple of the same customer and site),
 * or from an order (chosen lines or milestone %). Direct walk-in invoices use `DirectInvoiceModal`.
 */
const NewInvoiceModal = ({
  show,
  onHide,
  companyId,
  onCreated,
  initialOrder,
  onDirect,
  guideId,
}) => {
  const [mode, setMode] = useState('deliveries');
  const [deliveries, setDeliveries] = useState([]);
  const [picked, setPicked] = useState([]);
  const [orders, setOrders] = useState([]);
  const [order, setOrder] = useState('');
  const [lines, setLines] = useState([]);
  const [percent, setPercent] = useState('');
  const [date, setDate] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!show || !companyId) return;
    setPicked([]);
    setOrder(initialOrder || '');
    setPercent('');
    setDate('');
    setMode(initialOrder ? 'order' : 'deliveries');
    salesInvoiceCrudApi
      .invoiceableDeliveries(companyId)
      .then((r) => setDeliveries(r?.data || []))
      .catch(() => setDeliveries([]));
    salesOrderCrudApi
      .get({ company: companyId, status: INVOICEABLE, page_size: 100 })
      .then((r) =>
        setOrders(
          (r?.results || []).filter(
            (o) =>
              o.order_type !== 'INTERNAL_PROJECT' &&
              o.order_type !== 'BLANKET'
          )
        )
      )
      .catch(() => setOrders([]));
  }, [show, companyId, initialOrder]);

  useEffect(() => {
    if (!order) {
      setLines([]);
      return;
    }
    salesInvoiceCrudApi
      .orderLines(order)
      .then((r) =>
        setLines(
          (r?.data || []).map((l) => ({
            ...l,
            quantity: String(Number(l.left)),
            pick: Number(l.left) > 0,
          }))
        )
      )
      .catch(() => setLines([]));
  }, [order]);

  const first = deliveries.find((d) => String(d.id) === String(picked[0]));
  const eligible = useMemo(
    () =>
      deliveries.filter(
        (d) =>
          !first ||
          (d.customer === first.customer && d.ship_to === first.ship_to)
      ),
    [deliveries, first]
  );
  const toggle = (id) =>
    setPicked((list) =>
      list.includes(id) ? list.filter((x) => x !== id) : [...list, id]
    );
  const chosenLines = lines.filter((l) => l.pick && Number(l.quantity) > 0);
  const tooMuch = chosenLines.some(
    (l) => Number(l.quantity) > Number(l.left)
  );

  const ready =
    mode === 'deliveries'
      ? picked.length > 0
      : mode === 'order'
        ? Boolean(order) && chosenLines.length > 0 && !tooMuch
        : Boolean(order) && Number(percent) > 0 && Number(percent) <= 100;

  const submit = async () => {
    if (!ready) return;
    setBusy(true);
    try {
      const header = date ? { document_date: date } : {};
      const selectedPayload = chosenLines.map((l) => ({
        line: l.id,
        quantity: l.quantity,
      }));
      const body =
        mode === 'order' ? { lines: selectedPayload } : { percent };
      const res =
        mode === 'deliveries'
          ? await salesInvoiceCrudApi.fromDeliveries({
              deliveries: picked,
              ...header,
            })
          : await salesInvoiceCrudApi.fromOrder({
              sales_order: order,
              ...header,
              ...body,
            });
      showToast(res?.message || 'Invoice created', 'success');
      onCreated(res.data);
    } catch (err) {
      showToast(err.message || 'Could not create the invoice', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title="New Invoice"
      size="lg"
      onSubmit={submit}
      submitLabel="Create Draft Invoice"
      submitting={busy}
      submitDisabled={!ready}
      guideId={guideId}
    >
      <ButtonGroup className="mb-3">
        {[
          ['deliveries', 'From Deliveries'],
          ['order', 'From Order Lines'],
          ['milestone', 'Milestone %'],
        ].map(([value, label]) => (
          <AppButton
            key={value}
            size="sm"
            variant={mode === value ? 'primary' : 'outline-primary'}
            onClick={() => setMode(value)}
          >
            {label}
          </AppButton>
        ))}
      </ButtonGroup>
      {onDirect && (
        <button
          type="button"
          className="btn btn-link btn-sm ms-2 mb-3"
          onClick={onDirect}
        >
          Walk-in sale without an order? Direct invoice
        </button>
      )}
      <Form.Group className="mb-3" style={{ maxWidth: 220 }}>
        <Form.Label className="fs-12 fw-semibold">Invoice Date</Form.Label>
        <Form.Control
          size="sm"
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
        <Form.Text className="fs-11 text-muted">Blank means today.</Form.Text>
      </Form.Group>

      {mode === 'deliveries' &&
        (deliveries.length === 0 ? (
          <Alert variant="info" className="fs-13">
            No dispatched deliveries are waiting to be invoiced.
          </Alert>
        ) : (
          <>
            <p className="fs-12 text-muted mb-2">
              Pick one delivery, or several of the same customer and site to
              consolidate them.
            </p>
            <Table bordered hover size="sm" className="fs-13 align-middle">
              <thead className="table-light">
                <tr>
                  <th />
                  <th>Delivery</th>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Order</th>
                  <th className="text-end">Lines</th>
                </tr>
              </thead>
              <tbody>
                {eligible.map((d) => (
                  <tr
                    key={d.id}
                    className="cursor-pointer"
                    onClick={() => toggle(d.id)}
                  >
                    <td className="text-center">
                      <Form.Check readOnly checked={picked.includes(d.id)} />
                    </td>
                    <td className="font-monospace">{d.delivery_no}</td>
                    <td>{d.delivery_date}</td>
                    <td>{d.customer_name}</td>
                    <td className="font-monospace">{d.order_no}</td>
                    <td className="text-end">{d.lines}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </>
        ))}

      {mode !== 'deliveries' && (
        <Form.Group className="mb-3">
          <Form.Label className="fs-12 fw-semibold">Sales Order</Form.Label>
          <UniversalSearchableDropdown
            showIcon={false}
            value={order ? String(order) : ''}
            onChange={(e) => setOrder(readVal(e))}
            options={orders.map((o) => ({
              value: String(o.id),
              label: `${o.order_no} · ${o.customer_name}`,
            }))}
          />
        </Form.Group>
      )}
      {mode === 'order' && order && (
        <Table bordered size="sm" className="fs-13 align-middle">
          <thead className="table-light">
            <tr>
              <th />
              <th>Item</th>
              <th className="text-end">Ordered</th>
              <th className="text-end">Delivered</th>
              <th className="text-end">Can Bill</th>
              <th style={{ width: 130 }}>Quantity</th>
            </tr>
          </thead>
          <tbody>
            {lines.map((l, i) => (
              <tr key={l.id}>
                <td className="text-center">
                  <Form.Check
                    checked={l.pick}
                    disabled={Number(l.left) <= 0}
                    onChange={(e) =>
                      setLines((list) =>
                        list.map((r, j) =>
                          j === i ? { ...r, pick: e.target.checked } : r
                        )
                      )
                    }
                  />
                </td>
                <td>
                  {l.item_name}
                  {l.is_stock_item ? (
                    <span className="text-muted fs-11"> · goods</span>
                  ) : null}
                </td>
                <td className="text-end font-monospace">
                  {Number(l.quantity)} {l.uom_symbol}
                </td>
                <td className="text-end font-monospace">
                  {Number(l.delivered)}
                </td>
                <td className="text-end font-monospace">{Number(l.left)}</td>
                <td>
                  <Form.Control
                    size="sm"
                    type="number"
                    min="0"
                    step="0.001"
                    value={l.quantity}
                    disabled={!l.pick}
                    isInvalid={l.pick && Number(l.quantity) > Number(l.left)}
                    onChange={(e) =>
                      setLines((list) =>
                        list.map((r, j) =>
                          j === i ? { ...r, quantity: e.target.value } : r
                        )
                      )
                    }
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      {mode === 'milestone' && order && (
        <Form.Group style={{ maxWidth: 220 }}>
          <Form.Label className="fs-12 fw-semibold">
            Percentage of the Order
          </Form.Label>
          <Form.Control
            size="sm"
            type="number"
            min="0"
            max="100"
            step="0.001"
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
          />
          <Form.Text className="fs-11 text-muted">
            Bills this share of every order line (capped at what is left).
          </Form.Text>
        </Form.Group>
      )}
    </AppModal>
  );
};

export default NewInvoiceModal;
