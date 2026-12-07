'use client';

import React, { useCallback, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Alert, Col, Row, Table } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton,
  AppModal,
  CrudDetailsPage,
  CrudTabs,
  DetailsCard,
  FEATURE_KEYS,
  PERMISSIONS,
  StatusBadge,
  UniversalSearchableDropdown,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import DirectInvoiceModal from '@/components/sales/DirectInvoiceModal';
import NewReturnModal from '@/components/sales/NewReturnModal';
import {
  CreditFromInvoiceModal,
  NoteModal,
} from '@/components/sales/NoteModals';
import {
  InvoiceMargin,
  ServicePeriodsModal,
} from '@/components/sales/InvoiceRevenueParts';
import { DocumentLinesTable, ReasonModal } from '@/components/sales/DocumentParts';
import { SalesTotals } from '@/components/sales/SalesLinesEditor';
import {
  INVOICE_SOURCES,
  INVOICE_STATUSES,
  PDF_SOURCES,
  labelOf,
  money,
  openDocumentPdf,
} from '@/components/sales/salesHelpers';
import { salesInvoiceCrudApi } from '../../_shared/salesO2cApi';
import { SALES_INVOICES_CONFIG } from '../config/module.config';
import {
  INVOICE_CONFIRM,
  INVOICE_REASONS,
  SALES_INVOICES_DETAIL_CONFIG,
} from '../config/detail.config';

const readVal = (e) => {
  const raw = e && typeof e === 'object' && 'target' in e ? e.target?.value : e;
  return raw == null ? '' : String(raw);
};

