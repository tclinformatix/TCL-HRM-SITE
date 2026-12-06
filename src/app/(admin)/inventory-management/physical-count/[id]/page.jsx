'use client';

import { Suspense, useCallback, useMemo, useState } from 'react';
import { Card, CardBody, CardHeader } from 'react-bootstrap';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  IconifyIcon,
  TableView,
  guideAnchor,
  useModal,
  useToast,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import HistoryViewModal from '@/components/modals/HistoryViewModal';
import RecordHistoryModal from '@/components/modals/RecordHistoryModal';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import { physicalCountApi } from '../../stock-adjustment/utils/physicalCountApi';
import { PHYSICAL_COUNT_CONFIG } from '../config/module.config';
import { PHYSICAL_COUNT_DETAIL_CONFIG } from '../config/detail.config';
import { usePhysicalCountLineItemsTable } from '../hooks/usePhysicalCountLineItemsTable';
import PhysicalCountGenerateModal from '../components/PhysicalCountGenerateModal';

function PhysicalCountDetailContent() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const snapshotConfirm = useModal();
  const generateModal = useModal();
  const lineHistoryModal = useModal();
  const lineModelHistoryModal = useModal();

  const [submitting, setSubmitting] = useState(false);
  const [selectedLine, setSelectedLine] = useState(null);

  const detailConfig = useMemo(() => {
    const company = searchParams.get('company') || searchParams.get('company_id') || '';
    const qs = new URLSearchParams();
    if (company) qs.set('company', company);
    qs.set('tab', 'physical-count');
    return {
      ...PHYSICAL_COUNT_DETAIL_CONFIG,
      fallbackUrl: `/inventory-management/stock-adjustment?${qs.toString()}`,
    };
  }, [searchParams]);

  const { columns } = usePhysicalCountLineItemsTable();

  const handleSnapshotConfirm = useCallback(
    async (reload) => {
      setSubmitting(true);
      try {
        await physicalCountApi.takeSnapshot(id);
        showToast('System quantities snapshotted successfully.', 'success');
        snapshotConfirm.hide();
        await reload?.();
      } catch (err) {
        showToast(err?.message || 'Failed to take snapshot.', 'danger');
      } finally {
        setSubmitting(false);
      }
    },
    [id, snapshotConfirm, showToast]
  );

  const handleGenerateAdjustment = useCallback(
    async (record, payload, reload) => {
      setSubmitting(true);
      try {
        const res = await physicalCountApi.generateAdjustment(id, payload);
        showToast(res?.message || 'Stock Adjustment generated successfully.', 'success');
        generateModal.hide();
        const spawnedId = res?.data?.id || res?.id;
        if (spawnedId) {
          router.push(
            `/inventory-management/stock-adjustment/${spawnedId}${
              record?.company ? `?company=${encodeURIComponent(record.company)}` : ''
            }`
          );
        } else {
          await reload?.();
        }
      } catch (err) {
        showToast(err?.message || 'Failed to generate Stock Adjustment.', 'danger');
      } finally {
        setSubmitting(false);
      }
    },
    [id, generateModal, router, showToast]
  );

  const actions = useMemo(() => [{ key: 'history' }], []);

  return (
    <CrudDetailsPage
      config={PHYSICAL_COUNT_CONFIG}
      detailConfig={detailConfig}
      api={physicalCountApi}
      recordId={id}
      actions={actions}
      headerExtra={({ record, can }) => (
        <>
          {record?.status !== 'ADJUSTED' && can?.update && (
            <AppButton
              variant="outline-primary"
              size="sm"
              icon="solar:camera-broken"
              onClick={snapshotConfirm.show}
              disabled={submitting}
            >
              Take Snapshot
            </AppButton>
          )}
          {record?.status === 'COUNTED' && can?.create && (
            <AppButton
              variant="success"
              size="sm"
              icon="solar:document-text-broken"
              onClick={generateModal.show}
              disabled={submitting}
            >
              Generate Adjustment
            </AppButton>
          )}
        </>
      )}
      afterSections={({ record, can }) => {
        const lineItems = record?.line_items || [];
        const lineActions = can?.auditView
          ? [
              {
                key: 'history',
                label: 'View Line History',
                icon: 'solar:history-broken',
                variant: 'soft-secondary',
                onClick: (row) => {
                  setSelectedLine(row);
                  lineHistoryModal.show();
                },
              },
            ]
          : [];

        return (
          <Card className="border mb-3" {...guideAnchor('physical-count/detail.lines')}>
            <CardHeader className="py-2 bg-light border-bottom">
              <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
                <div className="d-flex align-items-center gap-2">
                  <IconifyIcon
                    icon="solar:box-minimalistic-broken"
                    className="text-primary fs-18"
                  />
                  <h6 className="mb-0 fs-13 fw-bold text-dark">Count Line Items</h6>
                  <span className="badge bg-primary-subtle text-primary rounded-pill px-2 py-1 fs-10 fw-semibold align-middle">
                    {lineItems.length} {lineItems.length === 1 ? 'item' : 'items'}
                  </span>
                </div>
                <div className="d-flex align-items-center gap-2 flex-wrap ms-auto">
                  <ModelHistoryButton
                    show={Boolean(can?.auditViewModel)}
                    onClick={lineModelHistoryModal.show}
                  />
                </div>
              </div>
            </CardHeader>
            <CardBody className="p-0">
              <TableView
                data={lineItems}
                columns={columns}
                actions={lineActions}
                loading={false}
                emptyText="No line items found."
                showSerial={false}
              />
            </CardBody>
          </Card>
        );
      }}
      extraModals={({ record, reload }) => (
        <>
          <ActionConfirmModal
            show={snapshotConfirm.open}
            onHide={snapshotConfirm.hide}
            onConfirm={() => handleSnapshotConfirm(reload)}
            actionName="Take Snapshot"
            variant="primary"
            message="Are you sure you want to take a snapshot of system quantities? This will update the system quantity and recalculate variances for all items."
            submitting={submitting}
          />

          <PhysicalCountGenerateModal
            show={generateModal.open}
            onHide={generateModal.hide}
            onSubmit={(payload) => handleGenerateAdjustment(record, payload, reload)}
            companyId={record?.company || ''}
            submitting={submitting}
          />

          <RecordHistoryModal
            show={lineHistoryModal.open}
            onHide={() => {
              lineHistoryModal.hide();
              setSelectedLine(null);
            }}
            fetchData={() => physicalCountApi.getLineHistory(selectedLine?.id)}
            modelName={selectedLine ? `Line Item: ${selectedLine.item_name || ''}` : ''}
          />

          <HistoryViewModal
            show={lineModelHistoryModal.open}
            onHide={lineModelHistoryModal.hide}
            fetchData={physicalCountApi.getLineModelHistory}
            modelName="Physical Count Line Items"
          />
        </>
      )}
    />
  );
}

export default function PhysicalCountDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Physical Count Details"
          message="Loading physical count details…"
        />
      }
    >
      <PhysicalCountDetailContent />
    </Suspense>
  );
}
