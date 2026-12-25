'use client';

import { useMemo } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { AccountingTraceCard, CrudDetailsPage } from '@/core';
import { openingStockApi } from '../utils/opening-stockApi';
import { OPENING_STOCK_CONFIG } from '../config/module.config';
import { OPENING_STOCK_DETAIL_CONFIG } from '../config/detail.config';
import OpeningStockCreateModal from '../components/OpeningStockCreateModal';
import LineItemsTable from '../components/LineItemsTable';

export default function OpeningStockDetailPage() {
  const { id } = useParams();
  const searchParams = useSearchParams();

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
        requiresReason: true,
        reasonField: 'reversal_reason',
        reasonLabel: 'Reversal Reason',
        reasonPlaceholder: 'Explain why this opening stock entry is being reversed…',
        confirm: {
          title: 'Reverse Opening Stock',
          message:
            'Reversing an approved Opening Stock entry creates counter-entries in inventory and the general ledger. Please provide a reason for the audit trail.',
          confirmLabel: 'Reverse Entry',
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

  return (
    <CrudDetailsPage
      config={OPENING_STOCK_CONFIG}
      detailConfig={detailConfig}
      api={openingStockApi}
      recordId={id}
      actions={actions}
      EditModal={OpeningStockCreateModal}
      afterSections={({ record, can, reload }) => (
        <>
          <AccountingTraceCard
            record={record}
            companyId={record?.company || ''}
            hideWhenEmpty={true}
          />
          <LineItemsTable
            isDraft={record?.status === 'DRAFT'}
            canUpdate={Boolean(can?.update)}
            canAuditView={Boolean(can?.auditView)}
            canAuditViewModel={Boolean(can?.auditViewModel)}
            companyId={record?.company || ''}
            warehouseId={record?.warehouse || ''}
            openingStockId={record?.id || ''}
            onLinesChange={reload}
          />
        </>
      )}
    />
  );
}
