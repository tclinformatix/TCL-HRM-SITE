'use client';

import { useCallback, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useParams, useSearchParams } from 'next/navigation';
import { AccountingTraceCard, CrudDetailsPage, openPdfPreview, showToast } from '@/core';
import { materialIssueApi } from '../utils/materialIssueApi';
import { MATERIAL_ISSUE_CONFIG } from '../config/module.config';
import { MATERIAL_ISSUE_DETAIL_CONFIG } from '../config/detail.config';
import MaterialIssueEditHeaderModal from '../components/MaterialIssueEditHeaderModal';
import LineItemsTable from '../components/LineItemsTable';

export default function MaterialIssueDetailsPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();

  const urlCompany = searchParams.get('company_id') || searchParams.get('company') || '';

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
        requiresReason: true,
        reasonField: 'reversal_reason',
        reasonLabel: 'Reversal Reason',
        reasonPlaceholder: 'Explain why this Material Issue is being reversed…',
        confirm: {
          title: 'Reverse Material Issue',
          message:
            'Reversing an approved Material Issue restores stock back to the warehouse and posts reversing accounting entries. Please provide a reason for the audit trail.',
          confirmLabel: 'Reverse Issue',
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
      openPdfPreview({ source: materialIssueApi.pdfPreviewSource, id });
      showToast('Material Issue receipt opened in a new tab.', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to export material issue receipt to PDF.', 'danger');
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
      config={MATERIAL_ISSUE_CONFIG}
      detailConfig={detailConfig}
      api={materialIssueApi}
      recordId={id}
      actions={actions}
      customHandlers={customHandlers}
      EditModal={MaterialIssueEditHeaderModal}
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
                          label: 'Material Issue Voucher',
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
                projectCode={record?.project || ''}
                requisitionId={record?.requisition || ''}
                sourceGrnId={record?.source_grn || ''}
                warehouseId={record?.warehouse || ''}
                issueId={record?.id || ''}
                canAuditView={Boolean(can?.auditView)}
                canAuditViewModel={Boolean(can?.auditViewModel)}
                onLinesChange={reload}
              />
            </Col>
          </Row>
        );
      }}
    />
  );
}
