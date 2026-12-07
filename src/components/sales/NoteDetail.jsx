'use client';

import React, { useCallback, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Alert, Col, Row, Table } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  CrudTabs,
  DetailsCard,
  showToast,
} from '@/core';
import {
  creditNoteCrudApi,
  debitNoteCrudApi,
} from '@/app/(admin)/sales-management/_shared/salesO2cApi';
import { CREDIT_NOTES_CONFIG } from '@/app/(admin)/sales-management/credit-notes/config/module.config';
import { CREDIT_NOTES_DETAIL_CONFIG } from '@/app/(admin)/sales-management/credit-notes/config/detail.config';
import { DEBIT_NOTES_CONFIG } from '@/app/(admin)/sales-management/debit-notes/config/module.config';
import { DEBIT_NOTES_DETAIL_CONFIG } from '@/app/(admin)/sales-management/debit-notes/config/detail.config';
import { DocumentLinesTable, ReasonModal } from './DocumentParts';
import { NoteModal } from './NoteModals';
import { SalesTotals } from './SalesLinesEditor';
import {
  CREDIT_NOTE_REASONS,
  DEBIT_NOTE_REASONS,
  NOTE_STATUSES,
  PDF_SOURCES,
  labelOf,
  money,
  openDocumentPdf,
} from './salesHelpers';

const KINDS = {
  credit: {
    config: CREDIT_NOTES_CONFIG,
    detailConfig: CREDIT_NOTES_DETAIL_CONFIG,
    api: creditNoteCrudApi,
    label: 'Credit Note',
    reasons: CREDIT_NOTE_REASONS,
    base: '/sales-management/credit-notes',
    submitMessage:
      'Send this credit note to its approvers? On approval it reduces what the customer owes and is set against its invoice.',
    reverseMessage:
      'The credit note voucher is undone and anything it settled is open again.',
  },
  debit: {
    config: DEBIT_NOTES_CONFIG,
    detailConfig: DEBIT_NOTES_DETAIL_CONFIG,
    api: debitNoteCrudApi,
    label: 'Debit Note',
    reasons: DEBIT_NOTE_REASONS,
    base: '/sales-management/debit-notes',
    submitMessage:
      'Send this debit note to its approvers? On approval it is added to what the customer owes.',
    reverseMessage:
      'The debit note voucher is undone. Unallocate any receipts set against it first.',
  },
};

