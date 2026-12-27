'use client';

import React, { useCallback, useMemo, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Alert, Col, Row } from 'react-bootstrap';
import {
  AppButton,
  CrudDetailsPage,
  DocumentAttachmentsSection,
  WorkflowActionModal,
  formatCurrency,
  formatDateText,
  guideAnchor,
  handleFormError,
  showToast,
  useModal,
} from '@/core';
import { settlementSections, settlementStats } from '../config/settlementDetail.config';
import { useRefreshLoanRecords } from '../hooks/useRefreshLoanRecords';
import ReceivePaymentModal from '../modals/ReceivePaymentModal';
import SettlementFormModal from '../modals/SettlementFormModal';
import { OPEN_SETTLEMENT_STATUSES, PROOF_ACCEPT, loanHref } from '../utils/settlementFormat';
import SettlementNextStep from './SettlementNextStep';
import SettlementReceiptsCard from './SettlementReceiptsCard';

const asAttachments = (record) =>
  (record.attachments || []).map((item) => ({
    ...item,
    name: item.original_filename,
    uploaded_by_name: item.uploaded_by?.employee_full_name || '',
  }));

const EDITABLE_PROOF = ['DRAFT', 'PENDING'];

/** Whether proof may be added: the employee's page and HR's gate it on different grants. */
const mayUpload = (can, own) => Boolean(can.create || can.update || (!own && can.receive));

/**
 * One settlement, for HR and Finance or for the employee who raised it. The employee sees
 * the same facts and none of the money actions.
 *
 * @param {object} props.config - `LOAN_SETTLEMENT_CONFIG` or `MY_LOAN_SETTLEMENT_CONFIG`
 * @param {object} props.api - `loanSettlementApi` or `myLoanSettlementApi`
 * @param {string} props.listUrl - where Back and Delete go
 */
