'use client';

import { useMemo } from 'react';
import { Col, Form, Row, Table } from 'react-bootstrap';
import {
  SmartTableSection,
  UniversalSearchableDropdown,
  showToast,
} from '@/core';
import UniversalDatePicker from '@/components/form/UniversalDatePicker';
import { revenueO2cApi } from '@/app/(admin)/sales-management/_shared/salesO2cApi';
import { useErpTableQuery } from '@/app/(admin)/sales-management/_shared/useErpTableQuery';
import { LEDGER_GROUPS, labelOf, money } from '@/components/sales/salesHelpers';

const readVal = (e) => {
  const raw = e && typeof e === 'object' && 'target' in e ? e.target?.value : e;
  return raw == null ? '' : String(raw);
};

/**
 * Every line on a revenue account in the window, whatever raised it (invoices, notes, deferred
 * releases, accruals, construction IPCs, manual journals), grouped as chosen.
 */
const LedgerTab = ({ company, filters, sources, onFilters }) => {
  const {
    date_from: dateFrom,
    date_to: dateTo,
    group_by: groupBy,
    source,
    include_unposted: unposted,
  } = filters;

  const list = useErpTableQuery('revenue-ledger', revenueO2cApi.getLedger, {
    params: {
      company,
      date_from: dateFrom,
      date_to: dateTo,
      group_by: groupBy,
      source,
      include_unposted: unposted ? '1' : '',
    },
    enabled: Boolean(company),
    onError: (err) =>
      showToast(err.message || 'Failed to load the revenue ledger', 'danger'),
  });
  const summary = list.raw?.summary || [];

  const columns = useMemo(
    () => [
      { key: 'date', label: 'Date', width: 105 },
      {
        key: 'voucher_no',
        label: 'Voucher',
        width: 150,
        render: (v, r) => (
          <>
            <span className="font-monospace">{v || '—'}</span>
            {r.status !== 'POSTED' && (
              <div className="text-muted fs-11">
                {String(r.status || '').toLowerCase()}
              </div>
            )}
          </>
        ),
      },
      { key: 'source_display', label: 'Source', width: 140 },
      {
        key: 'customer_name',
        label: 'Customer',
        width: 180,
        render: (v) => v || '—',
      },
      { key: 'account', label: 'Account', width: 200 },
      {
        key: 'cost_center',
        label: 'Cost Center',
        width: 160,
        render: (v, r) => (
          <>
            {v}
            {r.project && <div className="text-muted fs-11">{r.project}</div>}
          </>
        ),
      },
      { key: 'description', label: 'Description', width: 260 },
      {
        key: 'amount',
        label: 'Revenue',
        width: 130,
        align: 'end',
        render: (v) => (
          <span
            className={`font-monospace ${Number(v) < 0 ? 'text-danger' : ''}`}
          >
            {money(v)}
          </span>
        ),
      },
    ],
    []
  );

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
        <Col xs={6} md={2}>
          <UniversalSearchableDropdown
            className="w-100"
            label="Group By"
            showIcon={false}
            value={groupBy}
            options={LEDGER_GROUPS}
            onChange={(e) => onFilters({ group_by: readVal(e) || 'source' })}
          />
        </Col>
        <Col xs={6} md={3}>
          <UniversalSearchableDropdown
            className="w-100"
            label="Source"
            showIcon={false}
            value={source}
            options={sources}
            placeholder="All Sources"
            onChange={(e) => onFilters({ source: readVal(e) })}
          />
        </Col>
        <Col xs={12} md={3}>
          <Form.Check
            type="switch"
            id="ledger-unposted"
            className="fs-13"
            label="Include vouchers awaiting Finance"
            checked={Boolean(unposted)}
            onChange={(e) =>
              onFilters({ include_unposted: e.target.checked ? '1' : '' })
            }
          />
        </Col>
      </Row>
      <Table bordered size="sm" className="fs-13 mb-3">
        <thead className="table-light">
          <tr>
            <th>{labelOf(LEDGER_GROUPS, groupBy)}</th>
            <th className="text-end">Lines</th>
            <th className="text-end">Revenue</th>
          </tr>
        </thead>
        <tbody>
          {summary.length === 0 ? (
            <tr>
              <td colSpan={3} className="text-muted">
                No revenue in this window.
              </td>
            </tr>
          ) : (
            summary.map((g) => (
              <tr key={g.key || 'none'}>
                <td>{g.label}</td>
                <td className="text-end">{g.lines}</td>
                <td className="text-end font-monospace">{money(g.amount)}</td>
              </tr>
            ))
          )}
        </tbody>
        <tfoot className="table-light fw-semibold">
          <tr>
            <td>Total</td>
            <td className="text-end">{list.pagination.totalRecords}</td>
            <td className="text-end font-monospace">
              {money(list.raw?.total)}
            </td>
          </tr>
        </tfoot>
      </Table>
      <SmartTableSection
        title="Revenue Lines"
        titleIcon="solar:chart-2-broken"
        data={list.rows}
        columns={columns}
        company={company}
        pagination={list.pagination}
        {...list.tableProps}
        searchPlaceholder="Search voucher, reference or description…"
        emptyText="No Revenue Lines."
        selectCompanyText="Select A Company To Load Records."
      />
    </>
  );
};

export default LedgerTab;