/** Detail page of a credit or debit note (`kind`), powered by `CrudDetailsPage`. */
export default function NoteDetail({ kind }) {
  const k = KINDS[kind];
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const company = searchParams.get('company') || '';

  const [confirm, setConfirm] = useState(null);
  const [reason, setReason] = useState(null);
  const [busy, setBusy] = useState(false);

  const goTo = useCallback(
    (path, docCompany) => {
      const targetCompany = company || docCompany || '';
      router.push(targetCompany ? `${path}?company=${targetCompany}` : path);
    },
    [company, router]
  );

  const runConfirm = async (doc, reload) => {
    setBusy(true);
    try {
      if (confirm === 'delete') {
        await k.api.delete(id);
        showToast(`${k.label} deleted`, 'success');
        return goTo(k.base, doc?.company);
      }
      const res = await k.api.submitApproval(id);
      showToast(res?.message || 'Submitted', 'success');
      setConfirm(null);
      await reload?.();
    } catch (err) {
      showToast(err?.message || 'Action failed', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const EditNoteModal = useCallback(
    (modalProps) => <NoteModal kind={kind} {...modalProps} />,
    [kind]
  );

  return (
    <CrudDetailsPage
      config={k.config}
      api={k.api}
      detailsConfig={k.detailConfig}
      recordId={id}
      title={(doc) => (
        <span className="font-monospace">{doc?.note_no || k.label}</span>
      )}
      subtitle={(doc) =>
        doc
          ? `${labelOf(k.reasons, doc.reason)} · ${doc.customer_name}`
          : 'Sales Management'
      }
      status={(doc) => doc?.status}
      status_display={(doc) => labelOf(NOTE_STATUSES, doc?.status)}
      EditModal={EditNoteModal}
      beforeSections={({ record: doc }) =>
        doc?.status === 'REJECTED' && doc?.rejection_reason ? (
          <Alert variant="danger" className="fs-13 mb-3">
            <strong>Rejected:</strong> {doc.rejection_reason}
          </Alert>
        ) : null
      }
      headerExtra={({ record: doc, can, openEdit }) => {
        if (!doc) return null;
        const status = doc.status;
        const editable = ['DRAFT', 'REJECTED'].includes(status);
        const posted = status === 'POSTED';
        const canReverse =
          posted &&
          can?.reverse &&
          (kind === 'credit' || Number(doc.settled_amount) === 0);
        const btn = (key, label, variant, icon, onClick) => (
          <AppButton
            key={key}
            variant={`soft-${variant}`}
            size="sm"
            icon={icon}
            onClick={onClick}
          >
            <span>{label}</span>
          </AppButton>
        );

        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            {kind === 'credit' &&
              can?.export &&
              btn(
                'pdf',
                'PDF',
                'secondary',
                'solar:printer-minimalistic-broken',
                () =>
                  openDocumentPdf(
                    { source: PDF_SOURCES.creditNote, id: doc.id },
                    (m) => showToast(m, 'danger')
                  )
              )}
            {editable &&
              can?.update &&
              !doc.sales_return &&
              btn('edit', 'Edit', 'warning', 'solar:pen-2-broken', openEdit)}
            {status === 'DRAFT' &&
              can?.delete &&
              !doc.sales_return &&
              btn(
                'delete',
                'Delete',
                'danger',
                'solar:trash-bin-trash-broken',
                () => setConfirm('delete')
              )}
            {editable &&
              can?.cancel &&
              btn('cancel', 'Cancel', 'danger', 'solar:close-circle-broken', () =>
                setReason('cancel')
              )}
            {canReverse &&
              btn(
                'reverse',
                'Reverse',
                'danger',
                'solar:undo-left-round-broken',
                () => setReason('reverse')
              )}
            {posted &&
              (kind === 'credit'
                ? Number(doc.unapplied_amount) > 0
                : Number(doc.open_amount) > 0) &&
              btn(
                'collect',
                kind === 'credit' ? 'Apply' : 'Collect',
                'primary',
                'solar:wallet-money-broken',
                () =>
                  router.push(
                    `/sales-management/collections?company=${company || doc.company}&customer=${doc.customer}`
                  )
              )}
            {editable &&
              can?.submit &&
              btn(
                'submit',
                'Submit for Approval',
                'success',
                'solar:check-circle-broken',
                () => setConfirm('submit')
              )}
          </div>
        );
      }}
      afterSections={({ record: doc, can, reload }) => {
        if (!doc) return null;
        const applied =
          (kind === 'credit' ? doc.applications : doc.settlements) || [];

        const LinesTab = () => <DocumentLinesTable lines={doc.lines || []} />;
        const AppliedTab = () =>
          applied.length === 0 ? (
            <div className="text-muted fs-13">Nothing set against yet.</div>
          ) : (
            <Table bordered size="sm" className="fs-13 mb-0">
              <thead className="table-light">
                <tr>
                  <th>Date</th>
                  <th>{kind === 'credit' ? 'Item' : 'From'}</th>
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
                    <td>{kind === 'credit' ? s.target : s.source_display}</td>
                    <td className="font-monospace">
                      {kind === 'credit' ? doc.note_no : s.reference}
                    </td>
                    <td className="text-end font-monospace">
                      {money(s.amount)}
                    </td>
                    <td className="font-monospace">{s.voucher_no || '—'}</td>
                    <td>{s.status === 'ACTIVE' ? 'Active' : 'Undone'}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          );

        return (
          <Row className="gy-3 mb-3">
            <Col lg={4}>
              <DetailsCard title="Totals" className="h-100">
                <Col xs={12}>
                  <SalesTotals
                    totals={{
                      gross: doc.gross_amount,
                      discount: doc.discount_amount,
                      net: doc.net_amount,
                      tax: doc.tax_amount,
                      total: doc.grand_total,
                    }}
                  />
                </Col>
              </DetailsCard>
            </Col>
            <Col xs={12}>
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
                    label: kind === 'credit' ? 'Applied To' : 'Settlements',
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
            </Col>
          </Row>
        );
      }}
      extraModals={({ record: doc, reload }) => (
        <>
          <ReasonModal
            show={Boolean(reason)}
            onHide={() => setReason(null)}
            title={
              reason === 'reverse'
                ? `Reverse ${k.label}`
                : `Cancel ${k.label}`
            }
            submitLabel={reason === 'reverse' ? 'Reverse' : 'Cancel Note'}
            variant="danger"
            reasonRequired={reason === 'reverse'}
            message={
              reason === 'reverse' ? k.reverseMessage : 'The draft is dropped.'
            }
            onSubmit={async ({ reason: text }) => {
              try {
                const res = await k.api.postAction(id, reason, {
                  reason: text,
                });
                showToast(res?.message || 'Done', 'success');
                setReason(null);
                await reload?.();
              } catch (err) {
                showToast(err?.message || 'Action failed', 'danger');
              }
            }}
          />
          <ActionConfirmModal
            show={Boolean(confirm)}
            onHide={() => !busy && setConfirm(null)}
            onConfirm={() => runConfirm(doc, reload)}
            actionName={
              confirm === 'delete' ? 'Delete' : 'Submit for Approval'
            }
            variant={confirm === 'delete' ? 'danger' : 'success'}
            icon={
              confirm === 'delete'
                ? 'solar:trash-bin-trash-broken'
                : 'solar:check-circle-broken'
            }
            message={
              confirm === 'delete'
                ? `Delete this draft ${k.label.toLowerCase()}?`
                : k.submitMessage
            }
            itemName={doc?.note_no}
            submitting={busy}
          />
        </>
      )}
    />
  );
}
