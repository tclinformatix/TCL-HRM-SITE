'use client';

import React, { useCallback, useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Alert, Col, Row } from 'react-bootstrap';
import {
  AccountingTraceCard,
  CrudDetailsPage,
  formatAmount,
  handleFormError,
  showToast,
} from '@/core';
import { overheadTrueUpApi } from '@/components/production/productionApi';
import {
  ABSORPTION_KINDS,
  TRUE_UP_STATUSES,
  absorptionTone,
  labelOf,
} from '@/components/production/productionHelpers';
import TrueUpLinesCard from '../components/TrueUpLinesCard';
import { OVERHEAD_TRUE_UP_CONFIG } from '../config/module.config';
import {
  OVERHEAD_STEPS,
  OVERHEAD_TRUE_UP_DETAIL_CONFIG,
} from '../config/detail.config';

export default function OverheadTrueUpDetailPage() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const company = useSearchParams().get('company') || '';

  const invalidateTrueUp = useCallback(
    () =>
      queryClient.invalidateQueries({
        queryKey: [OVERHEAD_TRUE_UP_CONFIG.queryKey],
      }),
    [queryClient]
  );

  const customHandlers = useMemo(
    () => ({
      recompute: async () => {
        try {
          const res = await OVERHEAD_STEPS.recompute.run(id);
          showToast(res?.message || 'Recomputed', 'success');
          await invalidateTrueUp();
        } catch (err) {
          showToast(err?.message || 'Recompute failed', 'danger');
          throw err;
        }
      },
      submit: async () => {
        try {
          const res = await OVERHEAD_STEPS.submit.run(id);
          showToast(res?.message || 'Submitted for approval', 'success');
          await invalidateTrueUp();
        } catch (err) {
          showToast(err?.message || 'Submit failed', 'danger');
          throw err;
        }
      },
      cancel: async (values, form) => {
        try {
          const res = await overheadTrueUpApi.postAction(id, 'cancel', {
            reason: values.reason,
          });
          showToast(res?.message || 'Cancelled', 'success');
          await invalidateTrueUp();
        } catch (err) {
          handleFormError(err, form, 'Cancel failed.');
          throw err;
        }
      },
    }),
    [id, invalidateTrueUp]
  );

  return (
    <CrudDetailsPage
      config={OVERHEAD_TRUE_UP_CONFIG}
      api={overheadTrueUpApi}
      detailsConfig={OVERHEAD_TRUE_UP_DETAIL_CONFIG}
      customHandlers={customHandlers}
      recordId={id}
      title={(doc) => (
        <span className="font-monospace">
          {doc?.run_no || 'Overhead True-up'}
        </span>
      )}
      subtitle={(doc) =>
        doc
          ? `${doc.period_name} · ${doc.date_from} → ${doc.date_to}`
          : 'Production Management'
      }
      status={(doc) => doc?.status}
      status_display={(doc) => labelOf(TRUE_UP_STATUSES, doc?.status)}
      stats={(doc) => {
        if (!doc) return [];
        const tone = absorptionTone(doc.total_variance);
        return [
          {
            label: 'Actual Spend',
            value: formatAmount(doc.total_actual),
            icon: 'solar:wallet-money-broken',
            variant: 'primary',
          },
          {
            label: 'Absorbed',
            value: formatAmount(doc.total_absorbed),
            icon: 'solar:layers-broken',
            variant: 'info',
          },
          {
            label: 'Gap',
            value: formatAmount(doc.total_variance),
            sub: tone.label,
            icon: 'solar:scale-broken',
            variant: Number(doc.total_variance) > 0 ? 'danger' : 'success',
          },
          {
            label: 'Awaiting Posting',
            value: formatAmount(doc.pending_amount),
            sub: 'counted, not yet posted',
            icon: 'solar:hourglass-broken',
            variant: 'warning',
          },
        ];
      }}
      beforeSections={({ record: doc }) => {
        if (!doc) return null;
        const drift = Number(doc.drift || 0);
        return (
          <>
            {Math.abs(drift) >= 0.005 && (
              <Alert variant="warning" className="fs-13">
                The ledger has moved by{' '}
                <strong className="font-monospace">{formatAmount(drift)}</strong>{' '}
                since these figures were computed.
                {doc.is_editable
                  ? ' Recompute before submitting.'
                  : ' The approvers are seeing the figures below.'}
              </Alert>
            )}
            {doc.not_configured?.length > 0 && (
              <Alert variant="info" className="fs-13">
                {doc.not_configured
                  .map((k) => labelOf(ABSORPTION_KINDS, k))
                  .join(', ')}{' '}
                absorbed this period but has no spend accounts in Production
                Configuration, so it is not trued-up.
              </Alert>
            )}
          </>
        );
      }}
      afterSections={({ record: doc }) => {
        if (!doc) return null;
        const lines = doc.lines || [];
        const docCompany = company || doc.company || '';
        return (
          <Row className="gy-3">
            <Col xs={12}>
              <AccountingTraceCard
                record={doc}
                companyId={docCompany}
                hideWhenEmpty
                className="mb-0"
              />
            </Col>
            <Col xs={12}>
              <TrueUpLinesCard
                lines={lines}
                title={`Plant Cost Centers (${lines.length})`}
                note="Each gap posts on its own cost center: under-absorbed Dr overhead variance / Cr the absorbed account, over-absorbed the reverse, so every plant cost center nets to nil for the period. Click a row to see the spend accounts behind it."
              />
            </Col>
          </Row>
        );
      }}
    />
  );
}
