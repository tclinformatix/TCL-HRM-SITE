'use client';

import { useEffect, useMemo, useState } from 'react';
import { Alert, Col, Form, Row, Table } from 'react-bootstrap';
import {
  AppModal,
  SmartTableSection,
  StatusBadge,
  showToast,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { revenueO2cApi } from '@/app/(admin)/sales-management/_shared/salesO2cApi';
import { useErpTableQuery } from '@/app/(admin)/sales-management/_shared/useErpTableQuery';
import {
  SCHEDULE_STATUSES,
  labelOf,
  money,
  sumOf,
} from '@/components/sales/salesHelpers';

const useLoad = (fetcher, deps, enabled = true) => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    setLoading(true);
    fetcher()
      .then((r) => {
        if (!cancelled) setData(r?.data || null);
      })
      .catch((err) => {
        if (!cancelled) {
          setData(null);
          showToast(err.message || 'Failed to load', 'danger');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, deps); // eslint-disable-line react-hooks/exhaustive-deps

  return [data, loading];
};

/** Invoice lines billed for a service period, and how much of each has been released to revenue. */
export const SchedulesTab = ({ company }) => {
  const [open, setOpen] = useState(null);
  const list = useErpTableQuery(
    'revenue-schedules',
    revenueO2cApi.getSchedules,
    {
      params: { company },
      enabled: Boolean(company),
      onError: (err) =>
        showToast(err.message || 'Failed to load schedules', 'danger'),
    }
  );

  const columns = useMemo(
    () => [
      {
        key: 'invoice_no',
        label: 'Invoice',
        width: 160,
        render: (v) => <span className="font-monospace">{v}</span>,
      },
      { key: 'customer_name', label: 'Customer', width: 200 },
      { key: 'item_name', label: 'Item', width: 180 },
      {
        key: 'service_start',
        label: 'Service Period',
        width: 200,
        render: (v, r) => `${v} – ${r.service_end}`,
      },
      {
        key: 'total_amount',
        label: 'Deferred',
        width: 120,
        align: 'end',
        render: (v) => <span className="font-monospace">{money(v)}</span>,
      },
      {
        key: 'released_amount',
        label: 'Released',
        width: 120,
        align: 'end',
        render: (v) => <span className="font-monospace">{money(v)}</span>,
      },
      {
        key: 'remaining_amount',
        label: 'Remaining',
        width: 120,
        align: 'end',
        render: (v) => (
          <span className="font-monospace fw-semibold">{money(v)}</span>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        width: 120,
        align: 'center',
        render: (v) => (
          <StatusBadge
            value={v}
            status_display={labelOf(SCHEDULE_STATUSES, v)}
          />
        ),
      },
    ],
    []
  );

  return (
    <>
      <SmartTableSection
        title="Deferred Revenue Schedules"
        titleIcon="solar:calendar-broken"
        data={list.rows}
        columns={columns}
        company={company}
        actions={[
          {
            key: 'view',
            label: 'Months',
            visible: () => true,
            onClick: (row) => setOpen(row),
          },
        ]}
        pagination={list.pagination}
        {...list.tableProps}
        searchPlaceholder="Search invoice…"
        emptyText="No Deferred Revenue. Set a service period on an invoice line before approving it."
        selectCompanyText="Select A Company To Load Records."
      />
      <AppModal
        show={Boolean(open)}
        onHide={() => setOpen(null)}
        title={`${open?.invoice_no || ''} — ${open?.item_name || ''}`}
        size="lg"
        showSubmit={false}
        cancelLabel="Close"
      >
        {open && (
          <Table bordered size="sm" className="fs-13 mb-0">
            <thead className="table-light">
              <tr>
                <th>#</th>
                <th>Month</th>
                <th className="text-end">Amount</th>
                <th>Released By</th>
              </tr>
            </thead>
            <tbody>
              {open.lines.map((l) => (
                <tr key={l.line_no}>
                  <td>{l.line_no}</td>
                  <td>
                    {l.period_start} – {l.period_end}
                  </td>
                  <td className="text-end font-monospace">{money(l.amount)}</td>
                  <td className="font-monospace">{l.run_no || '—'}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </AppModal>
    </>
  );
};

/** Goods delivered by a date and not billed by then, at the order's net price. */
export const DeliveredNotInvoicedTab = ({ company, asOf, onAsOf }) => {
  const [data, loading] = useLoad(
    () =>
      revenueO2cApi.getDeliveredNotInvoiced({
        company,
        as_of: asOf || undefined,
      }),
    [company, asOf],
    Boolean(company)
  );
  return (
    <>
      <Row className="g-2 mb-3">
        <Col xs={6} md={3}>
          <Form.Label className="fs-12 mb-1">As of</Form.Label>
          <UniversalDatePicker
            size="sm"
            value={asOf}
            onChange={(e) => onAsOf(e.target.value)}
          />
        </Col>
      </Row>
      {loading && !data && (
        <LoadingComponent
          subName="Revenue"
          title="Delivered, not invoiced"
          message="Loading..."
        />
      )}
      {data &&
        (data.rows.length === 0 ? (
          <Alert variant="success" className="fs-13 mb-0">
            Everything delivered has been invoiced.
          </Alert>
        ) : (
          <Table bordered size="sm" className="fs-13 align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Order</th>
                <th>Customer</th>
                <th>Item</th>
                <th className="text-end">Delivered</th>
                <th className="text-end">Returned</th>
                <th className="text-end">Invoiced</th>
                <th className="text-end">Not Invoiced</th>
                <th className="text-end">Net Price</th>
                <th className="text-end">Value</th>
                <th>Revenue Account</th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.sales_order_line_id}>
                  <td className="font-monospace">{r.order_no}</td>
                  <td>{r.customer_name}</td>
                  <td>{r.item_name}</td>
                  <td className="text-end font-monospace">
                    {Number(r.delivered)}
                  </td>
                  <td className="text-end font-monospace">
                    {Number(r.returned) || '—'}
                  </td>
                  <td className="text-end font-monospace">
                    {Number(r.invoiced)}
                  </td>
                  <td className="text-end font-monospace fw-semibold">
                    {Number(r.quantity)} {r.uom_symbol}
                  </td>
                  <td className="text-end font-monospace">
                    {money(r.unit_price)}
                  </td>
                  <td className="text-end font-monospace fw-semibold">
                    {money(r.amount)}
                  </td>
                  <td className="fs-12">{r.revenue_account}</td>
                </tr>
              ))}
            </tbody>
            <tfoot className="table-light fw-semibold">
              <tr>
                <td colSpan={8}>Total</td>
                <td className="text-end font-monospace">
                  {money(data.total)}
                </td>
                <td />
              </tr>
            </tfoot>
          </Table>
        ))}
    </>
  );
};

/**
 * Notional P&L per cost center: ledger revenue and expense, plus memo internal transfers.
 */
export const ProfitCentersTab = ({
  company,
  dateFrom,
  dateTo,
  unposted,
  onFilters,
}) => {
  const [data, loading] = useLoad(
    () =>
      revenueO2cApi.getProfitCenters({
        company,
        date_from: dateFrom,
        date_to: dateTo,
        include_unposted: unposted ? '1' : '',
      }),
    [company, dateFrom, dateTo, unposted],
    Boolean(company)
  );
  const rows = data?.rows || [];
  return (
    <>
      <Row className="g-2 align-items-end mb-3">
        <Col xs={6} md={2}>
          <Form.Label className="fs-12 mb-1">From</Form.Label>
          <UniversalDatePicker
            size="sm"
            value={dateFrom}
            onChange={(e) => onFilters({ date_from: e.target.value })}
          />
        </Col>
        <Col xs={6} md={2}>
          <Form.Label className="fs-12 mb-1">To</Form.Label>
          <UniversalDatePicker
            size="sm"
            value={dateTo}
            onChange={(e) => onFilters({ date_to: e.target.value })}
          />
        </Col>
        <Col xs={12} md={4}>
          <Form.Check
            type="switch"
            id="pc-unposted"
            className="fs-13"
            label="Include vouchers awaiting Finance"
            checked={Boolean(unposted)}
            onChange={(e) =>
              onFilters({ include_unposted: e.target.checked ? '1' : '' })
            }
          />
        </Col>
      </Row>
      {loading && !data && (
        <LoadingComponent
          subName="Revenue"
          title="Profit Centers"
          message="Loading..."
        />
      )}
      {data &&
        (rows.length === 0 ? (
          <div className="text-muted fs-13">
            No revenue or expense in this window.
          </div>
        ) : (
          <Table bordered size="sm" className="fs-13 align-middle mb-0">
            <thead className="table-light">
              <tr>
                <th>Cost Center</th>
                <th className="text-end">Revenue</th>
                <th className="text-end">Internal Transfers (memo)</th>
                <th className="text-end">Expense</th>
                <th className="text-end">Notional Profit</th>
                <th className="text-end">Margin</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.cost_center_id || 'none'}>
                  <td>
                    {r.cost_center}
                    {r.center_kind === 'profit' && (
                      <span className="badge bg-success-subtle text-success ms-2">
                        profit center
                      </span>
                    )}
                    {r.project && (
                      <div className="text-muted fs-11">{r.project}</div>
                    )}
                  </td>
                  <td className="text-end font-monospace">{money(r.revenue)}</td>
                  <td className="text-end font-monospace">
                    {Number(r.internal_transfers)
                      ? money(r.internal_transfers)
                      : '—'}
                  </td>
                  <td className="text-end font-monospace">{money(r.expense)}</td>
                  <td
                    className={`text-end font-monospace fw-semibold ${Number(r.notional_profit) < 0 ? 'text-danger' : ''}`}
                  >
                    {money(r.notional_profit)}
                  </td>
                  <td className="text-end">
                    {r.margin_percent === null ? '—' : `${r.margin_percent}%`}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="table-light fw-semibold">
              <tr>
                <td>Total</td>
                <td className="text-end font-monospace">
                  {money(data.totals.revenue)}
                </td>
                <td className="text-end font-monospace">
                  {money(data.totals.internal_transfers)}
                </td>
                <td className="text-end font-monospace">
                  {money(data.totals.expense)}
                </td>
                <td className="text-end font-monospace">
                  {money(sumOf(rows, 'notional_profit'))}
                </td>
                <td />
              </tr>
            </tfoot>
          </Table>
        ))}
    </>
  );
};
