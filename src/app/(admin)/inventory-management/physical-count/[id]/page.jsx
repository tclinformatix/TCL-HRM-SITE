'use client';

import { useCallback, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  CrudDocumentLinesSection,
  HistoryViewModal,
  ModelHistoryButton,
  RecordHistoryModal,
  handleFormError,
  showToast,
  sumMoney,
  useModal,
} from '@/core';
import { physicalCountApi } from '../../stock-adjustment/utils/physicalCountApi';
import { PHYSICAL_COUNT_CONFIG } from '../config/module.config';
import { PHYSICAL_COUNT_DETAIL_CONFIG } from '../config/detail.config';
import { usePhysicalCountLineItemsTable } from '../hooks/usePhysicalCountLineItemsTable';
import PhysicalCountGenerateModal from '../components/PhysicalCountGenerateModal';

export default function PhysicalCountDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();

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
    [id, snapshotConfirm]
  );

  const handleGenerateAdjustment = useCallback(
    async (record, payload, form, reload) => {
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
        handleFormError(err, form, 'Failed to generate Stock Adjustment.');
      } finally {
        setSubmitting(false);
      }
    },
    [id, generateModal, router]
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
        const extraRowActions = can?.auditView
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

        const hasVariance = lineItems.some((l) => l?.variance != null);
        const totals =
          lineItems.length > 0 && hasVariance
            ? {
                subtotal: sumMoney(lineItems, 3, (l) => l?.counted_quantity ?? 0),
                grandTotal: sumMoney(lineItems, 3, (l) => l?.variance ?? 0),
              }
            : null;

        return (
          <CrudDocumentLinesSection
            mode="modal"
            title="Count Line Items"
            titleIcon="solar:box-minimalistic-broken"
            lines={lineItems}
            columns={columns}
            readOnly={true}
            showSerial={false}
            emptyText="No line items found."
            extraRowActions={extraRowActions}
            totals={totals}
            totalsProps={
              totals
                ? {
                    decimals: 3,
                    subtotalLabel: 'Total Counted Qty',
                    totalLabel: 'Net Variance Qty',
                  }
                : null
            }
            headerActions={
              <ModelHistoryButton
                show={Boolean(can?.auditViewModel)}
                onClick={lineModelHistoryModal.show}
              />
            }
            guideId="physical-count/detail.lines"
          />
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
            onSubmit={(payload, form) => handleGenerateAdjustment(record, payload, form, reload)}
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
