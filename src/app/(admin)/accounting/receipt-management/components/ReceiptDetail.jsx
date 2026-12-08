'use client';

import { useMemo } from 'react';
import { Row, Col, Card, CardBody, CardHeader, Table, Badge } from 'react-bootstrap';
import {
  AccountingTraceCard,
  AppModal,
  CrudDocumentLinesSection,
  IconifyIcon,
  StatusBadge,
  sumMoney,
} from '@/core';
import { fmt } from '../utils/helper';

/**
 * Status History modal for a receipt's transition log.
 */
export const ReceiptStatusHistoryModal = ({ show, onHide, receipt }) => {
  const history = Array.isArray(receipt?.status_history) ? receipt.status_history : [];

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={`Status History — ${receipt?.receipt_no || ''}`}
      size="lg"
      showSubmit={false}
      cancelLabel="Close"
    >
      {history.length === 0 ? (
        <div className="text-center py-4 text-muted">
          <IconifyIcon
            icon="solar:history-broken"
            className="fs-32 mb-2 d-block mx-auto text-muted"
          />
          No status history recorded yet.
        </div>
      ) : (
        <Table className="align-middle mb-0" hover responsive size="sm">
          <thead className="bg-light-subtle">
            <tr>
              <th style={{ width: 140 }}>Status</th>
              <th>Action / Note</th>
              <th className="text-end" style={{ width: 220 }}>
                Date &amp; Time
              </th>
            </tr>
          </thead>
          <tbody>
            {history.map((h, i) => (
              <tr key={h.id || i}>
                <td className="py-2">
                  <StatusBadge
                    value={h.to_status}
                    status_display={h.to_status_display}
                  />
                </td>
                <td className="py-2">
                  {h.action_note ? (
                    <span className="text-dark fs-13">{h.action_note}</span>
                  ) : (
                    <span className="text-muted">—</span>
                  )}
                  {h.acted_by && (
                    <div className="text-muted fs-11 mt-0.5">By: {h.acted_by}</div>
                  )}
                </td>
                <td className="text-end small text-muted py-2 font-monospace">
                  {h.acted_at}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
    </AppModal>
  );
};

/**
 * Receipt detail domain body rendered inside `CrudDetailsPage.afterSections`:
 * - Accounting Voucher trace (`AccountingTraceCard`)
 * - Read-only AR Allocations (`CrudDocumentLinesSection` + `DocumentTotalsCard` via `sumMoney`)
 * - Bank / Incoming Cheque cash leg card
 */
const ReceiptDetail = ({ receipt }) => {
  const allocations = useMemo(
    () => (Array.isArray(receipt?.allocations) ? receipt.allocations : []),
    [receipt?.allocations]
  );

  const allocatedSum = useMemo(
    () => sumMoney(allocations, 2, (a) => a?.allocated_amount ?? 0),
    [allocations]
  );

  const allocationColumns = useMemo(
    () => [
      {
        key: 'reference',
        label: 'Reference (Invoice / IPC No.)',
        render: (_, a) => (
          <span className="fw-medium">{a.reference || a.target_object_id || '—'}</span>
        ),
      },
      {
        key: 'allocated_amount',
        label: 'Allocated Amount',
        align: 'end',
        width: 180,
        render: (val) => <span className="font-monospace fw-semibold">{fmt(val)}</span>,
      },
    ],
    []
  );

  if (!receipt) return null;

  const bank = receipt.bank_transaction_info;
  const cheque = receipt.cheque_info || receipt.incoming_cheque_info;
  const companyId = receipt.company_id || receipt.company || '';

  return (
    <Row className="g-3 mb-3">
      <Col xs={12}>
        <AccountingTraceCard
          companyId={companyId}
          vouchers={
            receipt.journal_entry || receipt.journal_doc_no
              ? [
                  {
                    label: 'Receipt Voucher',
                    entryId: receipt.journal_entry,
                    docNo: receipt.journal_doc_no,
                    status: receipt.journal_entry_status,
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
          title="AR Allocations"
          titleIcon="solar:bill-list-broken"
          lines={allocations}
          columns={allocationColumns}
          readOnly={true}
          showSerial={false}
          emptyText="No allocations — the full amount credits the AR control / advance account."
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
          guideId="receipt-management/detail.allocations"
        />
      </Col>

      <Col xs={12}>
        <Card className="border mb-0">
          <CardHeader className="py-2 bg-light border-bottom">
            <span className="fw-semibold fs-13 text-dark">Bank Cash Leg</span>
          </CardHeader>
          <CardBody>
            {bank ? (
              <div className="d-flex align-items-center gap-3 flex-wrap p-2 border rounded bg-light-subtle">
                <span>
                  <span className="text-muted small">Txn:</span>{' '}
                  <strong className="font-monospace">{bank.txn_no}</strong>
                </span>
                <Badge bg="info">{bank.txn_type}</Badge>
                <StatusBadge value={bank.status} />
                <span>
                  <span className="text-muted small">Amount:</span>{' '}
                  <strong className="font-monospace">{fmt(bank.amount)}</strong>
                </span>
              </div>
            ) : cheque ? (
              <div className="d-flex align-items-center gap-3 flex-wrap p-2 border rounded bg-light-subtle">
                <span>
                  <span className="text-muted small">Cheque:</span>{' '}
                  <strong className="font-monospace">{cheque.cheque_number}</strong>
                </span>
                <StatusBadge value={cheque.status} />
                <span>
                  <span className="text-muted small">Amount:</span>{' '}
                  <strong className="font-monospace">{fmt(cheque.amount)}</strong>
                </span>
                <span className="text-muted small">Bank moves when the cheque clears.</span>
              </div>
            ) : (
              <div className="p-2 text-muted small">
                No bank transaction yet — the cash leg posts when the receipt is posted.
              </div>
            )}
          </CardBody>
        </Card>
      </Col>
    </Row>
  );
};

export default ReceiptDetail;
