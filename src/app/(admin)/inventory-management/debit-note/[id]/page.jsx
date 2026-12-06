'use client';

import { Suspense, useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { CrudDetailsPage } from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { debitNoteApi } from '../../qc-inspection/utils/debitNoteApi';
import { DEBIT_NOTE_CONFIG } from '../config/module.config';
import { DEBIT_NOTE_DETAIL_CONFIG } from '../config/detail.config';
import DebitNoteLineItemsTable from '../components/DebitNoteLineItemsTable';

function DebitNoteDetailContent() {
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
        <DebitNoteLineItemsTable
          lineItems={record?.line_items || []}
          canAuditView={Boolean(can?.auditView)}
          canAuditViewModel={Boolean(can?.auditViewModel)}
        />
      )}
    />
  );
}

export default function DebitNoteDetailsPage() {
  return (
    <Suspense
      fallback={
        <LoadingComponent
          subName="Inventory Management"
          title="Debit Note Details"
          message="Loading debit note details…"
        />
      }
    >
      <DebitNoteDetailContent />
    </Suspense>
  );
}
