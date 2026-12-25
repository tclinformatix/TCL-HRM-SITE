'use client';

import { useCallback, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useParams, useSearchParams } from 'next/navigation';
import { AccountingTraceCard, CrudDetailsPage, openPdfPreview, showToast } from '@/core';
import { stockTransferApi } from '../utils/stockTransferApi';
import { STOCK_TRANSFER_CONFIG } from '../config/module.config';
import { STOCK_TRANSFER_DETAIL_CONFIG } from '../config/detail.config';
import StockTransferCreateModal from '../components/StockTransferCreateModal';
import LineItemsTable from '../components/LineItemsTable';

export default function StockTransferDetailsPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();

  const urlCompany = searchParams.get('company_id') || searchParams.get('company') || '';

  const detailConfig = useMemo(() => {
    const qs = searchParams.toString();
    return {
      ...STOCK_TRANSFER_DETAIL_CONFIG,
      fallbackUrl: qs
        ? `/inventory-management/stock-transfer?${qs}`
        : '/inventory-management/stock-transfer',
    };
  }, [searchParams]);

  const actions = useMemo(
    () => [
      {
        key: 'submit',
        visibleWhen: (record) => record?.status === 'DRAFT',
        confirm: {
          title: 'Submit Stock Transfer',
          message:
            'Submit this Stock Transfer for approval? This locks further edits and starts the signatory workflow.',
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
        label: 'Transfer Note PDF',
        icon: 'solar:file-download-broken',
      },
      {
        key: 'reverse',
        visibleWhen: (record) => record?.status === 'APPROVED' && !record?.is_reversed,
        requiresReason: true,
        reasonField: 'reversal_reason',
        reasonLabel: 'Reversal Reason',
        reasonPlaceholder: 'Explain why this Stock Transfer is being reversed…',
        confirm: {
          title: 'Reverse Stock Transfer',
          message:
            'Reversing an approved Stock Transfer restores stock back to the source warehouse and posts reversing accounting entries. Please provide a reason for the audit trail.',
          confirmLabel: 'Reverse Transfer',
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
      openPdfPreview({ source: stockTransferApi.pdfPreviewSource, id });
      showToast('Stock transfer note opened in a new tab.', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to export the stock transfer note.', 'danger');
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
      config={STOCK_TRANSFER_CONFIG}
      detailConfig={detailConfig}
      api={stockTransferApi}
      recordId={id}
      actions={actions}
      customHandlers={customHandlers}
      EditModal={StockTransferCreateModal}
      afterSections={({ record, can, reload }) => {
        const companyId = record?.company || urlCompany;
        return (
          <Row className="g-3 mb-3">
            <Col xs={12}>
              <AccountingTraceCard
                companyId={companyId}
                vouchers={
                  record?.journal_entry || record?.journal_doc_no
                    ? [
                        {
                          label: 'Stock Transfer Voucher',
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
              <LineItemsTable
                isDraft={record?.status === 'DRAFT'}
                canUpdate={Boolean(can?.update)}
                companyId={companyId}
                sourceWarehouseId={record?.source_warehouse || ''}
                destinationWarehouseId={record?.destination_warehouse || ''}
                requisitionId={record?.requisition || ''}
                transferId={record?.id || ''}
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
