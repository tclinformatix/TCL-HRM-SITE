'use client';

import React, { useMemo } from 'react';
import { Badge, Card, CardBody, CardHeader, Col, Row, Table } from 'react-bootstrap';
import {
  AccountingTraceCard,
  CrudDocumentLinesSection,
  VoucherLink,
  formatAmount as fmt,
  guideAnchor,
  sumMoney,
} from '@/core';
import { useVendorAdjustmentLinesTableConfig } from '../hooks/useVendorAdjustmentTableConfig';

export function renderAdjustmentVoucher(adj) {
  if (!adj) return '—';
  if (adj.journal_entry) {
    return (
      <VoucherLink
        entryId={adj.journal_entry}
        docNo={adj.journal_entry_no}
        company={adj.company}
      />
    );
  }
  if (adj.journal_entry_no) {
    return <span className="font-monospace">{adj.journal_entry_no}</span>;
  }
  return adj.status === 'POSTED'
    ? 'No GL movement (AP credit on same cost center)'
    : '—';
}

export function VendorAdjustmentLinesAndHistory({ record }) {
  const lines = useMemo(
    () => (Array.isArray(record?.lines) ? record.lines : []),
    [record?.lines]
  );

  const totals = useMemo(() => {
    const usedTotal = sumMoney(lines, 2, (l) => l?.amount ?? 0);
    const aitReleased = sumMoney(lines, 2, (l) => l?.ait_released ?? 0);
    const apSettled = sumMoney(lines, 2, (l) => l?.ap_settled ?? 0);
    return { usedTotal, aitReleased, apSettled };
  }, [lines]);

  const { columns } = useVendorAdjustmentLinesTableConfig({ company: record?.company });

  if (!record) return null;
  const history = record.status_history || [];

  return (
    <Row className="g-3 mb-3">
      <Col xs={12}>
        <AccountingTraceCard
          companyId={record.company || ''}
          vouchers={
            record.journal_entry || record.journal_entry_no
              ? [
                  {
                    label: 'Vendor Adjustment Voucher',
                    entryId: record.journal_entry,
                    docNo: record.journal_entry_no,
                    status: record.status === 'POSTED' ? 'POSTED' : undefined,
                  },
                ]
              : []
          }
          hideWhenEmpty={true}
        />
      </Col>

      <Col xs={12}>
        <CrudDocumentLinesSection
          mode="modal"
          title="Lines"
          titleIcon="solar:scale-broken"
          lines={lines}
          columns={columns}
          readOnly={true}
          showSerial={false}
          emptyText="No adjustment lines."
          totals={
            lines.length > 0
              ? {
                  subtotal: totals.usedTotal,
                  aitTotal: totals.aitReleased,
                  grandTotal: totals.apSettled,
                }
              : null
          }
          totalsProps={{
            decimals: 2,
            subtotalLabel: 'Total Credit Used',
            aitLabel: 'Bill AIT Released',
            totalLabel: 'Total AP Settled',
          }}
          guideId="vendor-adjustment/detail.lines"
        />
      </Col>

      <Col xs={12}>
        <Card className="mb-0" {...guideAnchor('vendor-adjustment/detail.history')}>
          <CardHeader className="py-2 border-bottom">
            <span className="fw-medium">Status history</span>
          </CardHeader>
          <CardBody className="p-0">
            <Table size="sm" className="mb-0">
              <tbody>
                {history.map((h, i) => (
                  // eslint-disable-next-line react/no-array-index-key
                  <tr key={i}>
                    <td className="small text-muted" style={{ width: 200 }}>
                      {new Date(h.acted_at).toLocaleString()}
                    </td>
                    <td>
                      {h.from_status} → <strong>{h.to_status}</strong>
                    </td>
                    <td className="small">{h.action_note}</td>
                  </tr>
                ))}
                {history.length === 0 && (
                  <tr>
                    <td colSpan={3} className="text-center text-muted py-3">
                      No status transitions recorded.
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          </CardBody>
        </Card>
      </Col>
    </Row>
  );
}
