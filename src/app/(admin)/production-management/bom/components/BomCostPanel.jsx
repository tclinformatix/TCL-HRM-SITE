'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Badge, Card, CardBody, Col, Form, Row, Table } from 'react-bootstrap';
import {
  AppButton,
  CrudTreeTable,
  KpiTile,
  UniversalDatePicker,
  formatAmount,
  readEventValue,
  showToast,
  todayDhaka,
} from '@/core';
import { bomApi } from '@/components/production/productionApi';
import {
  COST_SOURCES,
  OUTPUT_TYPES,
  expandableIds,
  labelOf,
  visibleTreeRows,
} from '@/components/production/productionHelpers';

const qty = (value) =>
  Number(value || 0).toLocaleString(undefined, { maximumFractionDigits: 3 });

/** Explosion + cost roll-up preview for a BOM at a quantity and a date (nothing is posted). */
const BomCostPanel = ({ bom }) => {
  const [quantity, setQuantity] = useState(String(Number(bom.output_quantity)));
  const [onDate, setOnDate] = useState(todayDhaka());
  const [data, setData] = useState(null);
  const [expanded, setExpanded] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!(Number(quantity) > 0)) {
      showToast('Enter a quantity above zero.', 'warning');
      return;
    }
    setLoading(true);
    try {
      const res = await bomApi.costRollup(bom.id, { quantity, date: onDate });
      setData(res?.data || null);
      setError('');
      setExpanded(expandableIds(res?.data?.rows));
    } catch (err) {
      setData(null);
      setError(err?.message || 'Failed to cost the BOM');
    } finally {
      setLoading(false);
    }
  }, [bom.id, quantity, onDate]);

  useEffect(() => {
    load();
  }, [bom.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const rows = useMemo(
    () => visibleTreeRows(data?.rows, expanded),
    [data, expanded]
  );

  const toggle = useCallback(
    (row) =>
      setExpanded((ids) => {
        const next = new Set(ids);
        if (next.has(row.id)) next.delete(row.id);
        else next.add(row.id);
        return next;
      }),
    []
  );

  const columns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Component',
        render: (v, r) => (
          <span>
            <span className="fw-semibold">{v}</span>{' '}
            <span className="text-muted fs-11">{r.item_sku}</span>
            {r.sub_bom && (
              <span className="text-muted fs-11">
                {' '}
                · {r.sub_bom.code} v{r.sub_bom.version}
              </span>
            )}
          </span>
        ),
      },
      {
        key: 'quantity',
        label: 'Gross Qty',
        align: 'end',
        width: 130,
        render: (v, r) => (
          <span className="font-monospace">
            {qty(v)} {r.uom_symbol}
          </span>
        ),
      },
      {
        key: 'scrap_percent',
        label: 'Scrap',
        align: 'end',
        width: 80,
        render: (v) => (Number(v) ? `${Number(v)}%` : '—'),
      },
      {
        key: 'base_quantity',
        label: 'Base Qty',
        align: 'end',
        width: 130,
        render: (v, r) => (
          <span className="font-monospace">
            {qty(v)} {r.base_uom_symbol}
          </span>
        ),
      },
      {
        key: 'unit_cost',
        label: 'Unit Cost',
        align: 'end',
        width: 120,
        render: (v) => <span className="font-monospace">{formatAmount(v)}</span>,
      },
      {
        key: 'cost',
        label: 'Cost',
        align: 'end',
        width: 130,
        render: (v) => (
          <span className="font-monospace fw-semibold">{formatAmount(v)}</span>
        ),
      },
      {
        key: 'cost_source',
        label: 'Priced From',
        width: 140,
        render: (v, r) =>
          r.missing_bom && v !== 'bom' ? (
            <Badge bg="soft-danger" className="text-danger">
              No BOM · {COST_SOURCES[v]?.label}
            </Badge>
          ) : (
            <Badge
              bg={`soft-${COST_SOURCES[v]?.variant || 'secondary'}`}
              className={`text-${COST_SOURCES[v]?.variant || 'secondary'}`}
            >
              {COST_SOURCES[v]?.label || v}
            </Badge>
          ),
      },
    ],
    []
  );

  const t = data?.totals;

  return (
    <div className="d-flex flex-column gap-3">
      <Card className="border-0 shadow-sm">
        <CardBody className="p-3">
          <Row className="g-2 align-items-end">
            <Col xs={6} md={3}>
              <Form.Label className="fs-12 fw-semibold mb-1">
                Quantity ({bom.output_uom_symbol})
              </Form.Label>
              <Form.Control
                size="sm"
                type="number"
                min="0"
                step="0.001"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </Col>
            <Col xs={6} md={3}>
              <Form.Label className="fs-12 fw-semibold mb-1">
                Costs and Rates as of
              </Form.Label>
              <UniversalDatePicker
                type="date"
                value={onDate}
                onChange={(e) => setOnDate(readEventValue(e))}
              />
            </Col>
            <Col
              xs={12}
              md={6}
              className="d-flex gap-2 justify-content-md-end"
            >
              <AppButton
                size="sm"
                variant="primary"
                icon="solar:calculator-broken"
                onClick={load}
                loading={loading}
              >
                Recalculate
              </AppButton>
            </Col>
          </Row>
          <div className="text-muted fs-12 mt-2">
            A preview at today&apos;s stock costs and work-center rates.
            Production orders cost at what is actually issued and logged.
          </div>
        </CardBody>
      </Card>

      {error && <div className="alert alert-danger fs-13 mb-0">{error}</div>}

      {data && (
        <>
          <Row className="g-3">
            <Col sm={6} xl={3}>
              <KpiTile
                label="Material"
                value={formatAmount(t.material)}
                icon="solar:box-broken"
                variant="primary"
              />
            </Col>
            <Col sm={6} xl={3}>
              <KpiTile
                label="Conversion"
                value={formatAmount(t.conversion)}
                icon="solar:settings-minimalistic-broken"
                variant="info"
                sub={`Labour ${formatAmount(t.labour)} · Machine ${formatAmount(t.machine)} · Overhead ${formatAmount(t.overhead)}`}
              />
            </Col>
            <Col sm={6} xl={3}>
              <KpiTile
                label="Batch Cost"
                value={formatAmount(t.batch_cost)}
                icon="solar:wallet-money-broken"
                variant="warning"
                sub={
                  Number(t.by_product_recovery)
                    ? `After ${formatAmount(t.by_product_recovery)} by-product recovery`
                    : undefined
                }
              />
            </Col>
            <Col sm={6} xl={3}>
              <KpiTile
                label={`Unit Cost / ${data.base_uom_symbol}`}
                value={formatAmount(t.unit_cost)}
                icon="solar:tag-price-broken"
                variant="success"
                sub={`Main product carries ${Number(t.main_cost_share_percent)}% = ${formatAmount(t.main_cost)}`}
              />
            </Col>
          </Row>

          {data.warnings?.length > 0 && (
            <div className="alert alert-warning fs-13 mb-0">
              <ul className="mb-0 ps-3">
                {data.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          <CrudTreeTable
            title={`Materials — ${qty(data.quantity)} ${data.uom_symbol}`}
            titleIcon="solar:layers-minimalistic-broken"
            data={rows}
            columns={columns}
            expandedIds={expanded}
            onToggleExpand={toggle}
            onExpandAll={() => setExpanded(expandableIds(data?.rows))}
            onCollapseAll={() => setExpanded(new Set())}
            treeKey="name"
            isNavigation={false}
            hideSubHeader={true}
            emptyText="No exploded material lines."
          />

          <Row className="g-3">
            <Col lg={7}>
              <Card className="border-0 shadow-sm h-100">
                <CardBody className="p-3">
                  <h6 className="fw-bold mb-2">Conversion by Operation</h6>
                  {data.operations.length === 0 ? (
                    <div className="text-muted fs-13">
                      No routing — no conversion cost.
                    </div>
                  ) : (
                    <Table bordered size="sm" className="fs-13 mb-0">
                      <thead className="table-light">
                        <tr>
                          <th>BOM</th>
                          <th>Operation</th>
                          <th>Work Center</th>
                          <th className="text-end">Hours</th>
                          <th className="text-end">Labour</th>
                          <th className="text-end">Machine</th>
                          <th className="text-end">Overhead</th>
                          <th className="text-end">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.operations.map((o) => (
                          <tr key={`${o.bom}-${o.sequence}`}>
                            <td className="font-monospace fs-11">{o.bom}</td>
                            <td>
                              {o.sequence} · {o.name}
                            </td>
                            <td>{o.work_center}</td>
                            <td className="text-end font-monospace">
                              {o.rate_basis === 'PER_UNIT'
                                ? 'per unit'
                                : qty(o.hours)}
                            </td>
                            <td className="text-end font-monospace">
                              {formatAmount(o.labour)}
                            </td>
                            <td className="text-end font-monospace">
                              {formatAmount(o.machine)}
                            </td>
                            <td className="text-end font-monospace">
                              {formatAmount(o.overhead)}
                            </td>
                            <td className="text-end font-monospace fw-semibold">
                              {formatAmount(o.total)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </CardBody>
              </Card>
            </Col>
            <Col lg={5}>
              <Card className="border-0 shadow-sm h-100">
                <CardBody className="p-3">
                  <h6 className="fw-bold mb-2">Outputs</h6>
                  <Table bordered size="sm" className="fs-13 mb-0">
                    <thead className="table-light">
                      <tr>
                        <th>Item</th>
                        <th>Type</th>
                        <th className="text-end">Qty</th>
                        <th className="text-end">Cost</th>
                        <th className="text-end">Per Unit</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr className="table-active">
                        <td className="fw-semibold">{data.bom.item}</td>
                        <td>Main ({Number(t.main_cost_share_percent)}%)</td>
                        <td className="text-end font-monospace">
                          {qty(data.base_quantity)} {data.base_uom_symbol}
                        </td>
                        <td className="text-end font-monospace">
                          {formatAmount(t.main_cost)}
                        </td>
                        <td className="text-end font-monospace">
                          {formatAmount(t.unit_cost)}
                        </td>
                      </tr>
                      {data.outputs.map((o) => (
                        <tr key={o.item}>
                          <td>{o.name}</td>
                          <td>
                            {labelOf(OUTPUT_TYPES, o.output_type)}
                            {o.output_type === 'CO_PRODUCT'
                              ? ` (${Number(o.cost_share_percent)}%)`
                              : ''}
                          </td>
                          <td className="text-end font-monospace">
                            {qty(o.quantity)} {o.uom_symbol}
                          </td>
                          <td className="text-end font-monospace">
                            {o.output_type === 'BY_PRODUCT'
                              ? `−${formatAmount(o.cost)}`
                              : formatAmount(o.cost)}
                          </td>
                          <td className="text-end font-monospace">
                            {formatAmount(o.unit_cost)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                </CardBody>
              </Card>
            </Col>
          </Row>
        </>
      )}
    </div>
  );
};

export default BomCostPanel;
