'use client';

import { useCallback, useEffect, useState } from 'react';
import { Card, CardBody, Col, Row, Table } from 'react-bootstrap';
import { KpiTile } from '@/core';
import { productionCostingApi } from './productionApi';
import { money, varianceTone } from './productionHelpers';

const qty = (v) => Number(v || 0).toFixed(3);

/** Standard vs actual for an order and the variance close will post (frozen once closed). */
const OrderCostPanel = ({ orderId, refreshKey }) => {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setData((await productionCostingApi.cost(orderId))?.data || null);
      setError('');
    } catch (err) {
      setData(null);
      setError(err?.message || 'Failed to load the cost');
    }
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  if (error) return <div className="alert alert-danger fs-13 mb-0">{error}</div>;
  if (!data) return <div className="text-muted p-3">Loading…</div>;
  const v = data.variance;
  const tone = varianceTone(v.total);
  const fraction = Number(data.received_fraction);

  return (
    <div className="d-flex flex-column gap-3">
      <Row className="g-3">
        <Col sm={6} xl={3}>
          <KpiTile
            label="Actual Material"
            value={money(data.actual_material)}
            icon="solar:box-broken"
            variant="primary"
            sub={`Standard for output ${money(data.std_material_for_output)}`}
          />
        </Col>
        <Col sm={6} xl={3}>
          <KpiTile
            label="Absorbed Conversion"
            value={money(data.actual_conversion)}
            icon="solar:settings-minimalistic-broken"
            variant="info"
            sub={`Standard for output ${money(data.std_conversion_for_output)}`}
          />
        </Col>
        <Col sm={6} xl={3}>
          <KpiTile
            label="Received at Standard"
            value={money(data.received_value)}
            icon="solar:inbox-in-broken"
            variant="success"
            sub={`${(fraction * 100).toFixed(1)}% of planned output · ${money(data.standard.unit_cost)} / unit`}
          />
        </Col>
        <Col sm={6} xl={3}>
          <KpiTile
            label={data.closed ? 'Variance Posted' : 'Left in WIP'}
            value={money(v.total)}
            icon="solar:scale-broken"
            variant="warning"
            sub={<span className={tone.className}>{tone.label}</span>}
          />
        </Col>
      </Row>
      <Card className="border-0 shadow-sm">
        <CardBody className="p-3">
          <h6 className="fw-bold mb-2">
            Variance{' '}
            {data.closed?.voucher && (
              <span className="text-muted fs-12 fw-normal">
                · voucher {data.closed.voucher.doc_no}
              </span>
            )}
          </h6>
          <Table size="sm" className="fs-13 mb-0" style={{ maxWidth: 520 }}>
            <tbody>
              {[
                [
                  'Material usage',
                  v.material_usage,
                  'More or less material than standard for what was made',
                ],
                [
                  'Material price',
                  v.material_price,
                  'Issued cost against the standard unit cost',
                ],
                [
                  'Conversion',
                  v.conversion,
                  'Absorbed labour, machine and overhead against standard',
                ],
                [
                  'Yield / output mix',
                  v.yield,
                  'Co-/by-products received off their standard mix',
                ],
              ].map(([label, value, hint]) => (
                <tr key={label}>
                  <td>
                    {label}
                    <div className="text-muted fs-11">{hint}</div>
                  </td>
                  <td
                    className={`text-end font-monospace ${varianceTone(value).className}`}
                  >
                    {money(value)}
                  </td>
                </tr>
              ))}
              <tr className="fw-bold">
                <td>Total</td>
                <td className={`text-end font-monospace ${tone.className}`}>
                  {money(v.total)}
                </td>
              </tr>
            </tbody>
          </Table>
        </CardBody>
      </Card>
      <Card className="border-0 shadow-sm">
        <CardBody className="p-3">
          <h6 className="fw-bold mb-2">Material</h6>
          <div className="table-responsive">
            <Table bordered hover size="sm" className="align-middle fs-13 mb-0">
              <thead className="table-light">
                <tr>
                  <th>Component</th>
                  <th className="text-end">Standard Qty</th>
                  <th className="text-end">Issued Qty</th>
                  <th className="text-end">Std Cost / unit</th>
                  <th className="text-end">Standard</th>
                  <th className="text-end">Actual</th>
                  <th className="text-end">Usage</th>
                  <th className="text-end">Price</th>
                </tr>
              </thead>
              <tbody>
                {data.components.map((c) => (
                  <tr key={c.item_sku}>
                    <td>
                      {c.item}{' '}
                      <span className="text-muted fs-11">{c.item_sku}</span>
                    </td>
                    <td className="text-end font-monospace">
                      {qty(c.std_quantity)} {c.uom_symbol}
                    </td>
                    <td className="text-end font-monospace">
                      {qty(c.issued_quantity)}
                    </td>
                    <td className="text-end font-monospace">
                      {money(c.std_unit_cost)}
                    </td>
                    <td className="text-end font-monospace">
                      {money(c.std_value)}
                    </td>
                    <td className="text-end font-monospace">
                      {money(c.issued_value)}
                    </td>
                    <td
                      className={`text-end font-monospace ${varianceTone(c.usage_variance).className}`}
                    >
                      {money(c.usage_variance)}
                    </td>
                    <td
                      className={`text-end font-monospace ${varianceTone(c.price_variance).className}`}
                    >
                      {money(c.price_variance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </CardBody>
      </Card>
      {data.operations.length > 0 && (
        <Card className="border-0 shadow-sm">
          <CardBody className="p-3">
            <h6 className="fw-bold mb-2">Conversion</h6>
            <Table bordered hover size="sm" className="align-middle fs-13 mb-0">
              <thead className="table-light">
                <tr>
                  <th>Operation</th>
                  <th>Work Center</th>
                  <th className="text-end">Planned h</th>
                  <th className="text-end">Labour h</th>
                  <th className="text-end">Machine h</th>
                  <th className="text-end">Standard</th>
                  <th className="text-end">Absorbed</th>
                  <th className="text-end">Variance</th>
                </tr>
              </thead>
              <tbody>
                {data.operations.map((o) => (
                  <tr key={o.sequence}>
                    <td>
                      {o.sequence} · {o.name}
                    </td>
                    <td>{o.work_center}</td>
                    <td className="text-end font-monospace">
                      {Number(o.planned_hours)}
                    </td>
                    <td className="text-end font-monospace">
                      {Number(o.actual_labour_hours)}
                    </td>
                    <td className="text-end font-monospace">
                      {Number(o.actual_machine_hours)}
                    </td>
                    <td className="text-end font-monospace">
                      {money(o.std_value)}
                    </td>
                    <td className="text-end font-monospace">
                      {money(o.absorbed_value)}
                    </td>
                    <td
                      className={`text-end font-monospace ${varianceTone(o.variance).className}`}
                    >
                      {money(o.variance)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </CardBody>
        </Card>
      )}
    </div>
  );
};

export default OrderCostPanel;
