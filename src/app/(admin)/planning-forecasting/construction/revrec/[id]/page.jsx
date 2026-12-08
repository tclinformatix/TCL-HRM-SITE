'use client';

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Col, Row } from 'react-bootstrap';
import { AccountingTraceCard, CrudDetailsPage } from '@/core';
import { formatMoney } from '@/utils/numberFormatter';
import { revenueRecognitionApi } from '../../utils/constructionApi';
import {
  buildConstructionTraceVouchers,
  buildRevRecGlLines,
} from '../../_shared/constructionGl';
import { REVREC_DETAIL_MODULE_CONFIG } from './config/module.config';
import { REVREC_DETAIL_CONFIG } from './config/detail.config';
import EditRevRecModal from './modals/EditRevRecModal';

export default function RevRecDetailPage() {
  const { id } = useParams();
  const router = useRouter();

  return (
    <CrudDetailsPage
      config={REVREC_DETAIL_MODULE_CONFIG}
      api={revenueRecognitionApi}
      detailsConfig={REVREC_DETAIL_CONFIG}
      recordId={id}
      EditModal={EditRevRecModal}
      title={(doc) =>
        doc
          ? `Revenue Recognition Details — ${doc.run_no}`
          : 'Revenue Recognition Details'
      }
      subtitle={(doc) => doc?.contract_no || 'Planning & Forecasting'}
      status={(doc) => doc?.status}
      status_display={(doc) => doc?.status_display}
      onDeleteSuccess={() => {
        router.push(
          '/planning-forecasting/construction?tab=billing&sub_tab=revrec'
        );
      }}
      stats={(doc) => {
        if (!doc) return [];
        const hasUnbilled = Number(doc.unbilled_amount || 0) > 0;
        return [
          {
            label: 'Percent Complete',
            value:
              doc.percent_complete != null
                ? `${Number(doc.percent_complete).toFixed(2)}%`
                : '—',
            sub: doc.method_display || doc.method || undefined,
            icon: 'solar:pie-chart-2-broken',
            variant: 'info',
          },
          {
            label: 'Period Revenue',
            value:
              doc.period_revenue != null ? formatMoney(doc.period_revenue) : '—',
            icon: 'solar:graph-up-broken',
            variant: 'primary',
          },
          {
            label: 'Period Cost',
            value: doc.period_cost != null ? formatMoney(doc.period_cost) : '—',
            icon: 'solar:wallet-money-broken',
            variant: 'secondary',
          },
          {
            label: hasUnbilled ? 'Unbilled Revenue' : 'Deferred Revenue',
            value: hasUnbilled
              ? formatMoney(doc.unbilled_amount)
              : formatMoney(doc.deferred_amount ?? 0),
            icon: 'solar:scale-broken',
            variant: hasUnbilled ? 'success' : 'warning',
          },
        ];
      }}
      afterSections={({ record: doc }) => {
        if (!doc) return null;
        const traceVouchers = buildConstructionTraceVouchers(doc);
        const draftGlLines =
          doc.status === 'draft' ? buildRevRecGlLines(doc) : null;

        return (
          <Row className="gy-3">
            <Col xs={12}>
              <AccountingTraceCard
                title="Accounting & GL Trace"
                vouchers={traceVouchers}
                companyId={doc.company}
                glLines={draftGlLines}
                glTitle="GL Preview — on post"
                glNote="Relieves cost to COGS and books the earned−billed difference."
                hideWhenEmpty
                className="mb-0"
              />
            </Col>
          </Row>
        );
      }}
    />
  );
}
