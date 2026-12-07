'use client';

import React, { useCallback, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Alert, Badge, Form, Modal } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  showToast,
} from '@/core';
import { PRICE_LISTS_CONFIG } from '../config/module.config';
import { PRICE_LISTS_DETAIL_CONFIG } from '../config/detail.config';
import { priceListApi } from '../utils/priceListApi';
import {
  PRICE_LIST_STATUS_STYLE,
  isPriceListEditable,
  isPriceListLatestApproved,
  todayIso,
} from '../utils/helper';
import PriceListModal from '../modals/PriceListModal';
import {
  PriceListLinesCard,
  PriceListVersionsCard,
} from '../components/detailRenderers';

export default function PriceListDetailPage() {
  const { id } = useParams();
  const router = useRouter();

  const [confirmAction, setConfirmAction] = useState(null);
  const [newVersionCtx, setNewVersionCtx] = useState(null);
  const [newValidFrom, setNewValidFrom] = useState(todayIso);
  const [busy, setBusy] = useState(false);

  const detailTitle = useCallback((rec) => {
    const style = PRICE_LIST_STATUS_STYLE[rec?.status] || {
      bg: 'soft-secondary',
      text: 'text-secondary',
      label: rec?.status || '',
    };
    return (
      <span className="d-inline-flex align-items-center gap-2 flex-wrap">
        <span>{rec?.name || 'Price List'}</span>
        {rec?.code && (
          <Badge bg="soft-primary" className="text-primary font-monospace fs-12">
            {rec.code} · v{rec.version ?? 1}
          </Badge>
        )}
        {rec?.status && (
          <Badge bg={style.bg} className={`${style.text} fs-12 fw-medium`}>
            {style.label}
          </Badge>
        )}
      </span>
    );
  }, []);

  const detailSubtitle = useCallback(
    (rec) =>
      rec?.company_name
        ? `${rec.company_name} · Sales Management`
        : 'Sales Management',
    []
  );

  const handleConfirm = async () => {
    if (!confirmAction) return;
    try {
      setBusy(true);
      await confirmAction.run();
      showToast(confirmAction.successMessage, 'success');
      const reload = confirmAction.reload;
      setConfirmAction(null);
      await reload?.();
    } catch (err) {
      showToast(err?.message || 'Action failed.', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateNewVersion = async (e) => {
    e.preventDefault();
    if (!newVersionCtx) return;
    try {
      setBusy(true);
      const res = await priceListApi.newVersion(
        newVersionCtx.recordId,
        newValidFrom
      );
      const created = res?.data ?? res;
      showToast('New price list version created.', 'success');
      setNewVersionCtx(null);
      if (created?.id) {
        router.push(`/sales-management/price-lists/${created.id}`);
      } else {
        await newVersionCtx.reload?.();
      }
    } catch (err) {
      showToast(err?.message || 'Failed to create new version.', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <CrudDetailsPage
      config={PRICE_LISTS_CONFIG}
      api={priceListApi}
      detailsConfig={PRICE_LISTS_DETAIL_CONFIG}
      recordId={id}
      title={detailTitle}
      subtitle={detailSubtitle}
      EditModal={PriceListModal}
      beforeSections={({ record }) =>
        record?.rejection_reason ? (
          <Alert variant="warning" className="mb-3">
            <strong>Rejection reason:</strong> {record.rejection_reason}
          </Alert>
        ) : null
      }
      headerExtra={({ record, can, reload }) => {
        if (!record) return null;
        const recId = record.id || id;
        const canSubmit = isPriceListEditable(record) && can?.submit;
        const canVersion = isPriceListLatestApproved(record) && can?.create;
        const canArchive =
          String(record.status || '').toUpperCase() === 'APPROVED' &&
          can?.update;

        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            {canSubmit && (
              <AppButton
                variant="primary"
                size="sm"
                icon="solar:arrow-right-up-broken"
                disabled={busy}
                onClick={() =>
                  setConfirmAction({
                    title: 'Submit Price List',
                    message:
                      'Submit this price list for approval? Once submitted, prices cannot be edited directly.',
                    confirmLabel: 'Submit for Approval',
                    variant: 'primary',
                    successMessage: 'Price list submitted for approval.',
                    run: () => priceListApi.submitApproval(recId),
                    reload,
                  })
                }
              >
                <span>Submit for Approval</span>
              </AppButton>
            )}

            {canVersion && (
              <AppButton
                variant="soft-primary"
                size="sm"
                icon="solar:copy-broken"
                disabled={busy}
                onClick={() => {
                  setNewValidFrom(todayIso());
                  setNewVersionCtx({ recordId: recId, reload });
                }}
              >
                <span>New Version</span>
              </AppButton>
            )}

            {canArchive && (
              <AppButton
                variant="soft-secondary"
                size="sm"
                icon="solar:archive-broken"
                disabled={busy}
                onClick={() =>
                  setConfirmAction({
                    title: 'Archive Price List',
                    message:
                      'Supersede this approved price list so it stops applying to new quotes and orders?',
                    confirmLabel: 'Archive',
                    variant: 'warning',
                    successMessage: 'Price list superseded.',
                    run: () => priceListApi.archive(recId),
                    reload,
                  })
                }
              >
                <span>Archive</span>
              </AppButton>
            )}
          </div>
        );
      }}
      afterSections={({ record }) => {
        if (!record) return null;
        return (
          <>
            <PriceListLinesCard lines={record.lines || []} />
            <PriceListVersionsCard
              versions={record.versions || []}
              currentId={record.id || id}
            />
          </>
        );
      }}
      extraModals={() => (
        <>
          <ActionConfirmModal
            show={Boolean(confirmAction)}
            onHide={() => !busy && setConfirmAction(null)}
            onConfirm={handleConfirm}
            title={confirmAction?.title || 'Confirm Action'}
            message={confirmAction?.message || ''}
            confirmLabel={confirmAction?.confirmLabel || 'Confirm'}
            variant={confirmAction?.variant || 'primary'}
            loading={busy}
          />

          <Modal
            show={Boolean(newVersionCtx)}
            onHide={() => !busy && setNewVersionCtx(null)}
            centered
          >
            <Form onSubmit={handleCreateNewVersion}>
              <Modal.Header closeButton>
                <Modal.Title className="fs-16">
                  Create New Price List Version
                </Modal.Title>
              </Modal.Header>
              <Modal.Body>
                <p className="text-muted fs-13">
                  Clones the current item lines into a new draft version while
                  keeping kind, currency, and customer scope locked.
                </p>
                <Form.Group>
                  <Form.Label className="fs-12 fw-semibold">
                    Valid From
                  </Form.Label>
                  <Form.Control
                    type="date"
                    value={newValidFrom}
                    onChange={(e) => setNewValidFrom(e.target.value)}
                    required
                  />
                </Form.Group>
              </Modal.Body>
              <Modal.Footer>
                <AppButton
                  variant="light"
                  onClick={() => setNewVersionCtx(null)}
                  disabled={busy}
                >
                  Cancel
                </AppButton>
                <AppButton type="submit" variant="primary" loading={busy}>
                  Create Draft Version
                </AppButton>
              </Modal.Footer>
            </Form>
          </Modal>
        </>
      )}
    />
  );
}
