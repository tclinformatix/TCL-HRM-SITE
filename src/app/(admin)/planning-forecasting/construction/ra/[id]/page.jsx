'use client';

import React, { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import {
  AccountingTraceCard,
  CrudDetailsPage,
  DocumentTotalsCard,
  erpMoney,
  useModal,
} from '@/core';
import { formatMoney } from '@/utils/numberFormatter';
import { raBillApi } from '../../utils/constructionApi';
import {
  buildConstructionTraceVouchers,
  buildRaGlLines,
} from '../../_shared/constructionGl';
import PayRaModal from '../../_features/billing/ra/modals/PayRaModal';
import { RA_DETAIL_MODULE_CONFIG } from './config/module.config';
import { RA_DETAIL_CONFIG } from './config/detail.config';
import EditRaModal from './modals/EditRaModal';

export default function RaDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const payModal = useModal();

  const customHandlers = useMemo(
    () => ({
      pay_ra: () => payModal.show(),
    }),
    [payModal]
  );

  return (
    <CrudDetailsPage
      config={RA_DETAIL_MODULE_CONFIG}
      api={raBillApi}
      detailsConfig={RA_DETAIL_CONFIG}
      customHandlers={customHandlers}
      recordId={id}
      EditModal={EditRaModal}
      title={(doc) => (doc ? `RA Details — ${doc.ra_no}` : 'RA Details')}
      subtitle={(doc) => doc?.package_no || 'Planning & Forecasting'}
      status={(doc) => doc?.status}
      status_display={(doc) => doc?.status_display}
      onDeleteSuccess={() => {
        router.push('/planning-forecasting/construction?tab=billing&sub_tab=ra');
      }}
      stats={(doc) => {
        if (!doc) return [];
        const totalDeductions = erpMoney.add(
          erpMoney.add(doc.retention_amount ?? 0, doc.advance_recovery_amount ?? 0, 2),
          erpMoney.add(doc.material_recovery_amount ?? 0, doc.ait_amount ?? 0, 2),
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
            label: 'Total Deductions',
            value: formatMoney(totalDeductions),
            icon: 'solar:minus-circle-broken',
            variant: 'warning',
          },
          {
            label: 'Net Payable Amount',
            value:
              doc.net_payable_amount != null
                ? formatMoney(doc.net_payable_amount)
                : '—',
            icon: 'solar:wallet-money-broken',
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
        const traceVouchers = buildConstructionTraceVouchers(doc);
        const draftGlLines = doc.status === 'draft' ? buildRaGlLines(doc) : null;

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
          ...(Number(doc.material_recovery_amount)
            ? [
                {
                  key: 'material_recovery',
                  label: 'Material Recovery',
                  value: doc.material_recovery_amount,
                  sign: '−',
                  tone: 'warning',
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
                  label: 'VAT Input',
                  value: doc.vat_amount,
                  sign: '+',
                },
              ]
            : []),
          ...(Number(doc.ait_amount)
            ? [
                {
                  key: 'ait',
                  label: 'AIT (Withholding Tax)',
                  value: doc.ait_amount,
                  sign: '−',
                  tone: 'warning',
                },
              ]
            : []),
        ];

        const hasTrace = Boolean(draftGlLines || traceVouchers.length > 0);

        return (
          <Row className="gy-3">
            {hasTrace && (
              <Col lg={7}>
                <AccountingTraceCard
                  title="Accounting & GL Trace"
                  vouchers={traceVouchers}
                  companyId={doc.company}
                  glLines={draftGlLines}
                  glTitle="GL Preview — on certification"
                  glNote="Posts Dr WIP / Cr AP when the signatory approves."
                  className="mb-0 h-100"
                />
              </Col>
            )}
            <Col lg={hasTrace ? 5 : 12}>
              <DocumentTotalsCard
                title="Payable Waterfall"
                totals={{ grandTotal: doc.net_payable_amount ?? 0 }}
                rows={waterfallRows}
                totalLabel="Net Payable Amount"
                className="mb-0 h-100"
              />
            </Col>
          </Row>
        );
      }}
      extraModals={({ record: doc, reload }) =>
        doc ? (
          <PayRaModal
            show={payModal.open}
            onHide={payModal.hide}
            company={doc.company}
            ra={doc}
            onSaved={() => {
              payModal.hide();
              reload?.();
            }}
          />
        ) : null
      }
    />
  );
}
