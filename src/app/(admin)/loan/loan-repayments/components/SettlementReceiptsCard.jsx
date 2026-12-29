'use client';

import React from 'react';
import { Card, CardBody, CardHeader, CardTitle, Table } from 'react-bootstrap';
import { AppButton, StatusBadge, VoucherLink, formatCurrency, formatDateText, guideAnchor } from '@/core';
import { amountOf } from '../utils/settlementFormat';

const howItArrived = (receipt) =>
  [
    receipt.payment_method_label,
    receipt.cheque_number && `cheque ${receipt.cheque_number}`,
    receipt.reference_no,
  ]
    .filter(Boolean)
    .join(' · ');

/** The payments received on a settlement, newest facts included: what was voided and why. */
export default function SettlementReceiptsCard({ record, own = false, canVoid = false, onVoid, guideId }) {
  const receipts = record?.receipts || [];
  const hasInterest = receipts.some((receipt) => amountOf(receipt.interest_amount) > 0);
  const showVoid = !own && canVoid && receipts.some((receipt) => receipt.can_void);

  return (
    <Card className="border shadow-none mb-0 h-100" {...guideAnchor(guideId)}>
      <CardHeader className="py-2">
        <CardTitle as="h5" className="fs-15 mb-0">
          Payments Received
        </CardTitle>
      </CardHeader>
      <CardBody className="p-0">
        {receipts.length === 0 ? (
          <div className="p-3 text-muted fs-13">
            No payment has been received yet. The loan balance has not changed.
          </div>
        ) : (
          <div className="table-responsive">
            <Table hover className="mb-0 align-middle fs-13">
              <thead className="table-light">
                <tr>
                  <th>Date</th>
                  <th className="text-end">Amount</th>
                  {hasInterest && <th className="text-end">Principal</th>}
                  {hasInterest && <th className="text-end">Interest</th>}
                  <th>How It Arrived</th>
                  <th>Status</th>
                  {!own && <th>Voucher</th>}
                  {showVoid && <th aria-label="Actions" />}
                </tr>
              </thead>
              <tbody>
                {receipts.map((receipt) => {
                  const voided = receipt.status === 'VOIDED';
                  const struck = voided ? 'text-decoration-line-through text-muted' : '';
                  return (
                    <tr key={receipt.id}>
                      <td className="text-nowrap">{formatDateText(receipt.receipt_date)}</td>
                      <td className={`text-end font-monospace fw-semibold ${struck}`.trim()}>
                        {formatCurrency(receipt.amount)}
                      </td>
                      {hasInterest && (
                        <td className={`text-end font-monospace ${struck}`.trim()}>
                          {formatCurrency(receipt.principal_amount)}
                        </td>
                      )}
                      {hasInterest && (
                        <td className={`text-end font-monospace ${struck}`.trim()}>
                          {formatCurrency(receipt.interest_amount)}
                        </td>
                      )}
                      <td>
                        {howItArrived(receipt) || '—'}
                        {receipt.remarks && (
                          <small className="d-block text-muted">{receipt.remarks}</small>
                        )}
                      </td>
                      <td>
                        <StatusBadge
                          value={receipt.status}
                          status_display={receipt.status_label}
                          variant={voided ? 'danger' : 'success'}
                        />
                        {voided && receipt.void_reason && (
                          <small className="d-block text-muted mt-1">{receipt.void_reason}</small>
                        )}
                      </td>
                      {!own && (
                        <td>
                          <VoucherLink voucher={receipt.voucher} companyId={record.company_id} />
                        </td>
                      )}
                      {showVoid && (
                        <td className="text-end">
                          {receipt.can_void && (
                            <AppButton
                              variant="outline-danger"
                              size="sm"
                              icon="solar:undo-left-round-broken"
                              onClick={() => onVoid(receipt)}
                            >
                              Void
                            </AppButton>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
        )}
      </CardBody>
    </Card>
  );
}
