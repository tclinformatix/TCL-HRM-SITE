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
  CrudTabs,
  DocumentAttachmentsSection,
  FEATURE_KEYS,
  PERMISSIONS,
  formatAmount,
  handleFormError,
  openPdfPreview,
  showToast,
  sumMoney,
  useFeaturePermissions,
  useModal,
} from '@/core';
import { PDF_SOURCES } from '@/components/sales/salesHelpers';
import { deliveryCrudApi, salesInvoiceCrudApi } from '../../_shared/salesO2cApi';
import NewSalesReturnModal from '../../sales-returns/modals/NewSalesReturnModal';
import { DELIVERIES_CONFIG } from '../config/module.config';
import {
  DELIVERIES_DETAIL_CONFIG,
  DELIVERY_REASONS,
} from '../config/detail.config';
import {
  EditDeliveryModal,
  MarkDeliveredModal,
  UploadPodModal,
} from '../modals/DeliveryModals';

export default function DeliveryDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const company = searchParams.get('company') || '';

  const { can: canInvoice } = useFeaturePermissions(
    FEATURE_KEYS.SALES_INVOICES,
    [PERMISSIONS.CREATE]
  );
  const { can: canReturn } = useFeaturePermissions(
    FEATURE_KEYS.SALES_RETURNS,
    [PERMISSIONS.CREATE]
  );

  const deliveredModal = useModal();
  const uploadModal = useModal();
  const returnModal = useModal();

  const goTo = useCallback(
    (path, docCompany) => {
      const targetCompany = company || docCompany || '';
      router.push(targetCompany ? `${path}?company=${targetCompany}` : path);
    },
    [company, router]
  );

  const invalidateDelivery = useCallback(
    () =>
      queryClient.invalidateQueries({
        queryKey: [DELIVERIES_CONFIG.queryKey],
      }),
    [queryClient]
  );

  const handleDispatch = useCallback(async () => {
    try {
      const res = await deliveryCrudApi.postAction(id, 'dispatch');
      showToast(res?.message || 'Dispatched', 'success');
      await invalidateDelivery();
    } catch (err) {
      showToast(err?.message || 'Could not dispatch', 'danger');
      throw err;
    }
  }, [id, invalidateDelivery]);

  const runReasonAction = useCallback(
    async (key, values, form) => {
      try {
        const res = await deliveryCrudApi.postAction(
          id,
          DELIVERY_REASONS[key].path,
          { reason: values?.reason || '' }
        );
        showToast(res?.message || 'Done', 'success');
        await invalidateDelivery();
      } catch (err) {
        handleFormError(err, form, 'Action failed');
        throw err;
      }
    },
    [id, invalidateDelivery]
  );

  const customHandlers = useMemo(
    () => ({
      export: () => {
        try {
          openPdfPreview({ source: PDF_SOURCES.challan, id });
        } catch (err) {
          showToast(err?.message || 'Could not open the PDF.', 'danger');
        }
      },
      dispatch: handleDispatch,
      dispatch_internal: handleDispatch,
      cancel: (values, form) => runReasonAction('cancel', values, form),
      reverse: (values, form) => runReasonAction('reverse', values, form),
    }),
    [id, handleDispatch, runReasonAction]
  );

  const handleInvoice = async (docCompany) => {
    try {
      const res = await salesInvoiceCrudApi.fromDeliveries({ deliveries: [id] });
      showToast(res?.message || 'Invoice created', 'success');
      goTo(`/sales-management/sales-invoices/${res.data.id}`, docCompany);
    } catch (err) {
      showToast(err?.message || 'Could not create the invoice', 'danger');
    }
  };

  return (
    <CrudDetailsPage
      config={DELIVERIES_CONFIG}
      api={deliveryCrudApi}
      detailsConfig={DELIVERIES_DETAIL_CONFIG}
      recordId={id}
      customHandlers={customHandlers}
      title={(doc) => (
        <span className="font-monospace">{doc?.delivery_no || 'Delivery'}</span>
      )}
      subtitle={(doc) => {
        if (!doc) return 'Sales Management';
        const internal = doc.order_type === 'INTERNAL_PROJECT';
        return `${doc.customer_name} · SO ${doc.order_no}${internal ? ' · own project supply' : ''}`;
      }}
      status={(doc) => doc?.status}
      status_display={(doc) => doc?.status_display}
      EditModal={EditDeliveryModal}
      beforeSections={({ record: doc }) => {
        if (!doc) return null;
        const internal = doc.order_type === 'INTERNAL_PROJECT';
        const shipped = ['DISPATCHED', 'DELIVERED'].includes(doc.status);
        if (!internal || !shipped) return null;
        return (
          <Alert variant="info" className="fs-13 mb-3">
            Supplied to our own project at cost through material issue{' '}
            <strong className="font-monospace">{doc.material_issue_no}</strong>.
            The transfer value of {formatAmount(doc.memo_transfer_value)} is a
            memo for the plant&apos;s results and is never posted; against the
            cost of {formatAmount(doc.cogs_amount)} it leaves the plant a memo
            margin of <strong>{formatAmount(doc.memo_margin)}</strong>.
          </Alert>
        );
      }}
      headerExtra={({ record: doc, can }) => {
        if (!doc) return null;
        const status = doc.status;
        const internal = doc.order_type === 'INTERNAL_PROJECT';
        const shipped = ['DISPATCHED', 'DELIVERED'].includes(status);

        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            {!['CANCELLED', 'REVERSED'].includes(status) && can?.update && (
              <AppButton
                variant="soft-info"
                size="sm"
                icon="solar:upload-broken"
                onClick={uploadModal.show}
              >
                <span>Upload POD</span>
              </AppButton>
            )}
            {shipped &&
              !internal &&
              doc.invoice_status !== 'INVOICED' &&
              canReturn?.create && (
                <AppButton
                  variant="soft-warning"
                  size="sm"
                  icon="solar:undo-left-round-broken"
                  onClick={returnModal.show}
                >
                  <span>Return Goods</span>
                </AppButton>
              )}
            {shipped &&
              !internal &&
              doc.invoice_status !== 'INVOICED' &&
              canInvoice?.create && (
                <AppButton
                  variant="soft-primary"
                  size="sm"
                  icon="solar:bill-list-broken"
                  onClick={() => handleInvoice(doc.company)}
                >
                  <span>Create Invoice</span>
                </AppButton>
              )}
            {status === 'DISPATCHED' && can?.dispatch && (
              <AppButton
                variant="soft-success"
                size="sm"
                icon="solar:check-read-broken"
                onClick={deliveredModal.show}
              >
                <span>Mark Delivered</span>
              </AppButton>
            )}
          </div>
        );
      }}
      afterSections={({ record: doc, can, reload }) => {
        if (!doc) return null;
        const internal = doc.order_type === 'INTERNAL_PROJECT';
        const shipped = ['DISPATCHED', 'DELIVERED'].includes(doc.status);
        const canModifyPod = Boolean(
          can?.update && !['CANCELLED', 'REVERSED'].includes(doc.status)
        );
        const totalCost = Number(
          doc.cogs_amount ??
            sumMoney(doc.lines || [], 2, (l) => l.total_cost)
        );

        const deliveryLineColumns = [
          {
            key: 'line_no',
            label: '#',
            width: 48,
            render: (val) => (
              <span className="font-monospace text-muted">{val}</span>
            ),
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
            key: 'ordered_quantity',
            label: 'Ordered',
            align: 'end',
            render: (val, l) => (
              <span className="font-monospace">
                {Number(val ?? 0)} {l.uom_symbol || ''}
              </span>
            ),
          },
          {
            key: 'quantity',
            label: 'This Delivery',
            align: 'end',
            render: (val, l) => (
              <span className="font-monospace fw-semibold">
                {Number(val ?? 0)} {l.uom_symbol || ''}
              </span>
            ),
          },
          {
            key: 'batch_number',
            label: 'Batch / Serials',
            render: (_, l) =>
              [l.batch_number, ...(l.serial_numbers || [])]
                .filter(Boolean)
                .join(', ') || '—',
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
              <span className="font-monospace">{formatAmount(val)}</span>
            ),
          },
          {
            key: 'invoiced_quantity',
            label: 'Invoiced',
            align: 'end',
            render: (val) => (
              <span className="font-monospace">
                {internal ? '—' : Number(val ?? 0)}
              </span>
            ),
          },
        ];

        const totalsRows =
          internal && shipped
            ? [
                {
                  key: 'transfer_value',
                  label: 'Transfer Value (memo)',
                  value: doc.memo_transfer_value || 0,
                },
                {
                  key: 'memo_margin',
                  label: 'Memo Margin',
                  value: doc.memo_margin || 0,
                },
              ]
            : [];

        function LinesTab() {
          return (
            <CrudDocumentLinesSection
              mode="modal"
              title="Delivery Lines"
              lines={doc.lines || []}
              columns={deliveryLineColumns}
              readOnly={true}
              showSerial={false}
              emptyText="No lines on this delivery."
              showTotals={true}
              totals={{ subtotal: totalCost, grandTotal: totalCost }}
              totalsProps={{
                rows: totalsRows,
                totalLabel: 'Total Cost of Goods',
              }}
              className="mb-0 shadow-none"
            />
          );
        }

        function FilesTab() {
          return (
            <DocumentAttachmentsSection
              bare
              title="Proof of Delivery"
              attachments={doc.attachments || []}
              readOnly={!canModifyPod && !can?.update}
              canUpload={canModifyPod}
              canDelete={Boolean(can?.update)}
              showDescriptionInput={true}
              accept=".pdf,.jpg,.jpeg,.png"
              uploadLabel="Upload Proof of Delivery"
              emptyText="No proof of delivery files uploaded yet."
              onUpload={async (files, { description }) => {
                await deliveryCrudApi.uploadAttachment(id, files, description);
                showToast('Proof of delivery uploaded', 'success');
                await reload?.();
              }}
              onDownload={(att) =>
                deliveryCrudApi
                  .downloadAttachment(id, att.id, att.original_name)
                  .catch((e) =>
                    showToast(e?.message || 'Download failed', 'danger')
                  )
              }
              onDelete={async (att) => {
                await deliveryCrudApi.postAction(id, 'remove-attachment', {
                  attachment: att.id,
                });
                showToast('File removed', 'success');
                await reload?.();
              }}
            />
          );
        }

        return (
          <>
            <AccountingTraceCard
              title="Cost of Goods Accounting Trace"
              record={doc}
              companyId={company || doc.company}
              hideWhenEmpty
            />
            <div data-guide="deliveries/detail.tabs">
              <CrudTabs
                tabs={[
                  {
                    key: 'lines',
                    label: 'Lines',
                    icon: 'solar:list-check-broken',
                    badge: (doc.lines || []).length,
                    component: LinesTab,
                  },
                  {
                    key: 'files',
                    label: 'Proof of Delivery',
                    icon: 'solar:paperclip-broken',
                    badge: (doc.attachments || []).length,
                    component: FilesTab,
                  },
                ]}
                defaultTab="lines"
                record={doc}
                can={can}
                reload={reload}
              />
            </div>
          </>
        );
      }}
      extraModals={({ record: doc, reload }) => (
        <>
          <MarkDeliveredModal
            show={deliveredModal.open}
            onHide={deliveredModal.hide}
            id={id}
            onDone={() => {
              deliveredModal.hide();
              reload?.();
            }}
          />
          <UploadPodModal
            show={uploadModal.open}
            onHide={uploadModal.hide}
            id={id}
            onDone={() => {
              uploadModal.hide();
              reload?.();
            }}
          />
          <NewSalesReturnModal
            show={returnModal.open}
            onHide={returnModal.hide}
            company={company || doc?.company}
            deliveryId={id}
            onCreated={(r) => {
              returnModal.hide();
              if (r?.id) {
                goTo(`/sales-management/sales-returns/${r.id}`, doc?.company);
              }
            }}
          />
        </>
      )}
    />
  );
}
