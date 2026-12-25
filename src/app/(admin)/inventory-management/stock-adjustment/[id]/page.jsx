'use client';

import { useCallback, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useParams, useSearchParams } from 'next/navigation';
import { AccountingTraceCard, CrudDetailsPage, openPdfPreview, showToast } from '@/core';
import { stockAdjustmentApi } from '../utils/stockAdjustmentApi';
import { STOCK_ADJUSTMENT_CONFIG } from '../config/module.config';
import { STOCK_ADJUSTMENT_DETAIL_CONFIG } from '../config/detail.config';
import StockAdjustmentCreateModal from '../components/StockAdjustmentCreateModal';
import LineItemsTable from '../components/LineItemsTable';

export default function StockAdjustmentDetailsPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();

  const urlCompany = searchParams.get('company_id') || searchParams.get('company') || '';

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...STOCK_ADJUSTMENT_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/inventory-management/stock-adjustment?${qs}&tab=adjustment`
        : '/inventory-management/stock-adjustment?tab=adjustment',
    };
  }, [searchParams]);

  const actions = useMemo(
    () => [
      {
        key: 'submit',
        visibleWhen: (record) => record?.status === 'DRAFT',
        confirm: {
          title: 'Submit Stock Adjustment',
          message:
            'Submit this Stock Adjustment for approval? This locks further edits and starts the signatory workflow.',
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
        reasonPlaceholder: 'Explain why this Stock Adjustment is being reversed…',
        confirm: {
          title: 'Reverse Stock Adjustment',
          message:
            'Reversing an approved Stock Adjustment creates a mirror inventory reversal and posts reversing accounting entries. Please provide a reason for the audit trail.',
          confirmLabel: 'Reverse Adjustment',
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

  const handleExportPdf = useCallback(() => {
    if (!id) return;
    try {
      openPdfPreview({ source: stockAdjustmentApi.pdfPreviewSource, id });
      showToast('Stock adjustment receipt opened in a new tab.', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to export stock adjustment receipt.', 'danger');
    }
  }, [id]);

  const customHandlers = useMemo(
    () => ({
      export: handleExportPdf,
    }),
    [handleExportPdf]
  );

  return (
    <CrudDetailsPage
      config={STOCK_ADJUSTMENT_CONFIG}
      detailConfig={detailConfig}
      api={stockAdjustmentApi}
      recordId={id}
      actions={actions}
      customHandlers={customHandlers}
      EditModal={StockAdjustmentCreateModal}
      afterSections={({ record, can, reload }) => {
        const companyId = record?.company || urlCompany;
        return (
          <Row className="g-3 mb-3">
            <Col xs={12}>
              <AccountingTraceCard
                companyId={companyId}
                vouchers={
                  record?.journal_entry || record?.journal_doc_no || record?.journal_entry_no
                    ? [
                        {
                          label: 'Stock Adjustment Voucher',
                          entryId: record?.journal_entry,
                          docNo: record?.journal_doc_no || record?.journal_entry_no,
                          status: record?.journal_entry_status,
                        },
                      ]
                    : []
                }
                hideWhenEmpty={true}
              />
            </Col>

            <Col xs={12}>
              <LineItemsTable
                isDraft={record?.status === 'DRAFT'}
                canUpdate={Boolean(can?.update)}
                companyId={companyId}
                warehouseId={record?.warehouse || ''}
                adjustmentId={record?.id || ''}
                onRefresh={reload}
                canAuditView={Boolean(can?.auditView)}
                canAuditViewModel={Boolean(can?.auditViewModel)}
              />
            </Col>
          </Row>
        );
      }}
    />
  );
}
