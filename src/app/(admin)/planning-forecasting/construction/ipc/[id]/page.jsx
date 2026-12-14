'use client';

import React, { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import {
  AccountingTraceCard,
  CrudDetailsPage,
  CrudDocumentLinesSection,
  DocumentTotalsCard,
  erpMoney,
  useModal,
} from '@/core';
import { formatMoney } from '@/utils/numberFormatter';
import { ipcApi } from '../../utils/constructionApi';
import {
  buildConstructionTraceVouchers,
  buildIpcGlLines,
} from '../../_shared/constructionGl';
import PostReceiptModal from '../../_features/billing/ipc/modals/PostReceiptModal';
import useIpcMeasurementsTableConfig from '../../_features/billing/ipc/hooks/useIpcMeasurementsTableConfig';
import { IPC_DETAIL_MODULE_CONFIG } from './config/module.config';
import { IPC_DETAIL_CONFIG } from './config/detail.config';
import EditIpcModal from './modals/EditIpcModal';

export default function IpcDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const receiptModal = useModal();
  const { columns: measurementColumns } = useIpcMeasurementsTableConfig();

  const customHandlers = useMemo(
    () => ({
      post_receipt: () => receiptModal.show(),
    }),
    [receiptModal]
  );

  return (
    <CrudDetailsPage
      config={IPC_DETAIL_MODULE_CONFIG}
      api={ipcApi}
      detailsConfig={IPC_DETAIL_CONFIG}
      customHandlers={customHandlers}
      recordId={id}
      EditModal={EditIpcModal}
      title={(doc) => (doc ? `IPC Details — ${doc.ipc_no}` : 'IPC Details')}
      subtitle={(doc) => doc?.contract_no || 'Planning & Forecasting'}
      status={(doc) => doc?.status}
      status_display={(doc) => doc?.status_display}
      onDeleteSuccess={() => {
        router.push('/planning-forecasting/construction?tab=billing');
      }}
      stats={(doc) => {
        if (!doc) return [];
        const totalDeductions = erpMoney.add(
          doc.retention_amount ?? 0,
          erpMoney.add(doc.advance_recovery_amount ?? 0, doc.tax_amount ?? 0, 2),
          2
        );
        return [
          {
            label: 'Gross Work Value',
            value:
              doc.gross_work_value != null
                ? formatMoney(doc.gross_work_value)
                : '—',
            icon: 'solar:calculator-minimalistic-broken',
            variant: 'primary',
          },
          {
            label: 'Deductions & Retention',
            value: formatMoney(totalDeductions),
            icon: 'solar:minus-circle-broken',
            variant: 'warning',
          },
          {
            label: 'Net Certified Amount',
            value:
              doc.net_certified_amount != null
                ? formatMoney(doc.net_certified_amount)
                : '—',
            icon: 'solar:verified-check-broken',
            variant: 'success',
          },
          {
            label: 'Previous Cum. Value',
            value:
              doc.previous_cum_value != null
                ? formatMoney(doc.previous_cum_value)
                : '—',
            icon: 'solar:history-broken',
            variant: 'info',
          },
        ];
      }}
      afterSections={({ record: doc }) => {
        if (!doc) return null;
        const measurements = doc.billing_measurements || [];
        const traceVouchers = buildConstructionTraceVouchers(doc);
        const draftGlLines = doc.status === 'draft' ? buildIpcGlLines(doc) : null;

        const waterfallRows = [
          {
            key: 'gross',
            label: 'Gross Work Value',
            value: doc.gross_work_value ?? 0,
          },
          ...(Number(doc.escalation_amount)
            ? [
                {
                  key: 'escalation',
                  label: 'Escalation',
                  value: doc.escalation_amount,
                  sign: '+',
                },
              ]
            : []),
          ...(Number(doc.retention_amount)
            ? [
                {
                  key: 'retention',
                  label: 'Retention',
                  value: doc.retention_amount,
                  sign: '−',
                  tone: 'warning',
                },
              ]
            : []),
          ...(Number(doc.advance_recovery_amount)
            ? [
                {
                  key: 'advance_recovery',
                  label: 'Advance Recovery',
                  value: doc.advance_recovery_amount,
                  sign: '−',
                  tone: 'warning',
                },
              ]
            : []),
          ...(Number(doc.vat_amount)
            ? [
                {
                  key: 'vat',
                  label: 'VAT Output',
                  value: doc.vat_amount,
                  sign: '+',
                },
              ]
            : []),
          ...(Number(doc.tax_amount)
            ? [
                {
                  key: 'tax',
                  label: 'Withholding Tax (AIT)',
                  value: doc.tax_amount,
                  sign: '−',
                  tone: 'warning',
                },
              ]
            : []),
        ];

        return (
          <Row className="gy-3">
            <Col lg={draftGlLines || traceVouchers.length > 0 ? 7 : 12}>
              <AccountingTraceCard
                title="Accounting & GL Trace"
                vouchers={traceVouchers}
                companyId={doc.company}
                glLines={draftGlLines}
                glTitle="GL Preview — on certification"
                glNote="Posts Dr AR / Cr Revenue when the signatory approves."
                hideWhenEmpty
                className="mb-0 h-100"
              />
            </Col>
            <Col lg={draftGlLines || traceVouchers.length > 0 ? 5 : 12}>
              <DocumentTotalsCard
                title="Certification Waterfall"
                totals={{ grandTotal: doc.net_certified_amount ?? 0 }}
                rows={waterfallRows}
                totalLabel="Net Certified Amount"
                className="mb-0 h-100"
              />
            </Col>
            <Col xs={12}>
              <CrudDocumentLinesSection
                mode="modal"
                title="Billed Measurements"
                titleIcon="solar:ruler-broken"
                lines={measurements}
                columns={measurementColumns}
                readOnly={true}
                showSerial={true}
                emptyText="No billed measurements associated with this Certificate."
                className="mb-0"
              />
            </Col>
          </Row>
        );
      }}
      extraModals={({ record: doc, reload }) =>
        doc ? (
          <PostReceiptModal
            show={receiptModal.open}
            onHide={receiptModal.hide}
            company={doc.company}
            ipc={doc}
            onSaved={() => {
              receiptModal.hide();
              reload?.();
            }}
          />
        ) : null
      }
    />
  );
}