export default function SettlementDetails({ config, api, listUrl, guideId }) {
  const { own } = api;
  const { id } = useParams();
  const router = useRouter();
  const refresh = useRefreshLoanRecords();
  const receiveModal = useModal();
  const closeShortModal = useModal();
  const [voiding, setVoiding] = useState(null);
  const [busy, setBusy] = useState(false);
  const [attention, setAttention] = useState([]);

  /** Runs one change, says how it went, and refreshes every list it shows up in. */
  const run = useCallback(
    async (task, message, form = null) => {
      setBusy(true);
      try {
        const result = await task();
        showToast(message, 'success');
        await refresh();
        return result;
      } catch (error) {
        handleFormError(error, form, 'That did not work. Try again.');
        throw error;
      } finally {
        setBusy(false);
      }
    },
    [refresh]
  );

  const detailConfig = useMemo(
    () => ({
      guideId,
      statsGuideAnchor: `${guideId}.stats`,
      title: (record) => `Settlement #${record.id}`,
      subtitle: (record) =>
        [record.employee_full_name, record.employee_id, record.loan_type_name]
          .filter(Boolean)
          .join(' · '),
      status_display: (record) => record.status_label,
      stats: settlementStats,
      sections: (record) => settlementSections(record, { own }),
      fallbackUrl: listUrl,
    }),
    [guideId, listUrl, own]
  );

  const customHandlers = useMemo(
    () => ({
      submit: () => run(() => api.submit(id), 'Settlement sent for approval.'),
      cancel: (values, form) =>
        run(
          () => api.cancel(id, values),
          own ? 'Request withdrawn.' : 'Settlement cancelled.',
          form
        ),
    }),
    [api, id, own, run]
  );

  return (
    <CrudDetailsPage
      config={config}
      api={api}
      detailConfig={detailConfig}
      customHandlers={customHandlers}
      onDeleteSuccess={() => {
        router.push(listUrl);
        refresh();
      }}
      onSignatorySuccess={refresh}
      headerExtra={({ record, can }) =>
        own ? null : (
          <>
            {can.receive && record?.can_receive && (
              <AppButton
                variant="success"
                size="sm"
                icon="solar:card-recive-broken"
                onClick={receiveModal.show}
                {...guideAnchor(`${guideId}.receive`)}
              >
                Record Payment
              </AppButton>
            )}
            {can.receive && record?.can_close_short && (
              <AppButton
                variant="outline-secondary"
                size="sm"
                icon="solar:stop-circle-broken"
                onClick={closeShortModal.show}
              >
                Close Without the Rest
              </AppButton>
            )}
          </>
        )
      }
      beforeSections={({ record }) => (
        <>
          <SettlementNextStep record={record} own={own} />
          {attention.length > 0 && (
            <Alert variant="warning" className="fs-13" dismissible onClose={() => setAttention([])}>
              <strong>The payment was voided, but Finance must also check these in accounting:</strong>
              <ul className="mb-0 mt-1 ps-3">
                {attention.map((item, index) => (
                  <li key={index}>
                    {typeof item === 'string' ? item : item?.message || item?.detail || JSON.stringify(item)}
                  </li>
                ))}
              </ul>
            </Alert>
          )}
        </>
      )}
      afterSections={({ record, can }) => {
        // Called while the record is still loading too.
        if (!record) return null;
        const open = OPEN_SETTLEMENT_STATUSES.includes(record.status);
        return (
          <>
            <Row className="g-3 mb-3">
              <Col xl={8}>
                <SettlementReceiptsCard
                  record={record}
                  own={own}
                  canVoid={Boolean(can.void)}
                  onVoid={setVoiding}
                  guideId={`${guideId}.receipts`}
                />
              </Col>
              <Col xl={4}>
                <DocumentAttachmentsSection
                  title="Proof of Payment"
                  attachments={asAttachments(record)}
                  canUpload={open && mayUpload(can, own)}
                  canDelete={Boolean(can.update) && EDITABLE_PROOF.includes(record.status)}
                  onUpload={(files) => run(() => api.addAttachments(id, files), 'Proof added.')}
                  onDelete={(item) =>
                    run(() => api.deleteAttachment(id, item.id), 'File removed.')
                  }
                  onDownload={(item) =>
                    api
                      .downloadAttachment(id, item)
                      .catch((error) =>
                        showToast(error?.message || 'The download failed.', 'danger')
                      )
                  }
                  accept={PROOF_ACCEPT}
                  maxSizeMb={10}
                  emptyText="No proof attached."
                  guideId={`${guideId}.proof`}
                />
              </Col>
            </Row>
            <div className="mb-3 fs-13">
              <Link
                href={own ? `/loan/my-loans/${record.loan}` : loanHref(record.loan, record.company_id)}
              >
                Open the loan
              </Link>
            </div>
          </>
        );
      }}
      extraModals={({ record, editModal }) =>
        record ? (
          <>
            <SettlementFormModal
              show={editModal.open}
              onHide={editModal.hide}
              api={api}
              settlement={record}
              companyId={record.company_id}
              guideId={`${guideId}.edit`}
            />
            {!own && (
              <>
                <ReceivePaymentModal
                  show={receiveModal.open}
                  onHide={receiveModal.hide}
                  settlement={record}
                  guideId={`${guideId}.receive-modal`}
                />
                <WorkflowActionModal
                  show={closeShortModal.open}
                  onHide={closeShortModal.hide}
                  submitting={busy}
                  title="Close Without the Rest"
                  message={`${formatCurrency(record.amount_received)} received stays on the loan. Payroll collects what is left.`}
                  submitLabel="Close Settlement"
                  variant="warning"
                  requiresReason
                  onSubmit={(values, form) =>
                    run(() => api.closeShort(id, values.reason), 'Settlement closed.', form)
                      .then(closeShortModal.hide)
                      .catch(() => {})
                  }
                />
                <WorkflowActionModal
                  show={Boolean(voiding)}
                  onHide={() => setVoiding(null)}
                  submitting={busy}
                  title="Void Payment"
                  message={
                    voiding
                      ? `${formatCurrency(voiding.amount)} received on ${formatDateText(voiding.receipt_date)} goes back onto the loan, and its voucher is reversed.`
                      : ''
                  }
                  submitLabel="Void Payment"
                  variant="danger"
                  irreversible
                  requiresReason
                  onSubmit={(values, form) =>
                    run(
                      () => api.voidReceipt(id, voiding.id, values.reason),
                      'Payment voided. The loan balance is back to what it was.',
                      form
                    )
                      .then((result) => {
                        setAttention(result?.needs_attention || []);
                        setVoiding(null);
                      })
                      .catch(() => {})
                  }
                />
              </>
            )}
          </>
        ) : null
      }
    />
  );
}
