'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Card, CardBody, Col, Row } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { erpHttp, IconifyIcon } from '@/core';
import { formatNumber } from '@/utils/numberFormatter';
import StatTile from '../../../warehouse-management/components/dashboard/StatTile';
import StockStatusDonut from '../../../warehouse-management/components/dashboard/StockStatusDonut';
import {
  STATUS_META,
  balanceHref,
} from '../../../warehouse-management/components/dashboard/dashboardHelpers';

const fmt = (v) => formatNumber(v, { minimumFractionDigits: 0, maximumFractionDigits: 3 });
const fmtMoney = (v) => formatNumber(v, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

/**
 * ItemStockPanel — per-item stock position on the item detail page.
 */
const ItemStockPanel = ({ companyId, itemId }) => {
  const router = useRouter();

  const { data: rows = [], isLoading: loading } = useQuery({
    queryKey: ['item-stock-panel', companyId, itemId],
    queryFn: async () => {
      const res = await erpHttp.get('/api/inventory-management/stock/balance/fetch/', {
        params: { company_id: companyId, page_size: 200, page: 1, item: itemId },
      });
      return Array.isArray(res) ? res : res?.results || [];
    },
    enabled: Boolean(companyId && itemId),
    staleTime: 30 * 1000,
  });

  const agg = useMemo(() => {
    let onHand = 0;
    let atp = 0;
    let reserved = 0;
    let value = 0;
    const byStatusMap = {};

    rows.forEach((r) => {
      const q = Number(r.quantity || 0);
      onHand += q;
      atp += Number(r.available_to_promise || 0);
      reserved += Number(r.reserved_quantity || 0);
      value += Number(r.total_value || 0);
      const s = r.stock_status;
      byStatusMap[s] = byStatusMap[s] || { stock_status: s, value: 0, quantity: 0, lines: 0 };
      byStatusMap[s].value += Number(r.total_value || 0);
      byStatusMap[s].quantity += q;
      byStatusMap[s].lines += 1;
    });

    const byStatus = ['AVAILABLE', 'QUARANTINE', 'REJECTED'].map(
      (k) => byStatusMap[k] || { stock_status: k, value: 0, quantity: 0, lines: 0 }
    );
    const quarantine = byStatusMap.QUARANTINE?.quantity || 0;
    const rejected = byStatusMap.REJECTED?.quantity || 0;
    return { onHand, atp, reserved, value, byStatus, quarantine, rejected, locations: rows.length };
  }, [rows]);

  if (!companyId || !itemId) return null;

  return (
    <div className="mb-3 mt-3">
      <div className="d-flex align-items-center gap-2 mb-3">
        <div className="bg-soft-primary p-2 rounded-3 text-primary d-flex flex-shrink-0">
          <IconifyIcon icon="solar:box-bold" className="fs-20" />
        </div>
        <div className="min-w-0">
          <h5 className="mb-0 fw-bold text-dark text-truncate">
            Stock Position &amp; Availability
          </h5>
          <small className="text-muted d-none d-sm-block">
            Where this item is stocked, across warehouses and quality buckets
          </small>
        </div>
      </div>

      {loading && rows.length === 0 ? (
        <Card className="border shadow-none rounded-4">
          <CardBody className="text-center py-4 text-muted">
            <div className="spinner-border spinner-border-sm me-2" /> Loading stock position…
          </CardBody>
        </Card>
      ) : (
        <>
          <Row className="g-2 g-md-3 mb-3">
            <Col xs={6} xl={3}>
              <StatTile
                label="On Hand"
                value={fmt(agg.onHand)}
                icon="solar:box-broken"
                variant="primary"
                sub={`${agg.locations} location(s)`}
                href={balanceHref(companyId, { item: itemId, hasStock: true })}
                compact
              />
            </Col>
            <Col xs={6} xl={3}>
              <StatTile
                label="Available (ATP)"
                value={fmt(agg.atp)}
                icon="solar:check-circle-broken"
                variant="success"
                sub={`${fmt(agg.reserved)} reserved`}
                href={balanceHref(companyId, { item: itemId, status: 'AVAILABLE' })}
                compact
              />
            </Col>
            <Col xs={6} xl={3}>
              <StatTile
                label="Quarantine / Rejected"
                value={`${fmt(agg.quarantine)} / ${fmt(agg.rejected)}`}
                icon="solar:hourglass-broken"
                variant="warning"
                sub="held quantity"
                href={balanceHref(companyId, { item: itemId, status: 'QUARANTINE' })}
                compact
              />
            </Col>
            <Col xs={6} xl={3}>
              <StatTile
                label="Total Value"
                value={fmtMoney(agg.value)}
                icon="solar:wallet-money-broken"
                variant="info"
                sub="base currency"
                href={balanceHref(companyId, { item: itemId })}
                compact
              />
            </Col>
          </Row>

          <Row className="g-3">
            <Col lg={5}>
              <StockStatusDonut byStatus={agg.byStatus} title="Availability by Status" />
            </Col>
            <Col lg={7}>
              <Card className="border shadow-none rounded-4 h-100">
                <CardBody className="p-3 p-md-4 d-flex flex-column">
                  <div className="d-flex align-items-center gap-2 mb-3">
                    <IconifyIcon icon="solar:map-point-broken" className="text-primary fs-20" />
                    <h5 className="card-title fw-bold text-dark mb-0">Where It Is Stocked</h5>
                  </div>
                  {rows.length > 0 ? (
                    <div className="table-responsive flex-grow-1">
                      <table
                        className="table table-hover align-middle mb-0"
                        style={{ fontSize: '0.82rem' }}
                      >
                        <thead>
                          <tr className="text-muted text-uppercase" style={{ fontSize: '0.68rem' }}>
                            <th className="border-0">Warehouse / Bin</th>
                            <th className="border-0 text-center">Status</th>
                            <th className="border-0 text-end">On Hand</th>
                            <th className="border-0 text-end">Value</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((r) => (
                            <tr
                              key={r.id}
                              style={{ cursor: 'pointer' }}
                              title="Open in stock balance"
                              onClick={() =>
                                router.push(
                                  balanceHref(companyId, {
                                    warehouse: r.warehouse,
                                    item: itemId,
                                    status: r.stock_status,
                                  })
                                )
                              }
                            >
                              <td>
                                <div className="fw-semibold text-dark">{r.warehouse_name}</div>
                                <div className="text-muted font-monospace fs-12">
                                  {r.warehouse_code}
                                  {r.bin_code ? ` · Bin ${r.bin_code}` : ''}
                                  {r.batch_number ? ` · Batch ${r.batch_number}` : ''}
                                </div>
                              </td>
                              <td className="text-center">
                                <Badge
                                  bg={`${STATUS_META[r.stock_status]?.variant || 'secondary'}-subtle`}
                                  className={`text-${STATUS_META[r.stock_status]?.variant || 'secondary'}-emphasis`}
                                >
                                  {STATUS_META[r.stock_status]?.label || r.stock_status}
                                </Badge>
                              </td>
                              <td className="text-end font-monospace">{fmt(r.quantity)}</td>
                              <td className="text-end font-monospace fw-semibold text-dark">
                                {fmtMoney(r.total_value)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="text-center text-muted small flex-grow-1 d-flex align-items-center justify-content-center py-4">
                      This item is not currently stocked in any warehouse.
                    </div>
                  )}
                </CardBody>
              </Card>
            </Col>
          </Row>
        </>
      )}
    </div>
  );
};

export default ItemStockPanel;
