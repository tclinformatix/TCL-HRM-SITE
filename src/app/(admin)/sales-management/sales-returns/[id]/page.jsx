'use client';

import React, { useCallback, useMemo } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Alert } from 'react-bootstrap';
import {
  AccountingTraceCard,
  AppButton,
  CrudDetailsPage,
  CrudDocumentLinesSection,
  StatusBadge,
  formatAmount,
  handleFormError,
  showToast,
  sumMoney,
} from '@/core';
import { RETURN_STATUSES, labelOf } from '@/components/sales/salesHelpers';
import { salesReturnCrudApi } from '../../_shared/salesO2cApi';
import { SALES_RETURNS_CONFIG } from '../config/module.config';
import { SALES_RETURNS_DETAIL_CONFIG } from '../config/detail.config';

const RETURN_LINE_COLUMNS = [
  {
    key: 'line_no',
    label: '#',
    width: 48,
    render: (val) => <span className="font-monospace text-muted">{val}</span>,
  },
  {
    key: 'item_name',
    label: 'Item',
    render: (_, l) => (
      <div>
        <div className="fw-semibold text-body">{l.item_name}</div>
        <div className="text-muted fs-11">{l.item_sku}</div>
      </div>
    ),
  },
  {
    key: 'delivered_quantity',
    label: 'Delivered',
    align: 'end',
    render: (val) => (
      <span className="font-monospace">{Number(val ?? 0)}</span>
    ),
  },
  {
    key: 'quantity',
    label: 'Returned',
    align: 'end',
    render: (val, l) => (
      <span className="font-monospace">
        {Number(val ?? 0)} {l.uom_symbol || ''}
      </span>
    ),
  },
  {
    key: 'condition',
    label: 'Condition',
    render: (val) => (
      <StatusBadge
        value={val === 'GOOD' ? 'available' : 'quarantine'}
        status_display={val === 'GOOD' ? 'Good' : 'Damaged'}
      />
    ),
  },
  {
    key: 'batch_number',
    label: 'Batch',
    render: (val) => val || '—',
  },
  {
    key: 'unit_cost',
    label: 'Unit Cost',
    align: 'end',
    render: (val) => (
      <span className="font-monospace">{formatAmount(val)}</span>
    ),
  },
  {
    key: 'total_cost',
    label: 'Cost',
    align: 'end',
    render: (val) => (
      <span className="font-monospace fw-semibold">{formatAmount(val)}</span>
    ),
  },
];

export default function SalesReturnDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const company = searchParams.get('company') || '';

  const goTo = useCallback(
    (path, docCompany) => {
      const targetCompany = company || docCompany || '';
      router.push(targetCompany ? `${path}?company=${targetCompany}` : path);
    },
    [company, router]
  );

  const invalidateReturn = useCallback(
    () =>
      queryClient.invalidateQueries({
        queryKey: [SALES_RETURNS_CONFIG.queryKey],
      }),
    [queryClient]
  );

  const handleReceive = useCallback(async () => {
    try {
      const res = await salesReturnCrudApi.postAction(id, 'receive');
      showToast(res?.message || 'Received', 'success');
      await invalidateReturn();
    } catch (err) {
      showToast(err?.message || 'Action failed', 'danger');
      throw err;
    }
  }, [id, invalidateReturn]);

  const runReasonAction = useCallback(
    async (action, values, form) => {
      try {
        const res = await salesReturnCrudApi.postAction(id, action, {
          reason: values?.reason || '',
        });
        showToast(res?.message || 'Done', 'success');
        await invalidateReturn();
      } catch (err) {
        handleFormError(err, form, 'Action failed');
        throw err;
      }
    },
    [id, invalidateReturn]
  );

  const customHandlers = useMemo(
    () => ({
      receive: handleReceive,
      receive_billed: handleReceive,
      cancel: (values, form) => runReasonAction('cancel', values, form),
      reverse: (values, form) => runReasonAction('reverse', values, form),
    }),
    [handleReceive, runReasonAction]
  );

  return (
    <CrudDetailsPage
      config={SALES_RETURNS_CONFIG}
      api={salesReturnCrudApi}
      detailsConfig={SALES_RETURNS_DETAIL_CONFIG}
      recordId={id}
      customHandlers={customHandlers}
      onDeleteSuccess={() => goTo('/sales-management/sales-returns')}
      title={(doc) => (
        <span className="font-monospace">
          {doc?.return_no || 'Sales Return'}
        </span>
      )}
      subtitle={(doc) =>
        doc
          ? `${doc.customer_name} · from ${doc.delivery_no}`
          : 'Sales Management'
      }
      status={(doc) => doc?.status}
      status_display={(doc) => labelOf(RETURN_STATUSES, doc?.status)}
      beforeSections={({ record: doc }) => {
        const note = doc?.credit_note;
        if (!note || note.status !== 'DRAFT') return null;
        return (
          <Alert variant="warning" className="fs-13 mb-3">
            Credit note {note.note_no} is a draft. Review it and submit it for
            approval so the customer is credited.
          </Alert>
        );
      }}
      headerExtra={({ record: doc }) => {
        const note = doc?.credit_note;
        if (!note) return null;
        return (
          <AppButton
            variant="soft-primary"
            size="sm"
            icon="solar:card-recive-broken"
            onClick={() =>
              goTo(`/sales-management/credit-notes/${note.id}`, doc.company)
            }
          >
            <span>Open Credit Note</span>
          </AppButton>
        );
      }}
      afterSections={({ record: doc }) => {
        if (!doc) return null;
        const totalCost = Number(
          doc.total_cost ?? sumMoney(doc.lines || [], 2, (l) => l.total_cost)
        );
        return (
          <>
            <AccountingTraceCard
              title="Return Cost Reversal Trace"
              record={doc}
              companyId={company || doc.company}
              hideWhenEmpty
            />
            <CrudDocumentLinesSection
              mode="modal"
              title="Returned Lines"
              lines={doc.lines || []}
              columns={RETURN_LINE_COLUMNS}
              readOnly={true}
              showSerial={false}
              emptyText="No lines on this return."
              showTotals={true}
              totals={{ subtotal: totalCost, grandTotal: totalCost }}
              totalsProps={{
                rows: [],
                totalLabel: 'Cost Back Into Stock',
              }}
              guideId="sales-returns/detail.lines"
            />
          </>
        );
      }}
    />
  );
}
