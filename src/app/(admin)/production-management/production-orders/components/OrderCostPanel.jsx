'use client';

import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, Card, CardBody, Col, Row, Table } from 'react-bootstrap';
import {
  AccountingTraceCard,
  CrudDocumentLinesSection,
  KpiTile,
  formatAmount,
} from '@/core';
import { productionCostingApi } from '@/components/production/productionApi';
import { varianceTone } from '@/components/production/productionHelpers';

const qty = (v) => Number(v || 0).toFixed(3);

/** Standard vs actual for an order and the variance close will post (frozen once closed). */
const OrderCostPanel = ({ orderId, companyId = '', refreshKey = 0 }) => {
  const { data: res, isLoading, error } = useQuery({
    queryKey: ['prod-order-cost', orderId, refreshKey],
    enabled: Boolean(orderId),
    queryFn: () => productionCostingApi.cost(orderId),
  });

  const data = res?.data || null;

  const materialColumns = useMemo(
    () => [
      {
        key: 'item',
        label: 'Component',
        render: (v, c) => (
          <span>
            <span className="fw-medium text-body">{v}</span>{' '}
            <span className="text-muted fs-11">{c.item_sku}</span>
          </span>
        ),
      },
      {
        key: 'std_quantity',
        label: 'Standard Qty',
        align: 'end',
        render: (v, c) => (
          <span className="font-monospace">
            {qty(v)} {c.uom_symbol}
          </span>
        ),
      },
      {
        key: 'issued_quantity',
        label: 'Issued Qty',
        align: 'end',
        render: (v) => <span className="font-monospace">{qty(v)}</span>,
      },
      {
        key: 'std_unit_cost',
        label: 'Std Cost / unit',
        align: 'end',
        render: (v) => <span className="font-monospace">{formatAmount(v)}</span>,
      },
      {
        key: 'std_value',
        label: 'Standard',
        align: 'end',
        render: (v) => <span className="font-monospace">{formatAmount(v)}</span>,
      },
      {
        key: 'issued_value',
        label: 'Actual',
        align: 'end',
        render: (v) => <span className="font-monospace">{formatAmount(v)}</span>,
      },
      {
        key: 'usage_variance',
        label: 'Usage',
        align: 'end',
        render: (v) => (
          <span
            className={`font-monospace ${varianceTone(v).className}`}
          >
            {formatAmount(v)}
          </span>
        ),
      },
      {
        key: 'price_variance',
        label: 'Price',
        align: 'end',
        render: (v) => (
          <span
            className={`font-monospace ${varianceTone(v).className}`}
          >
            {formatAmount(v)}
          </span>
        ),
      },
    ],
    []
  );

  const conversionColumns = useMemo(
    () => [
      {
        key: 'name',
        label: 'Operation',
        render: (v, o) => `${o.sequence} · ${v}`,
      },
      { key: 'work_center', label: 'Work Center' },
      {
        key: 'planned_hours',
        label: 'Planned h',
        align: 'end',
        render: (v) => <span className="font-monospace">{Number(v)}</span>,
      },
      {
        key: 'actual_labour_hours',
        label: 'Labour h',
        align: 'end',
        render: (v) => <span className="font-monospace">{Number(v)}</span>,
      },
      {
        key: 'actual_machine_hours',
        label: 'Machine h',
        align: 'end',
        render: (v) => <span className="font-monospace">{Number(v)}</span>,
      },
      {
        key: 'std_value',
        label: 'Standard',
        align: 'end',
        render: (v) => <span className="font-monospace">{formatAmount(v)}</span>,
      },
      {
        key: 'absorbed_value',
        label: 'Absorbed',
        align: 'end',
        render: (v) => <span className="font-monospace">{formatAmount(v)}</span>,
      },
      {
        key: 'variance',
        label: 'Variance',
        align: 'end',
        render: (v) => (
          <span className={`font-monospace ${varianceTone(v).className}`}>
            {formatAmount(v)}
          </span>
        ),
      },
    ],
    []
  );

  if (error) {
    return (
      <Alert variant="danger" className="fs-13 mb-0">
        {error?.message || 'Failed to load the cost'}
      </Alert>
    );
  }
  if (isLoading || !data) {
    return <div className="text-muted p-3">Loading…</div>;
  }

  const v = data.variance;
  const tone = varianceTone(v.total);
  const fraction = Number(data.received_fraction);

  return (
    <div className="d-flex flex-column gap-3">
      <Row className="g-3">
        <Col sm={6} xl={3}>
          <KpiTile
            label="Actual Material"
            value={formatAmount(data.actual_material)}
            icon="solar:box-broken"
            variant="primary"
            sub={`Standard for output ${formatAmount(data.std_material_for_output)}`}
          />
        </Col>
        <Col sm={6} xl={3}>
          <KpiTile
            label="Absorbed Conversion"
            value={formatAmount(data.actual_conversion)}
            icon="solar:settings-minimalistic-broken"
            variant="info"
            sub={`Standard for output ${formatAmount(data.std_conversion_for_output)}`}
          />
        </Col>
        <Col sm={6} xl={3}>
          <KpiTile
            label="Received at Standard"
            value={formatAmount(data.received_value)}
            icon="solar:inbox-in-broken"
            variant="success"
            sub={`${(fraction * 100).toFixed(1)}% of planned output · ${formatAmount(data.standard.unit_cost)} / unit`}
          />
        </Col>
        <Col sm={6} xl={3}>
          <KpiTile
            label={data.closed ? 'Variance Posted' : 'Left in WIP'}
            value={formatAmount(v.total)}
            icon="solar:scale-broken"
            variant="warning"
            sub={<span className={tone.className}>{tone.label}</span>}
          />
        </Col>
      </Row>

      {data.closed?.voucher && (
        <AccountingTraceCard
          title="Variance Close Accounting Trace"
          vouchers={[
            {
              key: 'close-variance',
              label: 'Production Variance Voucher',
              voucher: data.closed.voucher,
            },
          ]}
          companyId={companyId}
          className="mb-0"
        />
      )}

      <Card className="border-0 shadow-sm mb-0">
        <CardBody className="p-3">
          <h6 className="fw-bold mb-2">Variance Breakdown</h6>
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
                    {formatAmount(value)}
                  </td>
                </tr>
              ))}
              <tr className="fw-bold">
                <td>Total</td>
                <td className={`text-end font-monospace ${tone.className}`}>
                  {formatAmount(v.total)}
                </td>
              </tr>
            </tbody>
          </Table>
        </CardBody>
      </Card>

      <CrudDocumentLinesSection
        mode="modal"
        title="Material"
        titleIcon="solar:box-broken"
        lines={(data.components || []).map((c, idx) => ({
          ...c,
          id: c.item_sku || idx,
        }))}
        columns={materialColumns}
        readOnly={true}
        showSerial={false}
        emptyText="No component costs recorded."
        className="mb-0"
      />

      {(data.operations || []).length > 0 && (
        <CrudDocumentLinesSection
          mode="modal"
          title="Conversion"
          titleIcon="solar:settings-minimalistic-broken"
          lines={(data.operations || []).map((o) => ({
            ...o,
            id: o.sequence,
          }))}
          columns={conversionColumns}
          readOnly={true}
          showSerial={false}
          emptyText="No conversion costs recorded."
          className="mb-0"
        />
      )}
    </div>
  );
};

export default OrderCostPanel;
