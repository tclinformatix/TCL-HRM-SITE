'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { Alert, Table } from 'react-bootstrap';
import {
  AccountingTraceCard,
  AppButton,
  AppModal,
  CrudDetailsPage,
  CrudTabs,
  FEATURE_KEYS,
  PERMISSIONS,
  StatusBadge,
  UniversalSearchableDropdown,
  VoucherLink,
  formatAmount,
  handleFormError,
  openPdfPreview,
  readEventValue,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import {
  INVOICE_SOURCES,
  INVOICE_STATUSES,
  PDF_SOURCES,
  labelOf,
} from '@/components/sales/salesHelpers';
import { salesInvoiceCrudApi } from '../../_shared/salesO2cApi';
import SalesLinesSection from '../../_shared/SalesLinesSection';
import CreditFromInvoiceModal from '../../_shared/CreditFromInvoiceModal';
import SalesNoteFormModal from '../../_shared/SalesNoteFormModal';
import NewSalesReturnModal from '../../sales-returns/modals/NewSalesReturnModal';
import { SALES_INVOICES_CONFIG } from '../config/module.config';
import {
  INVOICE_REASONS,
  SALES_INVOICES_DETAIL_CONFIG,
} from '../config/detail.config';
import DirectInvoiceFormModal from '../modals/DirectInvoiceFormModal';
import ServicePeriodsModal from '../modals/ServicePeriodsModal';
import InvoiceMarginCard from '../components/InvoiceMarginCard';

export default function SalesInvoiceDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const company = searchParams.get('company') || '';

  const { can: canReturn } = useFeaturePermissions(
    FEATURE_KEYS.SALES_RETURNS,
    [PERMISSIONS.CREATE]
  );
  const { can: canCredit } = useFeaturePermissions(
    FEATURE_KEYS.CREDIT_NOTES,
    [PERMISSIONS.CREATE]
  );
  const { can: canDebit } = useFeaturePermissions(FEATURE_KEYS.DEBIT_NOTES, [
    PERMISSIONS.CREATE,
  ]);
  const { can: canRevenue } = useFeaturePermissions(FEATURE_KEYS.REVENUE, [
    PERMISSIONS.VIEW,
  ]);

  const [returnFrom, setReturnFrom] = useState(null);
  const [pickDelivery, setPickDelivery] = useState(false);
  const [picked, setPicked] = useState('');

  const creditModal = useModal();
  const debitModal = useModal();
  const periodsModal = useModal();

  const goTo = useCallback(
    (path, docCompany) => {
      const targetCompany = company || docCompany || '';
      router.push(targetCompany ? `${path}?company=${targetCompany}` : path);
    },
    [company, router]
  );

  const invalidateInvoice = useCallback(
    () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: [SALES_INVOICES_CONFIG.queryKey],
        }),
        queryClient.invalidateQueries({
          queryKey: ['sales-invoice-margin', id],
        }),
      ]),
    [queryClient, id]
  );

  const runReasonAction = useCallback(
    async (key, values, form) => {
      try {
        const res = await salesInvoiceCrudApi.postAction(
          id,
          INVOICE_REASONS[key].path,
          { reason: values?.reason || '' }
        );
        showToast(res?.message || 'Done', 'success');
        await invalidateInvoice();
      } catch (err) {
        handleFormError(err, form, 'Action failed');
        throw err;
      }
    },
    [id, invalidateInvoice]
  );

  const customHandlers = useMemo(
    () => ({
      export: () => {
        try {
          openPdfPreview({ source: PDF_SOURCES.mushak, id });
        } catch (err) {
          showToast(err?.message || 'Could not open the PDF.', 'danger');
        }
      },
      cancel: (values, form) => runReasonAction('cancel', values, form),
      reverse: (values, form) => runReasonAction('reverse', values, form),
    }),
    [id, runReasonAction]
  );

  return (
    <CrudDetailsPage
      config={SALES_INVOICES_CONFIG}
      api={salesInvoiceCrudApi}
      detailsConfig={SALES_INVOICES_DETAIL_CONFIG}
      recordId={id}
      customHandlers={customHandlers}
      onDeleteSuccess={() => goTo('/sales-management/sales-invoices')}
      onUpdateSuccess={() => invalidateInvoice()}
      onSignatorySuccess={() => invalidateInvoice()}
      title={(doc) => (
        <span className="font-monospace">
          {doc?.invoice_no || 'Sales Invoice'}
        </span>
      )}
      subtitle={(doc) =>
        doc
          ? `${labelOf(INVOICE_SOURCES, doc.source)} · ${doc.customer_name}`
          : 'Sales Management'
      }
      status={(doc) => doc?.status}
      status_display={(doc) => labelOf(INVOICE_STATUSES, doc?.status)}
      EditModal={DirectInvoiceFormModal}
      beforeSections={({ record: doc }) => {
        if (!doc) return null;
        return (
          <>
            {doc.status === 'REJECTED' && doc.rejection_reason && (
              <Alert variant="danger" className="fs-13 mb-3">
                <strong>Rejected:</strong> {doc.rejection_reason}
              </Alert>
            )}
            {doc.is_overdue && (
              <Alert variant="warning" className="fs-13 mb-3">
                Overdue since {doc.due_date}: {formatAmount(doc.open_amount)}{' '}
                still open.
              </Alert>
            )}
          </>
        );
      }}
      headerExtra={({ record: doc, can }) => {
        if (!doc) return null;
        const status = doc.status;
        const editable = ['DRAFT', 'REJECTED'].includes(status);
        const posted = status === 'POSTED';

        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            {editable && can?.update && (
              <AppButton
                variant="soft-secondary"
                size="sm"
                icon="solar:calendar-broken"
                onClick={periodsModal.show}
              >
                <span>Service Periods</span>
              </AppButton>
            )}
            {posted &&
              (doc.deliveries || []).length > 0 &&
              canReturn?.create && (
                <AppButton
                  variant="soft-warning"
                  size="sm"
                  icon="solar:undo-left-round-broken"
                  onClick={() =>
                    doc.deliveries.length === 1
                      ? setReturnFrom(doc.deliveries[0].id)
                      : setPickDelivery(true)
                  }
                >
                  <span>Return Goods</span>
                </AppButton>
              )}
            {posted && canCredit?.create && (
              <AppButton
                variant="soft-secondary"
                size="sm"
                icon="solar:card-recive-broken"
                onClick={creditModal.show}
              >
                <span>Credit Note</span>
              </AppButton>
            )}
            {posted && canDebit?.create && (
              <AppButton
                variant="soft-secondary"
                size="sm"
                icon="solar:card-send-broken"
                onClick={debitModal.show}
              >
                <span>Debit Note</span>
              </AppButton>
            )}
            {posted && Number(doc.open_amount) > 0 && (
              <AppButton
                variant="soft-primary"
                size="sm"
                icon="solar:wallet-money-broken"
                onClick={() =>
                  router.push(
                    `/sales-management/collections?company=${company || doc.company}&customer=${doc.customer}`
                  )
                }
              >
                <span>Collect</span>
              </AppButton>
            )}
          </div>
        );
      }}
      afterSections={({ record: doc, can, reload }) => {
        if (!doc) return null;
        const docCompany = company || doc.company;
        const lineExtraColumns = [
          {
            key: 'src',
            label: 'From',
            render: (l) => l.delivery_no || l.order_no || '—',
          },
          ...((doc.lines || []).some((l) => l.service_start)
            ? [
                {
                  key: 'period',
                  label: 'Service Period',
                  render: (l) =>
                    l.service_start
                      ? `${l.service_start} – ${l.service_end}`
                      : '—',
                },
              ]
            : []),
        ];

        function LinesTab() {
          return (
            <SalesLinesSection
              title="Invoice Lines"
              lines={doc.lines || []}
              record={doc}
              extraColumns={lineExtraColumns}
              guideId="sales-invoices/detail.lines"
              className="mb-0 shadow-none"
            />
          );
        }

        function DeliveriesTab() {
          return (doc.deliveries || []).length === 0 ? (
            <div className="text-muted fs-13">
              Not billed from deliveries.
            </div>
          ) : (
            <Table size="sm" className="fs-13 mb-0">
              <tbody>
                {doc.deliveries.map((d) => (
                  <tr
                    key={d.id}
                    className="cursor-pointer"
                    onClick={() =>
                      goTo(`/sales-management/deliveries/${d.id}`, doc.company)
                    }
                  >
                    <td className="font-monospace">{d.delivery_no}</td>
                    <td>{d.delivery_date}</td>
                    <td>{d.vehicle_no || '—'}</td>
                    <td className="text-end">
                      <StatusBadge value={d.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          );
        }

        function SettlementsTab() {
          return (doc.settlements || []).length === 0 ? (
            <div className="text-muted fs-13">
              Nothing set against this invoice yet.
            </div>
          ) : (
            <Table bordered size="sm" className="fs-13 mb-0">
              <thead className="table-light">
                <tr>
                  <th>Date</th>
                  <th>From</th>
                  <th>Reference</th>
                  <th className="text-end">Amount</th>
                  <th className="text-end">FX</th>
                  <th>Voucher</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {doc.settlements.map((s) => (
                  <tr
                    key={s.id}
                    className={
                      s.status !== 'ACTIVE'
                        ? 'text-muted text-decoration-line-through'
                        : ''
                    }
                  >
                    <td>{s.date}</td>
                    <td>{s.source_display}</td>
                    <td className="font-monospace">{s.reference}</td>
                    <td className="text-end font-monospace">
                      {formatAmount(s.amount)}
                    </td>
                    <td className="text-end font-monospace">
                      {Number(s.fx_difference)
                        ? formatAmount(s.fx_difference)
                        : '—'}
                    </td>
                    <td>
                      <VoucherLink
                        entryId={
                          s.voucher_id ??
                          s.journal_entry_id ??
                          (typeof s.voucher !== 'object'
                            ? s.voucher
                            : s.voucher?.id)
                        }
                        docNo={s.voucher_no}
                        status={s.voucher_status}
                        company={docCompany}
                      />
                    </td>
                    <td>{s.status === 'ACTIVE' ? 'Active' : 'Undone'}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          );
        }

        function MarginTab() {
          return <InvoiceMarginCard invoiceId={doc.id} />;
        }

        const tabs = [
          {
            key: 'lines',
            label: 'Lines',
            icon: 'solar:list-check-broken',
            badge: (doc.lines || []).length,
            component: LinesTab,
          },
          {
            key: 'deliveries',
            label: 'Deliveries',
            icon: 'solar:delivery-broken',
            badge: (doc.deliveries || []).length,
            component: DeliveriesTab,
          },
          {
            key: 'settlements',
            label: 'Settlements',
            icon: 'solar:wallet-money-broken',
            badge: (doc.settlements || []).filter((s) => s.status === 'ACTIVE')
              .length,
            component: SettlementsTab,
          },
          ...(canRevenue?.view
            ? [
                {
                  key: 'margin',
                  label: 'Margin',
                  icon: 'solar:graph-up-broken',
                  component: MarginTab,
                },
              ]
            : []),
        ];

        return (
          <>
            <AccountingTraceCard
              title="Invoice Accounting Trace"
              record={doc}
              companyId={docCompany}
              hideWhenEmpty
            />
            <div data-guide="sales-invoices/detail.tabs" className="mb-3">
              <CrudTabs
                tabs={tabs}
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
          <ServicePeriodsModal
            show={periodsModal.open}
            onHide={periodsModal.hide}
            invoice={doc}
            onSaved={() => {
              periodsModal.hide();
              reload?.();
            }}
          />
          <NewSalesReturnModal
            show={Boolean(returnFrom)}
            onHide={() => setReturnFrom(null)}
            company={company || doc?.company}
            deliveryId={returnFrom}
            invoiceId={doc?.id}
            onCreated={(r) => {
              setReturnFrom(null);
              if (r?.id) {
                goTo(`/sales-management/sales-returns/${r.id}`, doc?.company);
              }
            }}
          />
          <AppModal
            show={pickDelivery}
            onHide={() => setPickDelivery(false)}
            title="Return Goods From"
            submitLabel="Continue"
            onSubmit={() => {
              setPickDelivery(false);
              setReturnFrom(picked);
            }}
            submitDisabled={!picked}
          >
            <UniversalSearchableDropdown
              showIcon={false}
              value={picked}
              placeholder="Choose the delivery"
              options={(doc?.deliveries || []).map((d) => ({
                value: String(d.id),
                label: `${d.delivery_no} · ${d.delivery_date}`,
              }))}
              onChange={(e) => setPicked(readEventValue(e))}
            />
          </AppModal>
          <CreditFromInvoiceModal
            show={creditModal.open}
            onHide={creditModal.hide}
            invoiceId={doc?.id}
            onCreated={(n) => {
              creditModal.hide();
              if (n?.id) {
                goTo(`/sales-management/credit-notes/${n.id}`, doc?.company);
              }
            }}
          />
          <SalesNoteFormModal
            kind="debit"
            show={debitModal.open}
            onHide={debitModal.hide}
            company={company || doc?.company}
            invoice={
              doc
                ? {
                    id: doc.id,
                    invoice_no: doc.invoice_no,
                    customer: doc.customer,
                  }
                : null
            }
            onSaved={(n) => {
              debitModal.hide();
              if (n?.id) {
                goTo(`/sales-management/debit-notes/${n.id}`, doc?.company);
              }
            }}
          />
        </>
      )}
    />
  );
}
