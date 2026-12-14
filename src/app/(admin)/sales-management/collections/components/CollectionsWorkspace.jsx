'use client';

import React from 'react';
import { Card, CardBody, Table } from 'react-bootstrap';
import {
  AppButton,
  CardTabs,
  StatusBadge,
  guideAnchor,
} from '@/core';
import {
  CERTIFICATE_STATUSES,
  OPEN_ITEM_KINDS,
  WRITE_OFF_REASONS,
  WRITE_OFF_STATUSES,
  labelOf,
  money,
} from '@/components/sales/salesHelpers';
import {
  collectionsO2cApi,
  withholdingCertificateCrudApi,
  writeOffCrudApi,
} from '../../_shared/salesO2cApi';

function OpenItemsTable({ items, credits, can, canWriteOff, onAllocate, onWriteOff }) {
  if (items.length === 0) {
    return <div className="text-muted fs-13">Nothing open.</div>;
  }
  return (
    <Table bordered hover size="sm" className="fs-13 align-middle mb-0">
      <thead className="table-light">
        <tr>
          <th>Item</th>
          <th>Date</th>
          <th>Due</th>
          <th className="text-end">Total</th>
          <th className="text-end">Open</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {items.map((i) => (
          <tr key={`${i.kind}-${i.id}`}>
            <td>
              <span className="font-monospace">{i.number}</span>{' '}
              <span className="text-muted fs-11">
                {OPEN_ITEM_KINDS[i.kind] || i.kind}
              </span>
            </td>
            <td>{i.date}</td>
            <td className={i.overdue_days ? 'text-danger fw-semibold' : ''}>
              {i.due_date || '—'}
              {i.overdue_days ? ` (${i.overdue_days}d)` : ''}
            </td>
            <td className="text-end font-monospace">
              {money(i.total)} {i.currency}
            </td>
            <td className="text-end font-monospace fw-semibold">
              {money(i.open)}
            </td>
            <td className="text-end text-nowrap">
              {canWriteOff?.create && (
                <AppButton
                  size="sm"
                  variant="link"
                  className="text-danger p-0 me-2"
                  onClick={() => onWriteOff(i)}
                >
                  Write Off
                </AppButton>
              )}
              {can?.allocate && credits.length > 0 && (
                <AppButton
                  size="sm"
                  variant="soft-primary"
                  onClick={() => onAllocate(i.id)}
                >
                  Allocate
                </AppButton>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

function CreditsTable({ credits, receipts, noteCredits }) {
  if (credits.length === 0) {
    return (
      <div className="text-muted fs-13">
        No posted receipts or credit notes left to match.
      </div>
    );
  }
  return (
    <Table bordered size="sm" className="fs-13 mb-0">
      <thead className="table-light">
        <tr>
          <th>Document</th>
          <th>Type</th>
          <th>Date</th>
          <th className="text-end">Amount</th>
          <th className="text-end">Held for Orders</th>
          <th className="text-end">Free</th>
        </tr>
      </thead>
      <tbody>
        {noteCredits.map((n) => (
          <tr key={n.id}>
            <td className="font-monospace">{n.note_no}</td>
            <td>Credit note</td>
            <td>{n.note_date}</td>
            <td className="text-end font-monospace">
              {money(n.amount)} {n.currency}
            </td>
            <td className="text-end">—</td>
            <td className="text-end font-monospace fw-semibold">
              {money(n.free)}
            </td>
          </tr>
        ))}
        {receipts.map((c) => (
          <tr key={c.id}>
            <td className="font-monospace">{c.receipt_no}</td>
            <td>
              {c.receipt_type === 'ADVANCE' ? 'Advance receipt' : 'Customer receipt'}
            </td>
            <td>{c.receipt_date}</td>
            <td className="text-end font-monospace">
              {money(c.amount)} {c.currency}
            </td>
            <td className="text-end font-monospace">
              {money(c.held_for_orders)}
            </td>
            <td className="text-end font-monospace fw-semibold">
              {money(c.free)}
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

function SettlementsTable({ settlements, can, onHistory, onUnallocate }) {
  if (settlements.length === 0) {
    return <div className="text-muted fs-13">No settlements yet.</div>;
  }
  return (
    <Table bordered size="sm" className="fs-13 mb-0">
      <thead className="table-light">
        <tr>
          <th>Date</th>
          <th>Item</th>
          <th>From</th>
          <th>Reference</th>
          <th className="text-end">Amount</th>
          <th className="text-end">FX</th>
          <th>Status</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {settlements.map((s) => (
          <tr key={s.id} className={s.status !== 'ACTIVE' ? 'text-muted' : ''}>
            <td>{s.date}</td>
            <td className="font-monospace">{s.target}</td>
            <td>{s.source_display}</td>
            <td className="font-monospace">{s.reference}</td>
            <td className="text-end font-monospace">{money(s.amount)}</td>
            <td className="text-end font-monospace">
              {Number(s.fx_difference) ? money(s.fx_difference) : '—'}
            </td>
            <td>{s.status === 'ACTIVE' ? 'Active' : 'Undone'}</td>
            <td className="text-end text-nowrap">
              {can?.auditView && (
                <AppButton
                  size="sm"
                  variant="link"
                  className="text-secondary p-0 me-2"
                  onClick={() =>
                    onHistory({
                      name: `Allocation: ${s.reference} → ${s.target}`,
                      fetch: () => collectionsO2cApi.getHistory(s.id),
                    })
                  }
                >
                  History
                </AppButton>
              )}
              {s.can_unallocate && can?.allocate && (
                <AppButton
                  size="sm"
                  variant="link"
                  className="text-danger p-0"
                  onClick={() => onUnallocate(s)}
                >
                  Unallocate
                </AppButton>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

function CertificatesTable({
  certificates,
  can,
  canPostCert,
  canCancelCert,
  canReverseCert,
  onHistory,
  onCancelCert,
  onPostCert,
  onReverseCert,
}) {
  if (certificates.length === 0) {
    return <div className="text-muted fs-13">No certificates recorded.</div>;
  }
  return (
    <Table bordered size="sm" className="fs-13 mb-0">
      <thead className="table-light">
        <tr>
          <th>Document</th>
          <th>Type</th>
          <th>Certificate No.</th>
          <th>Date</th>
          <th className="text-end">Amount</th>
          <th>Voucher</th>
          <th>Status</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {certificates.map((c) => (
          <tr key={c.id}>
            <td className="font-monospace">{c.document_no}</td>
            <td>{c.certificate_type}</td>
            <td>{c.certificate_no}</td>
            <td>{c.certificate_date}</td>
            <td className="text-end font-monospace">{money(c.amount)}</td>
            <td className="font-monospace">{c.voucher_no || '—'}</td>
            <td>
              <StatusBadge
                value={c.status}
                status_display={labelOf(CERTIFICATE_STATUSES, c.status)}
              />
            </td>
            <td className="text-end text-nowrap">
              {can?.auditView && (
                <AppButton
                  size="sm"
                  variant="link"
                  className="text-secondary p-0 me-2"
                  onClick={() =>
                    onHistory({
                      name: `Certificate: ${c.document_no}`,
                      fetch: () => withholdingCertificateCrudApi.getHistory(c.id),
                    })
                  }
                >
                  History
                </AppButton>
              )}
              {c.status === 'DRAFT' && canCancelCert && (
                <AppButton
                  size="sm"
                  variant="link"
                  className="text-danger p-0 me-2"
                  onClick={() => onCancelCert(c)}
                >
                  Cancel
                </AppButton>
              )}
              {c.status === 'DRAFT' && canPostCert && (
                <AppButton
                  size="sm"
                  variant="link"
                  className="p-0"
                  onClick={() => onPostCert(c)}
                >
                  Post
                </AppButton>
              )}
              {c.status === 'POSTED' && canReverseCert && (
                <AppButton
                  size="sm"
                  variant="link"
                  className="text-danger p-0"
                  onClick={() => onReverseCert(c)}
                >
                  Reverse
                </AppButton>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

function WriteOffsTable({
  writeOffs,
  canWriteOff,
  currentEmployeeId,
  onHistory,
  onWriteOffAction,
  onReverseWriteOff,
}) {
  if (writeOffs.length === 0) {
    return (
      <div className="text-muted fs-13">No write-offs for this customer.</div>
    );
  }
  return (
    <Table bordered size="sm" className="fs-13 mb-0">
      <thead className="table-light">
        <tr>
          <th>Document</th>
          <th>Item</th>
          <th>Date</th>
          <th>Reason</th>
          <th className="text-end">Amount</th>
          <th>Raised By</th>
          <th>Voucher</th>
          <th>Status</th>
          <th />
        </tr>
      </thead>
      <tbody>
        {writeOffs.map((w) => (
          <tr key={w.id}>
            <td className="font-monospace">{w.document_no}</td>
            <td className="font-monospace">{w.target_reference}</td>
            <td>{w.write_off_date}</td>
            <td>{labelOf(WRITE_OFF_REASONS, w.reason)}</td>
            <td className="text-end font-monospace">{money(w.amount)}</td>
            <td>{w.created_by || '—'}</td>
            <td className="font-monospace">{w.voucher_no || '—'}</td>
            <td>
              <StatusBadge
                value={w.status}
                status_display={labelOf(WRITE_OFF_STATUSES, w.status)}
              />
            </td>
            <td className="text-end text-nowrap">
              {canWriteOff?.auditView && (
                <AppButton
                  size="sm"
                  variant="link"
                  className="text-secondary p-0 me-2"
                  onClick={() =>
                    onHistory({
                      name: `Write-off: ${w.document_no}`,
                      fetch: () => writeOffCrudApi.getHistory(w.id),
                    })
                  }
                >
                  History
                </AppButton>
              )}
              {w.status === 'DRAFT' && canWriteOff?.cancel && (
                <AppButton
                  size="sm"
                  variant="link"
                  className="text-danger p-0 me-2"
                  onClick={() => onWriteOffAction(w, 'cancel')}
                >
                  Cancel
                </AppButton>
              )}
              {w.status === 'DRAFT' &&
                canWriteOff?.approve &&
                w.created_by_id !== currentEmployeeId && (
                  <AppButton
                    size="sm"
                    variant="link"
                    className="p-0"
                    onClick={() => onWriteOffAction(w, 'post')}
                  >
                    Post
                  </AppButton>
                )}
              {w.status === 'POSTED' && canWriteOff?.reverse && (
                <AppButton
                  size="sm"
                  variant="link"
                  className="text-danger p-0"
                  onClick={() => onReverseWriteOff(w)}
                >
                  Reverse
                </AppButton>
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
}

/** Interactive AR Collections Allocator tabbed canvas (Items, Credits, Settlements, Certificates, Write-offs). */
export default function CollectionsWorkspace({
  tab,
  onTabChange,
  items,
  receipts,
  noteCredits,
  credits,
  settlements,
  certificates,
  writeOffs,
  can,
  canWriteOff,
  canPostCert,
  canCancelCert,
  canReverseCert,
  currentEmployeeId,
  onAllocate,
  onWriteOff,
  onUnallocate,
  onCancelCert,
  onPostCert,
  onReverseCert,
  onWriteOffAction,
  onReverseWriteOff,
  onRecordHistory,
  onModelHistory,
}) {
  const tabs = [
    {
      eventKey: 'items',
      label: 'Open Items',
      icon: 'solar:bill-list-broken',
      badge: items.length,
    },
    {
      eventKey: 'credits',
      label: 'Receipts & Credits',
      icon: 'solar:wallet-money-broken',
      badge: credits.length,
    },
    {
      eventKey: 'settlements',
      label: 'Recent Settlements',
      icon: 'solar:history-broken',
      badge: settlements.length,
    },
    {
      eventKey: 'certificates',
      label: 'Certificates',
      icon: 'solar:document-text-broken',
      badge: certificates.length,
    },
    ...(canWriteOff?.view
      ? [
          {
            eventKey: 'write-offs',
            label: 'Write-offs',
            icon: 'solar:bill-cross-broken',
            badge: writeOffs.length,
          },
        ]
      : []),
  ];

  return (
    <Card className="border-0 shadow-sm" {...guideAnchor('collections.workspace')}>
      <CardTabs activeKey={tab} onSelect={onTabChange} tabs={tabs} />
      <CardBody className="p-3">
        {['settlements', 'certificates'].includes(tab) && can?.auditViewModel && (
          <div className="d-flex justify-content-end mb-2">
            <AppButton
              size="sm"
              variant="soft-secondary"
              icon="solar:history-broken"
              onClick={() =>
                onModelHistory(() =>
                  tab === 'settlements'
                    ? collectionsO2cApi.getModelHistory
                    : withholdingCertificateCrudApi.getModelHistory
                )
              }
            >
              {tab === 'settlements'
                ? 'All Allocations History'
                : 'All Certificates History'}
            </AppButton>
          </div>
        )}

        {tab === 'items' && (
          <OpenItemsTable
            items={items}
            credits={credits}
            can={can}
            canWriteOff={canWriteOff}
            onAllocate={onAllocate}
            onWriteOff={onWriteOff}
          />
        )}

        {tab === 'credits' && (
          <CreditsTable
            credits={credits}
            receipts={receipts}
            noteCredits={noteCredits}
          />
        )}

        {tab === 'settlements' && (
          <SettlementsTable
            settlements={settlements}
            can={can}
            onHistory={onRecordHistory}
            onUnallocate={onUnallocate}
          />
        )}

        {tab === 'certificates' && (
          <CertificatesTable
            certificates={certificates}
            can={can}
            canPostCert={canPostCert}
            canCancelCert={canCancelCert}
            canReverseCert={canReverseCert}
            onHistory={onRecordHistory}
            onCancelCert={onCancelCert}
            onPostCert={onPostCert}
            onReverseCert={onReverseCert}
          />
        )}

        {tab === 'write-offs' && (
          <WriteOffsTable
            writeOffs={writeOffs}
            canWriteOff={canWriteOff}
            currentEmployeeId={currentEmployeeId}
            onHistory={onRecordHistory}
            onWriteOffAction={onWriteOffAction}
            onReverseWriteOff={onReverseWriteOff}
          />
        )}
      </CardBody>
    </Card>
  );
}
