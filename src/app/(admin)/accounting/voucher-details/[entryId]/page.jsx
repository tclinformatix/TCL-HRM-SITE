'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import {
  AppButton,
  CrudDetailsPage,
  downloadBlob,
  openPdfPreview,
  showToast,
  subMoney,
  sumMoney,
  todayDhaka,
  useModal,
} from '@/core';
import { VOUCHER_MANAGEMENT_CONFIG } from '../../voucher-management/config/module.config';
import { voucherApi } from '../../voucher-management/utils/voucherApi';
import JournalDetailsTab from './component/JournalDetailsTab';
import ReviseVoucherModal from './component/ReviseVoucherModal';

const isRecordBalanced = (record) => {
  const lines = Array.isArray(record?.lines) ? record.lines : [];
  if (!lines.length) return false;
  const debit = sumMoney(lines, 2, (l) => l?.debit || 0);
  const credit = sumMoney(lines, 2, (l) => l?.credit || 0);
  return Math.abs(subMoney(debit, credit, 2)) < 0.005;
};

export default function JournalDetailsPage() {
  const { entryId } = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const companyId = searchParams.get('comp') || searchParams.get('company') || null;

  const [editingEntry, setEditingEntry] = useState(false);
  const [savingEntry, setSavingEntry] = useState(false);
  const [liveBalanced, setLiveBalanced] = useState(null);
  const reviseModal = useModal();

  const showAlert = useCallback((message, type = 'success') => {
    showToast(message, type);
  }, []);

  const fallbackUrl = useMemo(() => {
    const from = searchParams.get('from');
    const issueId = searchParams.get('issueId');
    const company = searchParams.get('company') || '';
    if ((from === 'material-issue' || issueId) && issueId) {
      return `/inventory-management/material-issue/${issueId}?company=${company}`;
    }
    return '/accounting/voucher-management';
  }, [searchParams]);

  const detailConfig = useMemo(
    () => ({
      title: (record) => record?.doc_no || 'DRAFT',
      subtitle: (record) =>
        record?.journal_name
          ? `${record.journal_name}${record.journal_code ? ` (${record.journal_code})` : ''}`
          : 'Voucher Details',
      fallbackUrl,
      guideId: 'voucher-management/detail',
    }),
    [fallbackUrl]
  );

  const handleExportPdf = useCallback(() => {
    if (!entryId) return;
    try {
      openPdfPreview({ source: voucherApi.pdfPreviewSource, id: entryId });
      showToast('Voucher report opened in a new tab.', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to export voucher PDF.', 'danger');
    }
  }, [entryId]);

  const handleExportExcel = useCallback(async () => {
    if (!entryId) return;
    try {
      const blob = await voucherApi.exportExcel(entryId);
      downloadBlob(blob, `voucher-${entryId}.xlsx`);
    } catch (err) {
      showToast(err?.message || 'Failed to export voucher Excel.', 'danger');
    }
  }, [entryId]);

  const actions = useMemo(
    () => [
      {
        key: 'submit',
        visibleWhen: (record) => {
          const balanced = liveBalanced !== null ? liveBalanced : isRecordBalanced(record);
          return record?.status === 'DRAFT' && balanced && (record?.can_submit ?? true);
        },
        confirm: {
          title: 'Submit Voucher',
          message:
            'Submit this voucher for approval? Ensure all debit and credit lines are complete and balanced.',
          confirmLabel: 'Submit',
          variant: 'success',
          irreversible: false,
        },
      },
      {
        key: 'resubmit',
        visibleWhen: (record) => {
          const balanced = liveBalanced !== null ? liveBalanced : isRecordBalanced(record);
          const isRejected = String(record?.status || '').toUpperCase() === 'REJECTED';
          return (Boolean(record?.can_resubmit) || isRejected) && balanced;
        },
        confirm: {
          title: 'Resubmit Voucher',
          message: 'Resubmit this voucher for approval?',
          confirmLabel: 'Resubmit',
          variant: 'success',
          irreversible: false,
        },
      },
      {
        key: 'export',
        label: 'Voucher PDF',
        icon: 'solar:file-text-broken',
      },
      {
        key: 'excel_export',
        label: 'Export Excel',
        icon: 'solar:file-download-broken',
      },
      {
        key: 'reverse',
        permission: null,
        visibleWhen: (record, { can }) => {
          const isPosted = ['POSTED', 'APPROVED'].includes(
            String(record?.status || '').toUpperCase()
          );
          const canReverse = Boolean(can?.override ?? can?.reverse ?? can?.update);
          return isPosted && canReverse;
        },
        requiresReason: true,
        reasonField: 'reason',
        reasonLabel: 'Reversal Reason',
        reasonPlaceholder: 'Explain why this voucher is being reversed…',
        promptFields: [
          {
            name: 'reversal_date',
            label: 'Reversal Date',
            type: 'date',
            required: true,
            defaultValue: todayDhaka(),
            col: 12,
          },
        ],
        confirm: {
          title: 'Reverse Voucher',
          message:
            'Reversing a posted voucher creates an offsetting journal entry on the selected date. Provide a reversal date and reason for the audit trail.',
          confirmLabel: 'Reverse Voucher',
          variant: 'danger',
        },
      },
      {
        key: 'archive',
        permission: null,
        visibleWhen: (record, { can }) =>
          ['DRAFT', 'REJECTED'].includes(String(record?.status || '').toUpperCase()) &&
          Boolean(can?.update || can?.delete),
        requiresReason: true,
        reasonField: 'reason',
        reasonLabel: 'Archive Reason',
        reasonPlaceholder: 'Why is this voucher being archived?',
        confirm: {
          title: 'Archive Voucher',
          message: 'Archive this voucher? Archived vouchers become permanently read-only.',
          confirmLabel: 'Archive',
          variant: 'warning',
        },
      },
      {
        key: 'delete',
        visibleWhen: (record) => record?.status === 'DRAFT',
      },
      { key: 'history' },
    ],
    [liveBalanced]
  );

  const customHandlers = useMemo(
    () => ({
      export: handleExportPdf,
      excel_export: handleExportExcel,
    }),
    [handleExportPdf, handleExportExcel]
  );

  const entryFormId = `voucher-entry-form-${entryId}`;
  const handleSubmitEntryEdit = () => {
    document.getElementById(entryFormId)?.requestSubmit();
  };

  return (
    <CrudDetailsPage
      config={VOUCHER_MANAGEMENT_CONFIG}
      detailConfig={detailConfig}
      api={voucherApi}
      recordId={entryId}
      actions={actions}
      customHandlers={customHandlers}
      onDeleteSuccess={() => router.replace(fallbackUrl)}
      headerExtra={({ record, can }) => {
        const isDraft = record?.status === 'DRAFT';
        if (editingEntry) {
          return (
            <>
              <AppButton
                variant="light"
                size="sm"
                onClick={() => setEditingEntry(false)}
                disabled={savingEntry}
              >
                Cancel
              </AppButton>
              <AppButton
                variant="primary"
                size="sm"
                icon="solar:diskette-broken"
                onClick={handleSubmitEntryEdit}
                loading={savingEntry}
              >
                Save Header
              </AppButton>
            </>
          );
        }
        return (
          <>
            {can?.update && isDraft && (
              <AppButton
                variant="soft-warning"
                size="sm"
                icon="solar:pen-2-broken"
                onClick={() => setEditingEntry(true)}
              >
                Edit
              </AppButton>
            )}
            {record?.can_revise && (
              <AppButton
                variant="soft-warning"
                size="sm"
                icon="solar:pen-new-square-broken"
                onClick={reviseModal.show}
              >
                Revise
              </AppButton>
            )}
          </>
        );
      }}
      afterSections={({ record, can, reload }) => {
        const resolvedCan = {
          ...can,
          reverse: can?.override ?? can?.reverse ?? can?.update,
          bulkUpload: can?.bulkUpload ?? can?.bulk_upload,
        };
        return (
          <JournalDetailsTab
            entry={record}
            can={resolvedCan}
            entryId={entryId}
            compId={companyId}
            reload={reload}
            showAlert={showAlert}
            editingEntry={editingEntry}
            setEditingEntry={setEditingEntry}
            setSavingEntry={setSavingEntry}
            entryFormId={entryFormId}
            onBalancedChange={setLiveBalanced}
          />
        );
      }}
      extraModals={({ record, reload }) =>
        record?.can_revise ? (
          <ReviseVoucherModal
            show={reviseModal.open}
            onHide={reviseModal.hide}
            entry={record}
            compId={companyId}
            onRevised={reload}
            showAlert={showAlert}
          />
        ) : null
      }
    />
  );
}
