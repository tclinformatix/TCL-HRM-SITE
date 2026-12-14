'use client';

import { useCallback, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useParams, useSearchParams } from 'next/navigation';
import { AccountingTraceCard, CrudDetailsPage, openPdfPreview, showToast } from '@/core';
import MaterialIssueConsumptionPanel from '@/components/views/MaterialIssueConsumptionPanel';
import { grnApi } from '../utils/grnApi';
import { MANAGE_METERIALS_RECEIVED_CONFIG } from '../config/module.config';
import { GRN_DETAIL_CONFIG } from '../config/detail.config';
import { GrnLineItemsSection } from '../components/GrnLineItemsSection';
import GrnEditHeaderModal from '../modals/GrnEditHeaderModal';

export default function GrnDetailsPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();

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
        requiresReason: true,
        reasonField: 'reversal_reason',
        reasonLabel: 'Reversal Reason',
        reasonPlaceholder: 'Explain why this GRN is being reversed…',
        confirm: {
          title: 'Reverse Materials Received (GRN)',
          message:
            'Reversing an approved GRN creates a mirror inventory reversal and posts reversing accounting entries. Please provide a reason for the audit trail.',
          confirmLabel: 'Reverse GRN',
          variant: 'danger',
        },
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
    [id]
  );

  const customHandlers = useMemo(
    () => ({
      export: () => handleExportPdf(),
    }),
    [handleExportPdf]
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
      afterSections={({ record, can, reload }) => {
        const companyId = record?.company_id || record?.company || urlCompany;
        return (
          <Row className="g-3 mb-3">
            <Col xs={12}>
              <AccountingTraceCard
                companyId={companyId}
                vouchers={
                  record?.journal_entry || record?.journal_doc_no
                    ? [
                        {
                          label: 'GRN Accounting Voucher',
                          entryId: record?.journal_entry,
                          docNo: record?.journal_doc_no,
                          status: record?.journal_entry_status,
                        },
                      ]
                    : []
                }
                hideWhenEmpty={true}
              />
            </Col>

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
                companyId={companyId}
                title="Material Issues (Consumption)"
                emptyText="No stock received on this GRN has been issued yet."
              />
            </Col>
          </Row>
        );
      }}
    />
  );
}
