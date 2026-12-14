'use client';

import { useMemo } from 'react';
import { Row, Col, Card, CardBody, CardHeader, Badge } from 'react-bootstrap';
import {
  AccountingTraceCard,
  CrudDocumentLinesSection,
  sumMoney,
} from '@/core';
import SignatoryCard, { hasSignatoryData } from '@/components/signatory/SignatoryCard';
import PaymentTrace from './PaymentTrace';
import { fmt } from '../utils/helper';

/**
 * Payment detail domain body rendered inside `CrudDetailsPage.afterSections`:
 * - Advance-to-supplier details (when applicable)
 * - In-place signatory approval chain (`SignatoryCard`)
 * - Accounting Voucher trace (`AccountingTraceCard`)
 * - Read-only Allocations & Procure-to-Pay trace (`CrudDocumentLinesSection` + `DocumentTotalsCard`)
 * - Bank / Cheque cash leg card
 */
const PaymentDetail = ({ payment, can = {}, onReload }) => {
  const allocations = useMemo(
    () => (Array.isArray(payment?.allocations) ? payment.allocations : []),
    [payment?.allocations]
  );

  const allocatedSum = useMemo(
    () => sumMoney(allocations, 2, (a) => a?.allocated_amount ?? 0),
    [allocations]
  );

  const allocationColumns = useMemo(
    () => [
      {
        key: 'sequence',
        label: '#',
        width: 50,
        render: (val) => <span className="text-muted small font-monospace">{val || '—'}</span>,
      },
      {
        key: 'allocated_amount',
        label: 'Allocated',
        align: 'end',
        width: 140,
        render: (val) => <span className="fw-semibold font-monospace">{fmt(val)}</span>,
      },
      {
        key: 'trace',
        label: 'Procure-to-Pay Trace',
        render: (_, a) => <PaymentTrace trace={a.bill_trace || a.payable_trace} />,
      },
    ],
    []
  );

  if (!payment) return null;

  const bank = payment.bank_transaction_info;
  const cheque = payment.cheque_info;
  const companyId = payment.company_id || payment.company || '';

  return (
    <Row className="g-3 mb-3">
      {parseFloat(payment.advance_amount) > 0 && (
        <Col xs={12}>
          <Card className="border mb-0">
            <CardHeader className="py-2 bg-light border-bottom">
              <span className="fw-semibold fs-13 text-dark">Advance to Supplier</span>
            </CardHeader>
            <CardBody className="small">
              <div>
                Usable on:{' '}
                {payment.advance_purchase_order_no
                  ? `PO ${payment.advance_purchase_order_no}`
                  : 'any bill'}
                {payment.advance_project_name ? ` · project ${payment.advance_project_name}` : ''}
              </div>
              {payment.advance_po_headroom != null && (
                <div>
                  PO value not yet billed or advanced (excluding this payment):{' '}
                  <strong className="font-monospace">{fmt(payment.advance_po_headroom)}</strong>
                </div>
              )}
              {payment.advance_over_cap_reason && (
                <div className="text-warning-emphasis">
                  Over the PO headroom because: {payment.advance_over_cap_reason}
                </div>
              )}
              {(payment.vendor_advances || []).map((a) => (
                <div key={a.id} className="mt-1">
                  Credit <strong className="font-monospace">{a.advance_no}</strong> —{' '}
                  {fmt(a.amount)}, adjusted {fmt(a.adjusted_amount)}, refunded{' '}
                  {fmt(a.refunded_amount)}, balance{' '}
                  <strong className="font-monospace">{fmt(a.balance)}</strong>{' '}
                  <Badge bg="secondary">{a.status}</Badge>
                </div>
              ))}
            </CardBody>
          </Card>
        </Col>
      )}

      {hasSignatoryData(payment.signatory_details) && (
        <Col xs={12}>
          <Card className="border mb-0">
            <CardHeader className="py-2 bg-light border-bottom">
              <span className="fw-semibold fs-13 text-dark">Approval Chain</span>
            </CardHeader>
            <CardBody>
              <SignatoryCard
                signatory_details={payment.signatory_details ?? {}}
                signatory_history={payment.signatory_history ?? {}}
                objectId={payment.id}
                modelName="payment"
                status={payment.status}
                uiPermissions={{
                  canSubmit: can.submit,
                  canResubmit: can.submit,
                  canAuditView: can.auditView,
                }}
                onActionSuccess={onReload}
              />
            </CardBody>
          </Card>
        </Col>
      )}

      <Col xs={12}>
        <AccountingTraceCard
          companyId={companyId}
          vouchers={
            payment.journal_entry || payment.journal_doc_no
              ? [
                  {
                    label: 'Payment Voucher',
                    entryId: payment.journal_entry,
                    docNo: payment.journal_doc_no,
                    status: payment.journal_entry_status,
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
          title="Allocations & Source Trace"
          titleIcon="solar:bill-list-broken"
          lines={allocations}
          columns={allocationColumns}
          readOnly={true}
          showSerial={false}
          emptyText="No allocations."
          totals={
            allocations.length > 0
              ? { subtotal: allocatedSum, grandTotal: allocatedSum }
              : null
          }
          totalsProps={{
            decimals: 2,
            subtotalLabel: 'Allocated Subtotal',
            totalLabel: 'Total Allocated',
          }}
          guideId="payment-management/detail.allocations"
        />
      </Col>

      <Col xs={12}>
        <Card className="border mb-0">
          <CardHeader className="py-2 bg-light border-bottom">
            <span className="fw-semibold fs-13 text-dark">Bank Cash Leg</span>
          </CardHeader>
          <CardBody>
            {bank ? (
              <div className="d-flex align-items-center gap-3 flex-wrap">
                <span>
                  <span className="text-muted">Txn:</span>{' '}
                  <strong className="font-monospace">{bank.txn_no}</strong>
                </span>
                <Badge bg="info">{bank.txn_type}</Badge>
                <Badge bg={bank.status === 'POSTED' ? 'success' : 'secondary'}>
                  {bank.status}
                </Badge>
                <span>
                  <span className="text-muted">Amount:</span>{' '}
                  <span className="font-monospace fw-semibold">{fmt(bank.amount)}</span>
                </span>
              </div>
            ) : cheque ? (
              <div className="d-flex align-items-center gap-3 flex-wrap">
                <span>
                  <span className="text-muted">Cheque:</span>{' '}
                  <strong className="font-monospace">{cheque.cheque_number}</strong>
                </span>
                <Badge bg="secondary">{cheque.status}</Badge>
                <span>
                  <span className="text-muted">Amount:</span>{' '}
                  <span className="font-monospace fw-semibold">{fmt(cheque.amount)}</span>
                </span>
                <span className="text-muted small">Bank moves when the cheque clears.</span>
              </div>
            ) : (
              <span className="text-muted">
                No bank transaction yet — the cash leg posts when the payment is posted.
              </span>
            )}
          </CardBody>
        </Card>
      </Col>
    </Row>
  );
};

export default PaymentDetail;