export default function SalesInvoiceDetailPage() {
  const { id } = useParams();
  const router = useRouter();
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

  const [confirm, setConfirm] = useState(null);
  const [reason, setReason] = useState(null);
  const [busy, setBusy] = useState(false);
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

  const runConfirm = async (doc, reload) => {
    setBusy(true);
    try {
      if (confirm === 'delete') {
        await salesInvoiceCrudApi.delete(id);
        showToast('Invoice deleted', 'success');
        return goTo('/sales-management/sales-invoices', doc?.company);
      }
      const res = await salesInvoiceCrudApi.submitApproval(id);
      showToast(res?.message || 'Submitted', 'success');
      setConfirm(null);
      await reload?.();
    } catch (err) {
      showToast(err?.message || 'Action failed', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <CrudDetailsPage
      config={SALES_INVOICES_CONFIG}
      api={salesInvoiceCrudApi}
      detailsConfig={SALES_INVOICES_DETAIL_CONFIG}
      recordId={id}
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
      EditModal={DirectInvoiceModal}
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
                Overdue since {doc.due_date}: {money(doc.open_amount)} still
                open.
              </Alert>
            )}
          </>
        );
      }}
      headerExtra={({ record: doc, can, openEdit }) => {
        if (!doc) return null;
        const status = doc.status;
        const editable = ['DRAFT', 'REJECTED'].includes(status);
        const posted = status === 'POSTED';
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
                'mushak',
                'Mushak-6.3',
                'secondary',
                'solar:printer-minimalistic-broken',
                () =>
                  openDocumentPdf(
                    { source: PDF_SOURCES.mushak, id: doc.id },
                    (m) => showToast(m, 'danger')
                  )
              )}
            {editable &&
              doc.source === 'DIRECT' &&
              can?.update &&
              btn('edit', 'Edit', 'warning', 'solar:pen-2-broken', openEdit)}
            {editable &&
              can?.update &&
              btn(
                'periods',
                'Service Periods',
                'secondary',
                'solar:calendar-broken',
                periodsModal.show
              )}
            {status === 'DRAFT' &&
              can?.delete &&
              btn(
                'delete',
                'Delete',
                'danger',
                'solar:trash-bin-trash-broken',
                () => setConfirm('delete')
              )}
            {editable &&
              can?.cancel &&
              btn('cancel', 'Cancel', 'danger', 'solar:close-circle-broken', () =>
                setReason('cancel')
              )}
            {posted &&
              Number(doc.settled_amount) === 0 &&
              can?.reverse &&
              btn(
                'reverse',
                'Reverse',
                'danger',
                'solar:undo-left-round-broken',
                () => setReason('reverse')
              )}
            {posted &&
              (doc.deliveries || []).length > 0 &&
              canReturn?.create &&
              btn(
                'return',
                'Return Goods',
                'warning',
                'solar:undo-left-round-broken',
                () =>
                  doc.deliveries.length === 1
                    ? setReturnFrom(doc.deliveries[0].id)
                    : setPickDelivery(true)
              )}
            {posted &&
              canCredit?.create &&
              btn(
                'credit',
                'Credit Note',
                'secondary',
                'solar:card-recive-broken',
                creditModal.show
              )}
            {posted &&
              canDebit?.create &&
              btn(
                'debit',
                'Debit Note',
                'secondary',
                'solar:card-send-broken',
                debitModal.show
              )}
            {posted &&
              Number(doc.open_amount) > 0 &&
              btn(
                'collect',
                'Collect',
                'primary',
                'solar:wallet-money-broken',
                () =>
                  router.push(
                    `/sales-management/collections?company=${company || doc.company}&customer=${doc.customer}`
                  )
              )}
            {editable &&
              can?.submit &&
              btn(
                'submit',
                'Submit for Approval',
                'success',
                'solar:check-circle-broken',
                () => setConfirm('submit')
              )}
          </div>
        );
      }}
      afterSections={({ record: doc, can, reload }) => {
        if (!doc) return null;
        const LinesTab = () => (
          <DocumentLinesTable
            lines={doc.lines || []}
            extra={[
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
            ]}
          />
        );

        const DeliveriesTab = () =>
          (doc.deliveries || []).length === 0 ? (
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

        const SettlementsTab = () =>
          (doc.settlements || []).length === 0 ? (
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
                      {money(s.amount)}
                    </td>
                    <td className="text-end font-monospace">
                      {Number(s.fx_difference) ? money(s.fx_difference) : '—'}
                    </td>
                    <td className="font-monospace">{s.voucher_no || '—'}</td>
                    <td>{s.status === 'ACTIVE' ? 'Active' : 'Undone'}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          );

        const MarginTab = () => <InvoiceMargin invoiceId={doc.id} />;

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
          <Row className="gy-3 mb-3">
            <Col lg={4}>
              <DetailsCard title="Totals" className="h-100">
                <Col xs={12}>
                  <SalesTotals
                    totals={{
                      gross: doc.gross_amount,
                      discount: doc.discount_amount,
                      net: doc.net_amount,
                      tax: doc.tax_amount,
                      total: doc.grand_total,
                    }}
                  />
                </Col>
              </DetailsCard>
            </Col>
            <Col xs={12} data-guide="sales-invoices/detail.tabs">
              <CrudTabs
                tabs={tabs}
                defaultTab="lines"
                record={doc}
                can={can}
                reload={reload}
              />
            </Col>
          </Row>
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
          <NewReturnModal
            show={Boolean(returnFrom)}
            onHide={() => setReturnFrom(null)}
            companyId={company || doc?.company}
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
              onChange={(e) => setPicked(readVal(e))}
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
          <NoteModal
            kind="debit"
            show={debitModal.open}
            onHide={debitModal.hide}
            companyId={company || doc?.company}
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
          <ReasonModal
            show={Boolean(reason)}
            onHide={() => setReason(null)}
            title={reason ? INVOICE_REASONS[reason].title : ''}
            submitLabel={reason ? INVOICE_REASONS[reason].label : ''}
            variant="danger"
            message={reason ? INVOICE_REASONS[reason].message : ''}
            reasonRequired={reason ? INVOICE_REASONS[reason].required : true}
            onSubmit={async ({ reason: text }) => {
              try {
                const res = await salesInvoiceCrudApi.postAction(
                  id,
                  INVOICE_REASONS[reason].path,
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
            show={Boolean(confirm)}
            onHide={() => !busy && setConfirm(null)}
            onConfirm={() => runConfirm(doc, reload)}
            actionName={confirm ? INVOICE_CONFIRM[confirm].label : ''}
            variant={confirm ? INVOICE_CONFIRM[confirm].variant : 'primary'}
            icon={confirm ? INVOICE_CONFIRM[confirm].icon : undefined}
            message={confirm ? INVOICE_CONFIRM[confirm].message : ''}
            itemName={doc?.invoice_no}
            submitting={busy}
          />
        </>
      )}
    />
  );
}
