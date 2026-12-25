'use client';

import React from 'react';
import { Table } from 'react-bootstrap';
import {
  AccountingTraceCard,
  CrudTabs,
  VoucherLink,
  formatAmount,
} from '@/core';
import SalesLinesSection from './SalesLinesSection';

/**
 * Shared Arch D detail body for Credit Notes and Debit Notes:
 * - Clickable AccountingTraceCard
 * - CrudTabs with SalesLinesSection (lines + DocumentTotalsCard) & Applied/Settlements table with VoucherLink
 */
export default function SalesNoteDetailTabs({
  kind = 'credit',
  doc,
  companyId = '',
  can,
  reload,
}) {
  if (!doc) return null;
  const isCredit = kind === 'credit';
  const applied = (isCredit ? doc.applications : doc.settlements) || [];
  const resolvedCompany = companyId || doc.company;

  function LinesTab() {
    return (
      <SalesLinesSection
        title={isCredit ? 'Credit Note Lines' : 'Debit Note Lines'}
        lines={doc.lines || []}
        record={doc}
        guideId={isCredit ? 'credit-notes/detail.lines' : 'debit-notes/detail.lines'}
        className="mb-0 shadow-none"
      />
    );
  }

  function AppliedTab() {
    if (applied.length === 0) {
      return <div className="text-muted fs-13">Nothing set against yet.</div>;
    }
    return (
      <Table bordered size="sm" className="fs-13 mb-0">
        <thead className="table-light">
          <tr>
            <th>Date</th>
            <th>{isCredit ? 'Item' : 'From'}</th>
            <th>Reference</th>
            <th className="text-end">Amount</th>
            <th>Voucher</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {applied.map((s) => (
            <tr
              key={s.id}
              className={
                s.status !== 'ACTIVE'
                  ? 'text-muted text-decoration-line-through'
                  : ''
              }
            >
              <td>{s.date}</td>
              <td>{isCredit ? s.target : s.source_display}</td>
              <td className="font-monospace">
                {isCredit ? doc.note_no : s.reference}
              </td>
              <td className="text-end font-monospace">
                {formatAmount(s.amount)}
              </td>
              <td>
                <VoucherLink
                  entryId={
                    s.voucher_id ??
                    s.journal_entry_id ??
                    (typeof s.voucher !== 'object' ? s.voucher : s.voucher?.id)
                  }
                  docNo={s.voucher_no}
                  status={s.voucher_status}
                  company={resolvedCompany}
                />
              </td>
              <td>{s.status === 'ACTIVE' ? 'Active' : 'Undone'}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    );
  }

  return (
    <>
      <AccountingTraceCard
        title={
          isCredit
            ? 'Credit Note Accounting Trace'
            : 'Debit Note Accounting Trace'
        }
        record={doc}
        companyId={resolvedCompany}
        hideWhenEmpty
      />
      <div
        data-guide={
          isCredit ? 'credit-notes/detail.tabs' : 'debit-notes/detail.tabs'
        }
        className="mb-3"
      >
        <CrudTabs
          tabs={[
            {
              key: 'lines',
              label: 'Lines',
              icon: 'solar:list-check-broken',
              badge: (doc.lines || []).length,
              component: LinesTab,
            },
            {
              key: 'applied',
              label: isCredit ? 'Applied To' : 'Settlements',
              icon: 'solar:wallet-money-broken',
              badge: applied.filter((s) => s.status === 'ACTIVE').length,
              component: AppliedTab,
            },
          ]}
          defaultTab="lines"
          record={doc}
          can={can}
          reload={reload}
        />
      </div>
    </>
  );
}
