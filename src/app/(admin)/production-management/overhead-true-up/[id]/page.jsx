'use client';

import React, { useState } from 'react';
import { useParams } from 'next/navigation';
import { Alert, Card, CardBody, Col, Row } from 'react-bootstrap';
import { ActionConfirmModal, AppButton, CrudDetailsPage, showToast } from '@/core';
import { ReasonModal } from '@/components/sales/DocumentParts';
import TrueUpLinesTable from '@/components/production/TrueUpLinesTable';
import { overheadTrueUpApi } from '@/components/production/productionApi';
import {
  ABSORPTION_KINDS,
  TRUE_UP_STATUSES,
  absorptionTone,
  labelOf,
  money,
} from '@/components/production/productionHelpers';
import { OVERHEAD_TRUE_UP_CONFIG } from '../config/module.config';
import {
  OVERHEAD_STEPS,
  OVERHEAD_TRUE_UP_DETAIL_CONFIG,
} from '../config/detail.config';

export default function OverheadTrueUpDetailPage() {
  const { id } = useParams();

  const [step, setStep] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const [busy, setBusy] = useState(false);

  const runStep = async (reload) => {
    setBusy(true);
    try {
      const res = await OVERHEAD_STEPS[step].run(id);
      showToast(res?.message || 'Done', 'success');
      setStep(null);
      await reload?.();
    } catch (err) {
      showToast(err?.message || 'Action failed', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const cancelRun = async ({ reason }, reload) => {
    try {
      const res = await overheadTrueUpApi.postAction(id, 'cancel', { reason });
      showToast(res?.message || 'Cancelled', 'success');
      setCancelling(false);
      await reload?.();
    } catch (err) {
      showToast(err?.message || 'Cancel failed', 'danger');
    }
  };

  return (
    <CrudDetailsPage
      config={OVERHEAD_TRUE_UP_CONFIG}
      api={overheadTrueUpApi}
      detailsConfig={OVERHEAD_TRUE_UP_DETAIL_CONFIG}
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
            value: money(doc.total_actual),
            icon: 'solar:wallet-money-broken',
            variant: 'primary',
          },
          {
            label: 'Absorbed',
            value: money(doc.total_absorbed),
            icon: 'solar:layers-broken',
            variant: 'info',
          },
          {
            label: 'Gap',
            value: money(doc.total_variance),
            sub: tone.label,
            icon: 'solar:scale-broken',
            variant: Number(doc.total_variance) > 0 ? 'danger' : 'success',
          },
          {
            label: 'Awaiting Posting',
            value: money(doc.pending_amount),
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
                The ledger has moved by <strong>{money(drift)}</strong> since
                these figures were computed.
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
      headerExtra={({ record: doc, can }) => {
        if (!doc) return null;
        const buttons = [
          doc.is_editable && can?.update && 'recompute',
          doc.is_editable && can?.submit && 'submit',
        ].filter(Boolean);
        const cancellable =
          ['DRAFT', 'REJECTED', 'POSTED'].includes(doc.status) && can?.cancel;

        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            {cancellable && (
              <AppButton
                variant="soft-danger"
                size="sm"
                icon="solar:close-circle-broken"
                onClick={() => setCancelling(true)}
              >
                <span>Cancel True-up</span>
              </AppButton>
            )}
            {buttons.map((key) => (
              <AppButton
                key={key}
                variant={`soft-${OVERHEAD_STEPS[key].variant}`}
                size="sm"
                icon={OVERHEAD_STEPS[key].icon}
                onClick={() => setStep(key)}
              >
                <span>{OVERHEAD_STEPS[key].label}</span>
              </AppButton>
            ))}
          </div>
        );
      }}
      afterSections={({ record: doc, reload }) => {
        if (!doc) return null;
        const lines = doc.lines || [];
        return (
          <>
            <Row className="gy-3">
              <Col xs={12}>
                <Card className="border-0 shadow-sm">
                  <CardBody className="p-3">
                    <h6 className="fw-bold mb-2">
                      Plant Cost Centers ({lines.length})
                    </h6>
                    <TrueUpLinesTable lines={lines} />
                    <div className="text-muted fs-12 mt-2">
                      Each gap posts on its own cost center: under-absorbed Dr
                      overhead variance / Cr the absorbed account, over-absorbed
                      the reverse, so every plant cost center nets to nil for
                      the period. Click a row to see the spend accounts behind
                      it.
                    </div>
                  </CardBody>
                </Card>
              </Col>
            </Row>

            <ActionConfirmModal
              show={Boolean(step)}
              onHide={() => setStep(null)}
              onConfirm={() => runStep(reload)}
              actionName={step ? OVERHEAD_STEPS[step].label : ''}
              variant={step ? OVERHEAD_STEPS[step].variant : 'primary'}
              icon={step ? OVERHEAD_STEPS[step].icon : undefined}
              message={step ? OVERHEAD_STEPS[step].message : ''}
              itemName={doc.run_no}
              submitting={busy}
            />
            <ReasonModal
              show={cancelling}
              onHide={() => setCancelling(false)}
              onSubmit={(vals) => cancelRun(vals, reload)}
              title="Cancel True-up"
              message={
                doc.status === 'POSTED'
                  ? 'The posted voucher is reversed and the period can be trued-up again.'
                  : 'The draft is set aside; the period can be trued-up again.'
              }
              submitLabel="Cancel It"
              variant="danger"
            />
          </>
        );
      }}
    />
  );
}
