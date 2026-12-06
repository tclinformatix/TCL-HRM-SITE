'use client';

import { Suspense, useCallback, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage, useModal, useToast } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { materialIssueApi } from '../utils/materialIssueApi';
import { MATERIAL_ISSUE_CONFIG } from '../config/module.config';
import { MATERIAL_ISSUE_DETAIL_CONFIG } from '../config/detail.config';
import MaterialIssueEditHeaderModal from '../components/MaterialIssueEditHeaderModal';
import ReverseMaterialIssueModal from '../components/ReverseMaterialIssueModal';
import LineItemsTable from '../components/LineItemsTable';

function MaterialIssueDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const reverseModal = useModal();
  const [reversing, setReversing] = useState(false);

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...MATERIAL_ISSUE_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/inventory-management/material-issue?${qs}`
        : '/inventory-management/material-issue',
    };
  }, [searchParams]);

  const actions = useMemo(
    () => [
      {
        key: 'submit',
        visibleWhen: (record) => record?.status === 'DRAFT',
        confirm: {
          title: 'Submit Material Issue',
          message:
            'Submit this Material Issue for approval? This locks further edits and starts the signatory workflow.',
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
        key: 'export',
        label: 'Receipt PDF',
        icon: 'solar:file-download-broken',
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

  const handleExportPdf = useCallback(() => {
    if (!id) return;
    try {
      openPdfPreview({ source: materialIssueApi.pdfPreviewSource, id });
      showToast('Material Issue receipt opened in a new tab.', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to export material issue receipt to PDF.', 'danger');
    }
  }, [id, showToast]);

  const handleReverseSubmit = useCallback(
    async (record, values, reload) => {
      setReversing(true);
      try {
        const res = await materialIssueApi.reverse(record?.id || id, {
          reversal_reason: values.reversal_reason,
        });
        showToast(res?.message || 'Material Issue reversed successfully.', 'success');
        reverseModal.hide();
        await reload?.();
      } catch (err) {
        showToast(err?.message || 'Failed to reverse Material Issue.', 'danger');
      } finally {
        setReversing(false);
      }
    },
    [id, reverseModal, showToast]
  );

  const customHandlers = useMemo(
    () => ({
      reverse: reverseModal.show,
      export: handleExportPdf,
    }),
    [reverseModal.show, handleExportPdf]
  );

  return (
    <CrudDetailsPage
      config={MATERIAL_ISSUE_CONFIG}
      detailConfig={detailConfig}
      api={materialIssueApi}
      recordId={id}
      actions={actions}
      customHandlers={customHandlers}
      EditModal={MaterialIssueEditHeaderModal}
      afterSections={({ record, can }) => (
        <LineItemsTable
          isDraft={record?.status === 'DRAFT'}
          canUpdate={Boolean(can?.update)}
          companyId={record?.company || ''}
          projectCode={record?.project || ''}
          requisitionId={record?.requisition || ''}
          sourceGrnId={record?.source_grn || ''}
          warehouseId={record?.warehouse || ''}
          issueId={record?.id || ''}
          canAuditView={Boolean(can?.auditView)}
          canAuditViewModel={Boolean(can?.auditViewModel)}
        />
      )}
      extraModals={({ record, reload }) => (
        <ReverseMaterialIssueModal
          show={reverseModal.open}
          onHide={reverseModal.hide}
          onSubmit={(values) => handleReverseSubmit(record, values, reload)}
          submitting={reversing}
          issueNo={record?.issue_no}
        />
      )}
    />
  );
}

export default function MaterialIssueDetailsPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Material Issue Details"
          message="Loading material issue details…"
        />
      }
    >
      <MaterialIssueDetailContent />
    </Suspense>
  );
}
