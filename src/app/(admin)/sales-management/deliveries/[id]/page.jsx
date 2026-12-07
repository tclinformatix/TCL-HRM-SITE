'use client';

import React, { useCallback, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Alert, Table } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  CrudTabs,
  FEATURE_KEYS,
  PERMISSIONS,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import { ReasonModal } from '@/components/sales/DocumentParts';
import NewReturnModal from '@/components/sales/NewReturnModal';
import {
  PDF_SOURCES,
  money,
  openDocumentPdf,
} from '@/components/sales/salesHelpers';
import { deliveryCrudApi, salesInvoiceCrudApi } from '../../_shared/salesO2cApi';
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

  const [confirmDispatch, setConfirmDispatch] = useState(false);
  const [reason, setReason] = useState(null);
  const [busy, setBusy] = useState(false);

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

  const handleDispatch = async (reload) => {
    setBusy(true);
    try {
      const res = await deliveryCrudApi.postAction(id, 'dispatch');
      showToast(res?.message || 'Dispatched', 'success');
      setConfirmDispatch(false);
      await reload?.();
    } catch (err) {
      showToast(err?.message || 'Could not dispatch', 'danger');
    } finally {
      setBusy(false);
    }
  };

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
            The transfer value of {money(doc.memo_transfer_value)} is a memo for
            the plant&apos;s results and is never posted; against the cost of{' '}
            {money(doc.cogs_amount)} it leaves the plant a memo margin of{' '}
            <strong>{money(doc.memo_margin)}</strong>.
          </Alert>
        );
      }}
      headerExtra={({ record: doc, can, openEdit }) => {
        if (!doc) return null;
        const status = doc.status;
        const internal = doc.order_type === 'INTERNAL_PROJECT';
        const shipped = ['DISPATCHED', 'DELIVERED'].includes(status);
        const btn = (key, label, variant, icon, onClick) => (
          <AppButton
            key={key}
            variant={`soft-${variant}`}
            size="sm"
            icon={icon}
            onClick={onClick}
          >
            <span>{label}</span>
          </AppButton>
        );

        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            {can?.export &&
              btn(
                'challan',
                'Challan',
                'secondary',
                'solar:printer-minimalistic-broken',
                () =>
                  openDocumentPdf(
                    { source: PDF_SOURCES.challan, id: doc.id },
                    (m) => showToast(m, 'danger')
                  )
              )}
            {status === 'DRAFT' &&
              can?.update &&
              btn('edit', 'Edit', 'warning', 'solar:pen-2-broken', openEdit)}
            {!['CANCELLED', 'REVERSED'].includes(status) &&
              can?.update &&
              btn(
                'pod',
                'Upload POD',
                'info',
                'solar:upload-broken',
                uploadModal.show
              )}
            {status === 'DRAFT' &&
              can?.cancel &&
              btn('cancel', 'Cancel', 'danger', 'solar:close-circle-broken', () =>
                setReason('cancel')
              )}
            {shipped &&
              doc.invoice_status !== 'PARTIALLY_INVOICED' &&
              doc.invoice_status !== 'INVOICED' &&
              can?.reverse &&
              btn(
                'reverse',
                'Reverse',
                'danger',
                'solar:undo-left-round-broken',
                () => setReason('reverse')
              )}
            {shipped &&
              !internal &&
              doc.invoice_status !== 'INVOICED' &&
              canReturn?.create &&
              btn(
                'return',
                'Return Goods',
                'warning',
                'solar:undo-left-round-broken',
                returnModal.show
              )}
            {shipped &&
              !internal &&
              doc.invoice_status !== 'INVOICED' &&
              canInvoice?.create &&
              btn(
                'invoice',
                'Create Invoice',
                'primary',
                'solar:bill-list-broken',
                () => handleInvoice(doc.company)
              )}
            {status === 'DISPATCHED' &&
              can?.dispatch &&
              btn(
                'delivered',
                'Mark Delivered',
                'success',
                'solar:check-read-broken',
                deliveredModal.show
              )}
            {status === 'DRAFT' &&
              can?.dispatch &&
              btn('dispatch', 'Dispatch', 'success', 'solar:delivery-broken', () =>
                setConfirmDispatch(true)
              )}
          </div>
        );
      }}
      afterSections={({ record: doc, can, reload }) => {
        if (!doc) return null;
        const internal = doc.order_type === 'INTERNAL_PROJECT';
        const LinesTab = () => (
          <Table bordered hover size="sm" className="align-middle fs-13 mb-0">
            <thead className="table-light">
              <tr>
                <th>#</th>
                <th>Item</th>
                <th className="text-end">Ordered</th>
                <th className="text-end">This Delivery</th>
                <th>Batch / Serials</th>
                <th className="text-end">Unit Cost</th>
                <th className="text-end">Cost</th>
                <th className="text-end">Invoiced</th>
              </tr>
            </thead>
            <tbody>
              {(doc.lines || []).map((l) => (
                <tr key={l.id}>
                  <td>{l.line_no}</td>
                  <td>
                    <div className="fw-semibold">{l.item_name}</div>
                    <div className="text-muted fs-11">{l.item_sku}</div>
                  </td>
                  <td className="text-end font-monospace">
                    {Number(l.ordered_quantity)} {l.uom_symbol}
                  </td>
                  <td className="text-end font-monospace fw-semibold">
                    {Number(l.quantity)} {l.uom_symbol}
                  </td>
                  <td>
                    {[l.batch_number, ...(l.serial_numbers || [])]
                      .filter(Boolean)
                      .join(', ') || '—'}
                  </td>
                  <td className="text-end font-monospace">
                    {money(l.unit_cost)}
                  </td>
                  <td className="text-end font-monospace">
                    {money(l.total_cost)}
                  </td>
                  <td className="text-end font-monospace">
                    {internal ? '—' : Number(l.invoiced_quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        );

        const FilesTab = () =>
          (doc.attachments || []).length === 0 ? (
            <div className="text-muted fs-13">No files yet.</div>
          ) : (
            <Table size="sm" className="fs-13 mb-0">
              <tbody>
                {doc.attachments.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <AppButton
                        variant="link"
                        size="sm"
                        className="p-0"
                        onClick={() =>
                          deliveryCrudApi
                            .downloadAttachment(id, a.id, a.original_name)
                            .catch((e) => showToast(e.message, 'danger'))
                        }
                      >
                        {a.original_name}
                      </AppButton>
                      <div className="text-muted fs-11">{a.description}</div>
                    </td>
                    <td className="text-muted">
                      {a.uploaded_by_name} ·{' '}
                      {new Date(a.uploaded_at).toLocaleString()}
                    </td>
                    <td className="text-end">
                      {can?.update && (
                        <AppButton
                          size="sm"
                          variant="link"
                          className="text-danger p-0"
                          onClick={async () => {
                            try {
                              await deliveryCrudApi.postAction(
                                id,
                                'remove-attachment',
                                { attachment: a.id }
                              );
                              showToast('File removed', 'success');
                              await reload?.();
                            } catch (err) {
                              showToast(err.message, 'danger');
                            }
                          }}
                        >
                          Remove
                        </AppButton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          );

        return (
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
          <NewReturnModal
            show={returnModal.open}
            onHide={returnModal.hide}
            companyId={company || doc?.company}
            deliveryId={id}
            onCreated={(r) => {
              returnModal.hide();
              if (r?.id) {
                goTo(`/sales-management/sales-returns/${r.id}`, doc?.company);
              }
            }}
          />
          <ReasonModal
            show={Boolean(reason)}
            onHide={() => setReason(null)}
            title={reason ? DELIVERY_REASONS[reason].title : ''}
            submitLabel={reason ? DELIVERY_REASONS[reason].label : ''}
            variant="danger"
            message={reason ? DELIVERY_REASONS[reason].message : ''}
            reasonRequired={reason === 'reverse'}
            onSubmit={async ({ reason: text }) => {
              try {
                const res = await deliveryCrudApi.postAction(
                  id,
                  DELIVERY_REASONS[reason].path,
                  { reason: text }
                );
                showToast(res?.message || 'Done', 'success');
                setReason(null);
                await reload?.();
              } catch (err) {
                showToast(err?.message || 'Action failed', 'danger');
              }
            }}
          />
          <ActionConfirmModal
            show={confirmDispatch}
            onHide={() => !busy && setConfirmDispatch(false)}
            onConfirm={() => handleDispatch(reload)}
            actionName="Dispatch"
            variant="success"
            icon="solar:delivery-broken"
            itemName={doc?.delivery_no}
            submitting={busy}
            message={
              doc?.order_type === 'INTERNAL_PROJECT'
                ? 'Issue these goods to the project at cost (material issue)?'
                : 'Take these goods out of stock and send the cost-of-sales voucher to Finance?'
            }
          />
        </>
      )}
    />
  );
}
