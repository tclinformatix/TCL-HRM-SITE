'use client';

import React from 'react';
import Link from 'next/link';
import { Badge, Card, CardBody, CardHeader, Col, Row, Table } from 'react-bootstrap';
import { guideAnchor } from '@/core';
import VoucherLink from '@/components/ui/VoucherLink';
import { formatAmount as fmt } from '@/utils/numberFormatter';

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
  if (!record) return null;
  const lines = record.lines || [];
  const history = record.status_history || [];

  return (
    <Row className="g-3 mb-3">
      <Col xs={12}>
        <Card className="mb-0" {...guideAnchor('vendor-adjustment/detail.lines')}>
          <CardHeader className="py-2 border-bottom">
            <span className="fw-medium">Lines</span>
          </CardHeader>
          <CardBody className="p-0">
            <Table className="align-middle mb-0">
              <thead className="bg-light-subtle small">
                <tr>
                  <th>#</th>
                  <th>Advance / credit</th>
                  <th>Bill</th>
                  <th className="text-end">Used</th>
                  <th className="text-end">AIT released</th>
                  <th className="text-end">AP settled</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((l) => (
                  <tr key={l.id}>
                    <td className="text-muted small">{l.sequence}</td>
                    <td>
                      <div className="fw-semibold">{l.advance_no}</div>
                      <Badge bg="light" text="dark">
                        {l.advance_kind === 'AP_CREDIT'
                          ? 'AP credit'
                          : 'Advance'}
                      </Badge>
                    </td>
                    <td>
                      <div className="fw-semibold">
                        {l.vendor_bill ? (
                          <Link
                            href={`/procurement-management/vendor-bill/${l.vendor_bill}${
                              record.company ? `?company_id=${record.company}` : ''
                            }`}
                            className="text-primary text-decoration-none font-monospace"
                          >
                            {l.bill_no}
                          </Link>
                        ) : (
                          l.bill_no
                        )}
                      </div>
                      <div className="small text-muted">
                        Inv {l.supplier_invoice_no}
                        {l.po_no ? ` · PO ${l.po_no}` : ''}
                      </div>
                    </td>
                    <td className="text-end">{fmt(l.amount)}</td>
                    <td className="text-end">{fmt(l.ait_released)}</td>
                    <td className="text-end fw-semibold">{fmt(l.ap_settled)}</td>
                  </tr>
                ))}
                {lines.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center text-muted py-3">
                      No adjustment lines.
                    </td>
                  </tr>
                )}
              </tbody>
            </Table>
          </CardBody>
        </Card>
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
