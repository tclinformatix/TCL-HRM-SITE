'use client';

import { useEffect, useMemo, useState } from 'react';
import { Col, Form, Row, Table } from 'react-bootstrap';
import {
  AppButton,
  AppModal,
  IconifyIcon,
  UniversalDatePicker,
  UniversalSearchableDropdown,
  showToast,
} from '@/core';
import { bomApi, productionReceiptApi } from './productionApi';
import {
  OUTPUT_ROLES,
  backflushQuantity,
  labelOf,
  money,
} from './productionHelpers';
import { Field, Section, readDropdownVal } from './ProductionFormParts';

const today = () => new Date().toISOString().slice(0, 10);
const qty = (v) => Number(v || 0).toFixed(3);
const serialList = (text) =>
  text
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean);

/**
 * Receive an order's output (draft; it goes into stock once its approvers approve it). One row per output
 * of the order, plus optional scrap rows valued at the recovery value entered here. Receiving the main
 * product backflushes the backflush components in proportion.
 */
const ReceiptModal = ({
  show = false,
  onHide = () => {},
  order,
  receiptId,
  recordId,
  record,
  onSaved,
  onSubmit,
  onSuccess,
}) => {
  const resolvedId = receiptId || record?.id || recordId || null;
  const isEdit = Boolean(resolvedId);
  const [rows, setRows] = useState([]);
  const [scrap, setScrap] = useState([]);
  const [header, setHeader] = useState({
    receipt_date: today(),
    qc_required: false,
    remarks: '',
  });
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!show || !order) return;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const existing = isEdit
          ? (await productionReceiptApi.detail(resolvedId))?.data
          : null;
        if (cancelled) return;
        const lineFor = (output) =>
          existing?.lines?.find((l) => l.output === output.id);
        setHeader(
          existing
            ? {
                receipt_date: existing.receipt_date,
                qc_required: existing.qc_required,
                remarks: existing.remarks || '',
              }
            : { receipt_date: today(), qc_required: false, remarks: '' }
        );
        setRows(
          order.outputs
            .filter((o) => o.role !== 'SCRAP')
            .map((o) => {
              const line = lineFor(o);
              const open = Math.max(
                0,
                Number(o.planned_quantity) - Number(o.received_quantity)
              );
              return {
                output: o,
                quantity: line
                  ? String(Number(line.quantity))
                  : isEdit
                    ? ''
                    : String(open || ''),
                batch_number: line?.batch_number || '',
                serials: (line?.serial_numbers || []).join(', '),
              };
            })
        );
        setScrap(
          (existing?.lines || [])
            .filter((l) => l.role === 'SCRAP')
            .map((l) => ({
              item: String(l.item),
              item_label: `${l.item_name} (${l.item_sku})`,
              quantity: String(Number(l.quantity)),
              unit_value: String(Number(l.unit_value)),
            }))
        );
      } catch (err) {
        showToast(err?.message || 'Failed to load the receipt', 'danger');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [show, order, resolvedId, isEdit]);

  useEffect(() => {
    if (!show || !order?.company) return;
    const timer = setTimeout(() => {
      bomApi
        .items(order.company, search)
        .then((r) => setItems(r?.data || []))
        .catch(() => setItems([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [show, order, search]);

  const mainQuantity = Number(
    rows.find((r) => r.output.role === 'MAIN')?.quantity || 0
  );
  const backflush = useMemo(
    () =>
      (order?.components || [])
        .filter((c) => c.issue_method === 'BACKFLUSH')
        .map((c) => ({
          ...c,
          quantity: backflushQuantity(c, order, mainQuantity),
        }))
        .filter((c) => c.quantity > 0),
    [order, mainQuantity]
  );

  const scrapOptions = useMemo(() => {
    const list = items.map((i) => ({
      value: String(i.id),
      label: `${i.name} (${i.sku})`,
    }));
    scrap.forEach((s) => {
      if (s.item && !list.some((o) => o.value === String(s.item))) {
        list.push({ value: String(s.item), label: s.item_label });
      }
    });
    return list;
  }, [items, scrap]);

  const handleSubmit = async () => {
    const lines = rows
      .filter((r) => Number(r.quantity) > 0)
      .map((r) => ({
        output: r.output.id,
        quantity: r.quantity,
        batch_number: r.batch_number || undefined,
        serial_numbers: r.output.is_serial_tracked
          ? serialList(r.serials)
          : [],
      }));
    const scrapLines = scrap.filter((s) => s.item);
    if (scrapLines.some((s) => !(Number(s.quantity) > 0))) {
      showToast('Every scrap line needs a quantity above zero.', 'warning');
      return;
    }
    if (
      rows.some(
        (r) =>
          Number(r.quantity) > 0 &&
          r.output.is_batch_tracked &&
          !r.batch_number.trim()
      )
    ) {
      showToast('Enter a batch number for batch-tracked output.', 'warning');
      return;
    }
    if (!lines.length && !scrapLines.length) {
      showToast('Enter a quantity on at least one output.', 'warning');
      return;
    }

    const payload = {
      order: order.id,
      ...header,
      lines: [
        ...lines,
        ...scrapLines.map((s) => ({
          role: 'SCRAP',
          item: s.item,
          quantity: s.quantity,
          unit_value: s.unit_value || 0,
        })),
      ],
    };

    if (onSubmit) {
      await onSubmit(payload);
      return;
    }

    setSubmitting(true);
    try {
      const res = isEdit
        ? await productionReceiptApi.update(resolvedId, payload)
        : await productionReceiptApi.create(payload);
      showToast(res?.message || 'Saved', 'success');
      onSaved?.(res?.data);
      onSuccess?.();
      onHide?.();
    } catch (err) {
      showToast(err?.message || 'Save failed', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const setRow = (i, patch) =>
    setRows((list) =>
      list.map((r, idx) => (idx === i ? { ...r, ...patch } : r))
    );
  const setScrapRow = (i, patch) =>
    setScrap((list) =>
      list.map((r, idx) => (idx === i ? { ...r, ...patch } : r))
    );
  const number = (value, onChange) => (
    <Form.Control
      size="sm"
      type="number"
      min="0"
      step="0.001"
      value={value}
      onChange={(e) => onChange(e.target.value)}
    />
  );

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={`${isEdit ? 'Edit' : 'New'} Production Receipt — ${order?.order_no || ''}`}
      size="xl"
      onSubmit={handleSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Save Draft'}
      submitting={submitting}
      loading={loading}
    >
      <Row className="g-3">
        <Section title="Receipt" icon="solar:inbox-in-broken" />
        <Field label="Date" required md={3}>
          <UniversalDatePicker
            value={header.receipt_date}
            max={today()}
            onChange={(e) =>
              setHeader((h) => ({ ...h, receipt_date: readDropdownVal(e) }))
            }
          />
        </Field>
        <Field
          label="Quality Check"
          md={3}
          hint="Output waits in quarantine until QC releases it."
        >
          <Form.Check
            type="switch"
            id="receipt-qc"
            label={header.qc_required ? 'QC required' : 'No QC'}
            checked={header.qc_required}
            onChange={(e) =>
              setHeader((h) => ({ ...h, qc_required: e.target.checked }))
            }
          />
        </Field>
        <Field label="Remarks" md={6}>
          <Form.Control
            size="sm"
            value={header.remarks}
            onChange={(e) =>
              setHeader((h) => ({ ...h, remarks: e.target.value }))
            }
          />
        </Field>

        <Section title="Output" icon="solar:box-broken" />
        <Col xs={12}>
          <div className="table-responsive">
            <Table bordered size="sm" className="align-middle fs-13 mb-2">
              <thead className="table-light">
                <tr>
                  <th>Item</th>
                  <th>Role</th>
                  <th className="text-end">Planned</th>
                  <th className="text-end">Received</th>
                  <th style={{ width: 130 }}>Quantity</th>
                  <th className="text-end">Standard / unit</th>
                  <th style={{ minWidth: 160 }}>Batch / Serials</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.output.id}>
                    <td>
                      <span className="fw-semibold">{r.output.item_name}</span>{' '}
                      <span className="text-muted fs-11">
                        {r.output.item_sku}
                      </span>
                    </td>
                    <td>{labelOf(OUTPUT_ROLES, r.output.role)}</td>
                    <td className="text-end font-monospace">
                      {qty(r.output.planned_quantity)} {r.output.uom_symbol}
                    </td>
                    <td className="text-end font-monospace">
                      {qty(r.output.received_quantity)}
                    </td>
                    <td>{number(r.quantity, (v) => setRow(i, { quantity: v }))}</td>
                    <td className="text-end font-monospace">
                      {money(r.output.std_unit_value)}
                    </td>
                    <td>
                      {r.output.is_batch_tracked && (
                        <Form.Control
                          size="sm"
                          placeholder="Batch number"
                          value={r.batch_number}
                          onChange={(e) =>
                            setRow(i, { batch_number: e.target.value })
                          }
                        />
                      )}
                      {r.output.is_serial_tracked && (
                        <Form.Control
                          size="sm"
                          className="mt-1"
                          placeholder="Serials, comma separated"
                          value={r.serials}
                          onChange={(e) => setRow(i, { serials: e.target.value })}
                        />
                      )}
                      {!r.output.is_batch_tracked &&
                        !r.output.is_serial_tracked && (
                          <span className="text-muted">—</span>
                        )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </Col>

        <Section title="Recoverable Scrap" icon="solar:recive-square-broken" />
        <Col xs={12}>
          {scrap.length > 0 && (
            <Table bordered size="sm" className="align-middle fs-13 mb-2">
              <thead className="table-light">
                <tr>
                  <th style={{ minWidth: 260 }}>Item</th>
                  <th style={{ width: 140 }}>Quantity</th>
                  <th style={{ width: 160 }}>Recovery / unit</th>
                  <th style={{ width: 40 }} />
                </tr>
              </thead>
              <tbody>
                {scrap.map((s, i) => (
                  <tr key={i}>
                    <td>
                      <UniversalSearchableDropdown
                        options={scrapOptions}
                        value={s.item}
                        placeholder="Search item"
                        showIcon={false}
                        onSearchChange={setSearch}
                        onChange={(e) => {
                          const val = readDropdownVal(e);
                          setScrapRow(i, {
                            item: val,
                            item_label: scrapOptions.find(
                              (o) => o.value === val
                            )?.label,
                          });
                          setSearch('');
                        }}
                      />
                    </td>
                    <td>
                      {number(s.quantity, (v) =>
                        setScrapRow(i, { quantity: v })
                      )}
                    </td>
                    <td>
                      {number(s.unit_value, (v) =>
                        setScrapRow(i, { unit_value: v })
                      )}
                    </td>
                    <td className="text-center">
                      <button
                        type="button"
                        className="btn btn-link text-danger p-0"
                        aria-label="Remove scrap line"
                        onClick={() =>
                          setScrap((l) => l.filter((_, idx) => idx !== i))
                        }
                      >
                        <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
          <AppButton
            size="sm"
            variant="soft-primary"
            icon="solar:add-circle-broken"
            onClick={() =>
              setScrap((l) => [
                ...l,
                { item: '', quantity: '', unit_value: '' },
              ])
            }
          >
            Add Scrap
          </AppButton>
        </Col>

        {backflush.length > 0 && (
          <Col xs={12}>
            <div className="alert alert-info fs-13 mb-0">
              On approval this receipt also backflushes:{' '}
              {backflush
                .map((c) => `${c.item_name} ${qty(c.quantity)} ${c.uom_symbol}`)
                .join(', ')}
              .
            </div>
          </Col>
        )}
      </Row>
    </AppModal>
  );
};

export default ReceiptModal;
