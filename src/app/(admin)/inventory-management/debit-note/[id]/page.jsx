'use client';

import { useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { AccountingTraceCard, CrudDetailsPage } from '@/core';
import { debitNoteApi } from '../../qc-inspection/utils/debitNoteApi';
import { DEBIT_NOTE_CONFIG } from '../config/module.config';
import { DEBIT_NOTE_DETAIL_CONFIG } from '../config/detail.config';
import DebitNoteLineItemsTable from '../components/DebitNoteLineItemsTable';

export default function DebitNoteDetailsPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();

  const detailConfig = useMemo(() => {
    const company = searchParams.get('company_id') || searchParams.get('company') || '';
    const companyQS = company ? `&company_id=${company}` : '';
    return {
      ...DEBIT_NOTE_DETAIL_CONFIG,
      fallbackUrl: `/inventory-management/qc-inspection?tab=debit-note${companyQS}`,
    };
  }, [searchParams]);

  const actions = useMemo(
    () => [
      {
        key: 'submit',
        visibleWhen: (record) => record?.status === 'DRAFT',
        confirm: {
          title: 'Submit Debit Note',
          message:
            'Submit this Debit Note for approval? This locks the document and starts the signatory workflow.',
          confirmLabel: 'Submit',
          variant: 'success',
          irreversible: false,
        },
      },
      { key: 'history' },
    ],
    []
  );

  return (
    <CrudDetailsPage
      config={DEBIT_NOTE_CONFIG}
      detailConfig={detailConfig}
      api={debitNoteApi}
      recordId={id}
      actions={actions}
      afterSections={({ record, can }) => (
        <>
          <AccountingTraceCard
            companyId={record?.company || ''}
            vouchers={
              record?.journal_entry || record?.journal_doc_no
                ? [
                    {
                      label: 'Debit Note Accounting Voucher',
                      entryId: record?.journal_entry,
                      docNo: record?.journal_doc_no,
                      status: record?.journal_entry_status,
                    },
                  ]
                : []
            }
            hideWhenEmpty={true}
          />
          <DebitNoteLineItemsTable
            lineItems={record?.line_items || []}
            canAuditView={Boolean(can?.auditView)}
            canAuditViewModel={Boolean(can?.auditViewModel)}
          />
        </>
      )}
    />
  );
}
