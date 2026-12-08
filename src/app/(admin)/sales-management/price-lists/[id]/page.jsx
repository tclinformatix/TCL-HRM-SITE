'use client';

import React, { useCallback, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Alert, Badge, Form } from 'react-bootstrap';
import {
  AppButton,
  AppModal,
  CrudDetailsPage,
  UniversalDatePicker,
  handleFormError,
  readEventValue,
  showToast,
  todayDhaka,
} from '@/core';
import { PRICE_LISTS_CONFIG } from '../config/module.config';
import { PRICE_LISTS_DETAIL_CONFIG } from '../config/detail.config';
import { priceListApi } from '../utils/priceListApi';
import {
  PRICE_LIST_STATUS_STYLE,
  isPriceListLatestApproved,
} from '../utils/helper';
import PriceListModal from '../modals/PriceListModal';
import {
  PriceListLinesCard,
  PriceListVersionsCard,
} from '../components/detailRenderers';

export default function PriceListDetailPage() {
  const { id } = useParams();
  const router = useRouter();

  const [newVersionCtx, setNewVersionCtx] = useState(null);
  const [newValidFrom, setNewValidFrom] = useState(todayDhaka);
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

  const handleCreateNewVersion = async () => {
    if (!newVersionCtx || !newValidFrom) return;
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
      handleFormError(err, null, 'Failed to create new version.');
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
        const canVersion = isPriceListLatestApproved(record) && can?.create;
        if (!canVersion) return null;

        return (
          <AppButton
            variant="soft-primary"
            size="sm"
            icon="solar:copy-broken"
            disabled={busy}
            onClick={() => {
              setNewValidFrom(todayDhaka());
              setNewVersionCtx({ recordId: recId, reload });
            }}
          >
            <span>New Version</span>
          </AppButton>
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
        <AppModal
          show={Boolean(newVersionCtx)}
          onHide={() => !busy && setNewVersionCtx(null)}
          title="Create New Price List Version"
          size="md"
          onSubmit={handleCreateNewVersion}
          submitting={busy}
          submitDisabled={!newValidFrom}
          submitLabel="Create Draft Version"
          cancelLabel="Cancel"
        >
          <p className="text-muted fs-13">
            Clones the current item lines into a new draft version while
            keeping kind, currency, and customer scope locked.
          </p>
          <Form.Group>
            <Form.Label className="fs-12 fw-semibold">
              Valid From <span className="text-danger">*</span>
            </Form.Label>
            <UniversalDatePicker
              type="date"
              value={newValidFrom}
              onChange={(e) => setNewValidFrom(readEventValue(e) || '')}
              required
            />
          </Form.Group>
        </AppModal>
      )}
    />
  );
}
