'use client';

import { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { useForm } from 'react-hook-form';
import {
  CrudDetailsPage,
  CrudModal,
  RHFTextarea,
  useModal,
  useToast,
  zodResolver,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { openingStockApi } from '../utils/opening-stockApi';
import { OPENING_STOCK_CONFIG } from '../config/module.config';
import { OPENING_STOCK_DETAIL_CONFIG } from '../config/detail.config';
import { OPENING_STOCK_REVERSE_SCHEMA } from '../config/form.config';
import OpeningStockCreateModal from '../components/OpeningStockCreateModal';
import LineItemsTable from '../components/LineItemsTable';

function ReverseOpeningStockModal({ show, onHide, onSubmit, submitting, openingNo }) {
  const form = useForm({
    resolver: zodResolver(OPENING_STOCK_REVERSE_SCHEMA),
    defaultValues: { reversal_reason: '' },
  });

  useEffect(() => {
    if (show) {
      form.reset({ reversal_reason: '' });
    }
  }, [show, form]);

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && onHide?.()}
      title={`Reverse Opening Stock${openingNo ? ` (${openingNo})` : ''}`}
      size="md"
      form={form}
      onSubmit={onSubmit}
      submitting={submitting}
      submitLabel="Reverse Entry"
      submitVariant="danger"
      submitIcon="solar:restart-broken"
    >
      <p className="text-muted small mb-3">
        Reversing an approved Opening Stock entry creates counter-entries in inventory and the
        general ledger. Please provide a reason for the audit trail.
      </p>
      <RHFTextarea
        name="reversal_reason"
        label="Reversal Reason"
        required
        rows={3}
        placeholder="Explain why this opening stock entry is being reversed…"
      />
    </CrudModal>
  );
}

function OpeningStockDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const reverseModal = useModal();
  const [reversing, setReversing] = useState(false);

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...OPENING_STOCK_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/inventory-management/opening-stock?${qs}`
        : '/inventory-management/opening-stock',
    };
  }, [searchParams]);

  const actions = useMemo(
    () => [
      {
        key: 'submit',
        visibleWhen: (record) => record?.status === 'DRAFT',
        confirm: {
          title: 'Submit Opening Stock',
          message:
            'Submit this Opening Stock entry for approval? This locks further edits and starts the signatory workflow.',
          confirmLabel: 'Submit',
          variant: 'success',
          irreversible: false,
        },
      },
      {
        key: 'edit',
        visibleWhen: (record) => record?.status === 'DRAFT',
      },
      {
        key: 'reverse',
        visibleWhen: (record) => record?.status === 'APPROVED' && !record?.is_reversed,
      },
      {
        key: 'delete',
        visibleWhen: (record) => record?.status === 'DRAFT',
      },
      { key: 'history' },
    ],
    []
  );

  const customHandlers = useMemo(
    () => ({
      reverse: reverseModal.show,
    }),
    [reverseModal.show]
  );

  const handleReverseSubmit = useCallback(
    async (record, values, reload) => {
      setReversing(true);
      try {
        const res = await openingStockApi.reverse(record?.id || id, {
          reversal_reason: values.reversal_reason,
        });
        showToast(res?.message || 'Opening Stock entry reversed.', 'success');
        reverseModal.hide();
        await reload?.();
      } catch (err) {
        showToast(err?.message || 'Failed to reverse Opening Stock entry.', 'danger');
      } finally {
        setReversing(false);
      }
    },
    [id, reverseModal, showToast]
  );

  return (
    <CrudDetailsPage
      config={OPENING_STOCK_CONFIG}
      detailConfig={detailConfig}
      api={openingStockApi}
      recordId={id}
      actions={actions}
      customHandlers={customHandlers}
      EditModal={OpeningStockCreateModal}
      afterSections={({ record, can }) => (
        <LineItemsTable
          isDraft={record?.status === 'DRAFT'}
          canUpdate={Boolean(can?.update)}
          canAuditView={Boolean(can?.auditView)}
          canAuditViewModel={Boolean(can?.auditViewModel)}
          companyId={record?.company || ''}
          warehouseId={record?.warehouse || ''}
          openingStockId={record?.id || ''}
        />
      )}
      extraModals={({ record, reload }) => (
        <ReverseOpeningStockModal
          show={reverseModal.open}
          onHide={reverseModal.hide}
          onSubmit={(values) => handleReverseSubmit(record, values, reload)}
          submitting={reversing}
          openingNo={record?.opening_no}
        />
      )}
    />
  );
}

export default function OpeningStockDetailPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Opening Stock Details"
          message="Loading opening stock details…"
        />
      }
    >
      <OpeningStockDetailContent />
    </Suspense>
  );
}
