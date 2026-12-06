'use client';

import { Suspense, useCallback, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage, useModal, useToast } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import MaterialIssueConsumptionPanel from '@/components/views/MaterialIssueConsumptionPanel';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { grnApi } from '../utils/grnApi';
import { MANAGE_METERIALS_RECEIVED_CONFIG } from '../config/module.config';
import { GRN_DETAIL_CONFIG } from '../config/detail.config';
import { GrnLineItemsSection } from '../components/GrnLineItemsSection';
import GrnEditHeaderModal from '../modals/GrnEditHeaderModal';
import ReverseGrnModal from '../modals/ReverseGrnModal';

function GrnDetailContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const reverseModal = useModal();
  const [reversing, setReversing] = useState(false);

  const urlCompany = searchParams.get('company_id') || searchParams.get('company') || '';

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...GRN_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/inventory-management/manage-meterials-received?${qs}`
        : '/inventory-management/manage-meterials-received',
    };
  }, [searchParams]);

  const actions = useMemo(
    () => [
      {
        key: 'submit',
        visibleWhen: (record) => record?.status === 'DRAFT',
        confirm: {
          title: 'Submit Materials Received',
          message:
            'Submit this Materials Received record for approval? This locks further edits and starts the signatory workflow.',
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

  const handleExportPdf = useCallback(
    (record) => {
      const targetId = record?.id || id;
      if (!targetId) return;
      try {
        openPdfPreview({ source: grnApi.pdfPreviewSource, id: targetId });
        showToast('Materials Received receipt opened in a new tab.', 'success');
      } catch (err) {
        showToast(err?.message || 'Failed to export the receipt to PDF.', 'danger');
      }
    },
    [id, showToast]
  );

  const handleReverseSubmit = useCallback(
    async (record, values, reload) => {
      setReversing(true);
      try {
        const res = await grnApi.reverse(record?.id || id, {
          reversal_reason: values.reversal_reason,
        });
        showToast(res?.message || 'GRN reversed successfully.', 'success');
        reverseModal.hide();
        await reload?.();
      } catch (err) {
        showToast(err?.message || 'Failed to reverse GRN.', 'danger');
      } finally {
        setReversing(false);
      }
    },
    [id, reverseModal, showToast]
  );

  const customHandlers = useMemo(
    () => ({
      reverse: reverseModal.show,
      export: () => handleExportPdf(),
    }),
    [reverseModal.show, handleExportPdf]
  );

  return (
    <CrudDetailsPage
      config={MANAGE_METERIALS_RECEIVED_CONFIG}
      detailConfig={detailConfig}
      api={grnApi}
      recordId={id}
      actions={actions}
      customHandlers={customHandlers}
      EditModal={GrnEditHeaderModal}
      afterSections={({ record, can, reload }) => (
        <Row className="g-3 mb-3">
          <Col xs={12}>
            <GrnLineItemsSection
              grnId={record?.id || id}
              lineItems={record?.line_items || []}
              isDraft={record?.status === 'DRAFT'}
              can={can}
              loadDetails={reload}
            />
          </Col>

          <Col xs={12}>
            <MaterialIssueConsumptionPanel
              fetchFn={grnApi.getMaterialIssues}
              recordId={record?.id}
              companyId={record?.company_id || record?.company || urlCompany}
              title="Material Issues (Consumption)"
              emptyText="No stock received on this GRN has been issued yet."
            />
          </Col>
        </Row>
      )}
      extraModals={({ record, reload }) => (
        <ReverseGrnModal
          show={reverseModal.open}
          onHide={reverseModal.hide}
          onSubmit={(values) => handleReverseSubmit(record, values, reload)}
          submitting={reversing}
          grnNo={record?.grn_no}
        />
      )}
    />
  );
}

export default function GrnDetailsPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Materials Received Details"
          message="Loading materials received details…"
        />
      }
    >
      <GrnDetailContent />
    </Suspense>
  );
}
