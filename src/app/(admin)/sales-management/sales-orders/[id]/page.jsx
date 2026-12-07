'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Alert, Col, Row, Table } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  CrudTabs,
  DetailsCard,
  FEATURE_KEYS,
  PERMISSIONS,
  StatusBadge,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import SalesOrderModal from '@/components/sales/SalesOrderModal';
import OrderModal from '@/components/production/OrderModal';
import NewInvoiceModal from '@/components/sales/NewInvoiceModal';
import {
  DocumentLinesTable,
  PickLinesModal,
  ReasonModal,
} from '@/components/sales/DocumentParts';
import { SalesTotals } from '@/components/sales/SalesLinesEditor';
import {
  DELIVERY_STATUSES,
  INVOICE_STATUSES,
  ORDER_STATUSES,
  ORDER_TYPES,
  PDF_SOURCES,
  labelOf,
  money,
  openDocumentPdf,
} from '@/components/sales/salesHelpers';
import {
  deliveryCrudApi,
  salesInvoiceCrudApi,
  salesOrderCrudApi,
} from '../../_shared/salesO2cApi';
import { SALES_ORDERS_CONFIG } from '../config/module.config';
import {
  ORDER_CONFIRM,
  ORDER_REASONS,
  SALES_ORDERS_DETAIL_CONFIG,
} from '../config/detail.config';
import LinkAdvanceModal from '../modals/LinkAdvanceModal';

export default function SalesOrderDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const searchParams = useSearchParams();
  const company = searchParams.get('company') || '';

  const { can: canDeliver } = useFeaturePermissions(FEATURE_KEYS.DELIVERIES, [
    PERMISSIONS.VIEW,
    PERMISSIONS.CREATE,
  ]);
  const { can: canInvoice } = useFeaturePermissions(
    FEATURE_KEYS.SALES_INVOICES,
    [PERMISSIONS.VIEW, PERMISSIONS.CREATE]
  );
  const { can: canProduce } = useFeaturePermissions('production-orders', [
    PERMISSIONS.CREATE,
  ]);

  const [mtoLine, setMtoLine] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [reason, setReason] = useState(null);
  const [busy, setBusy] = useState(false);
  const [deliverable, setDeliverable] = useState(null);
  const [warehouses, setWarehouses] = useState([]);

  const advanceModal = useModal();
  const callOffModal = useModal();
  const deliveryModal = useModal();
  const invoiceModal = useModal();

  const { data: availabilityRes } = useQuery({
    queryKey: ['sales-order-availability', id],
    enabled: Boolean(id),
    queryFn: () => salesOrderCrudApi.getSubResource(id, 'availability').catch(() => null),
  });
  const { data: deliveriesRes } = useQuery({
    queryKey: ['sales-order-deliveries', id],
    enabled: Boolean(id && canDeliver?.view),
    queryFn: () =>
      deliveryCrudApi.get({ sales_order: id, page_size: 100 }).catch(() => null),
  });
  const { data: invoicesRes } = useQuery({
    queryKey: ['sales-order-invoices', id],
    enabled: Boolean(id && canInvoice?.view),
    queryFn: () =>
      salesInvoiceCrudApi.get({ sales_order: id, page_size: 100 }).catch(() => null),
  });

  const availability = availabilityRes?.data || [];
  const deliveries = deliveriesRes?.results || [];
  const invoices = invoicesRes?.results || [];

  const refreshAll = useCallback(
    async (reload) => {
      queryClient.invalidateQueries({ queryKey: ['sales-order-availability', id] });
      queryClient.invalidateQueries({ queryKey: ['sales-order-deliveries', id] });
      queryClient.invalidateQueries({ queryKey: ['sales-order-invoices', id] });
      await reload?.();
    },
    [queryClient, id]
  );

  const loadDeliveryLookups = useCallback(
    async (docCompany) => {
      setDeliverable(null);
      try {
        const [linesRes, lkRes] = await Promise.all([
          deliveryCrudApi.getOrderLines(id).catch(() => null),
          deliveryCrudApi.getLookups(docCompany).catch(() => null),
        ]);
        setDeliverable(linesRes?.data || []);
        setWarehouses(lkRes?.data?.warehouses || []);
      } catch {
        setDeliverable([]);
      }
    },
    [id]
  );

  useEffect(() => {
    if (!callOffModal.open || !company) return;
    salesOrderCrudApi
      .getLookups(company)
      .then((r) => setWarehouses(r?.data?.warehouses || []))
      .catch(() => setWarehouses([]));
  }, [callOffModal.open, company]);

  const goTo = useCallback(
    (path, docCompany) => {
      const targetCompany = company || docCompany || '';
      router.push(
        targetCompany ? `${path}?company=${targetCompany}` : path
      );
    },
    [company, router]
  );

  const runConfirm = async (doc, reload) => {
    setBusy(true);
    try {
      if (confirm === 'delete') {
        await salesOrderCrudApi.delete(id);
        showToast('Order deleted', 'success');
        return goTo('/sales-management/sales-orders', doc?.company);
      }
      const res =
        confirm === 'submit'
          ? await salesOrderCrudApi.submitApproval(id)
          : await salesOrderCrudApi.postAction(id, confirm);
      showToast(
        res?.message || 'Done',
        res?.data?.status === 'CREDIT_HOLD' ? 'warning' : 'success'
      );
      setConfirm(null);
      await refreshAll(reload);
    } catch (err) {
      showToast(err?.message || 'Action failed', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <CrudDetailsPage
      config={SALES_ORDERS_CONFIG}
      api={salesOrderCrudApi}
      detailsConfig={SALES_ORDERS_DETAIL_CONFIG}
      recordId={id}
      title={(doc) => (
        <span className="font-monospace">
          {doc?.order_no || 'Sales Order'}
          {doc?.amendment_no ? ` · A${doc.amendment_no}` : ''}
        </span>
      )}
      subtitle={(doc) =>
        doc
          ? `${labelOf(ORDER_TYPES, doc.order_type)} · ${doc.customer_name}`
          : 'Sales Management'
      }
      status={(doc) => doc?.status}
      status_display={(doc) => labelOf(ORDER_STATUSES, doc?.status)}
      EditModal={SalesOrderModal}
      onUpdateSuccess={(reload) => refreshAll(reload)}
      onSignatorySuccess={(reload) => refreshAll(reload)}
      beforeSections={({ record: doc, can }) => {
        if (!doc) return null;
        const amendable = ['APPROVED', 'PARTIALLY_DELIVERED', 'ON_HOLD'].includes(
          doc.status
        );
        const shortages = availability.filter((a) => Number(a.shortage) > 0);
        const canOverrideCredit = Boolean(
          can?.overrideCredit || can?.['override-credit']
        );
        return (
          <>
            {doc.status === 'CREDIT_HOLD' && (
              <Alert variant="warning" className="fs-13 mb-3">
                <strong>On credit hold.</strong> {doc.credit_message}{' '}
                {canOverrideCredit
                  ? 'You may release it.'
                  : 'Someone with the credit override permission has to release it, or reduce the order.'}
              </Alert>
            )}
            {shortages.length > 0 && amendable && (
              <Alert variant="info" className="fs-13 mb-3">
                {shortages.length} line(s) could not be fully reserved — see
                Stock.
              </Alert>
            )}
          </>
        );
      }}
      headerExtra={({ record: doc, can, openEdit }) => {
        if (!doc) return null;
        const status = doc.status;
        const editable = ['DRAFT', 'REJECTED', 'CREDIT_HOLD'].includes(status);
        const amendable = ['APPROVED', 'PARTIALLY_DELIVERED', 'ON_HOLD'].includes(
          status
        );
        const open = ['APPROVED', 'PARTIALLY_DELIVERED'].includes(status);
        const nothingDone = (doc.lines || []).every(
          (l) =>
            Number(l.delivered_quantity) === 0 &&
            Number(l.invoiced_quantity) === 0
        );
        const canOverrideCredit = Boolean(
          can?.overrideCredit || can?.['override-credit']
        );

        const button = (key, label, variant, icon, onClick) => (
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
              button(
                'pdf',
                'Confirmation',
                'secondary',
                'solar:printer-minimalistic-broken',
                () =>
                  openDocumentPdf(
                    { source: PDF_SOURCES.salesOrder, id: doc.id },
                    (m) => showToast(m, 'danger')
                  )
              )}
            {doc.order_type !== 'INTERNAL_PROJECT' &&
              can?.export &&
              button(
                'proforma',
                'Proforma',
                'secondary',
                'solar:printer-minimalistic-broken',
                () =>
                  openDocumentPdf(
                    { source: PDF_SOURCES.proforma, id: doc.id },
                    (m) => showToast(m, 'danger')
                  )
              )}
            {(editable || amendable) &&
              can?.update &&
              button(
                'edit',
                amendable ? 'Amend' : 'Edit',
                'warning',
                'solar:pen-2-broken',
                openEdit
              )}
            {doc.order_type !== 'INTERNAL_PROJECT' &&
              !['CANCELLED', 'CLOSED'].includes(status) &&
              can?.update &&
              button(
                'advance',
                'Link Advance',
                'info',
                'solar:wallet-money-broken',
                advanceModal.show
              )}
            {status === 'DRAFT' &&
              can?.delete &&
              button(
                'delete',
                'Delete',
                'danger',
                'solar:trash-bin-trash-broken',
                () => setConfirm('delete')
              )}
            {nothingDone &&
              !['CANCELLED', 'CLOSED', 'DELIVERED', 'PENDING_APPROVAL'].includes(
                status
              ) &&
              can?.cancel &&
              button(
                'cancel',
                'Cancel',
                'danger',
                'solar:close-circle-broken',
                () => setReason('cancel')
              )}
            {amendable &&
              can?.close &&
              button('close', 'Close', 'danger', 'solar:lock-keyhole-broken', () =>
                setReason('close')
              )}
            {open &&
              can?.hold &&
              button('hold', 'Hold', 'warning', 'solar:pause-circle-broken', () =>
                setReason('hold')
              )}
            {status === 'ON_HOLD' &&
              can?.hold &&
              button(
                'unhold',
                'Lift Hold',
                'success',
                'solar:play-circle-broken',
                () => setConfirm('unhold')
              )}
            {doc.order_type === 'BLANKET' &&
              open &&
              can?.create &&
              button(
                'calloff',
                'Call-off',
                'primary',
                'solar:cart-plus-broken',
                () => {
                  salesOrderCrudApi
                    .getLookups(company || doc.company)
                    .then((r) => setWarehouses(r?.data?.warehouses || []))
                    .catch(() => setWarehouses([]));
                  callOffModal.show();
                }
              )}
            {open &&
              !['SERVICE', 'BLANKET'].includes(doc.order_type) &&
              canDeliver?.create &&
              button(
                'deliver',
                'Create Delivery',
                'primary',
                'solar:delivery-broken',
                () => {
                  loadDeliveryLookups(company || doc.company);
                  deliveryModal.show();
                }
              )}
            {[
              'APPROVED',
              'PARTIALLY_DELIVERED',
              'DELIVERED',
              'ON_HOLD',
              'CLOSED',
            ].includes(status) &&
              !['INTERNAL_PROJECT', 'BLANKET'].includes(doc.order_type) &&
              canInvoice?.create &&
              button(
                'invoice',
                'Create Invoice',
                'primary',
                'solar:bill-list-broken',
                invoiceModal.show
              )}
            {status === 'CREDIT_HOLD' &&
              canOverrideCredit &&
              button(
                'release',
                'Release Credit',
                'success',
                'solar:shield-check-broken',
                () => setReason('release')
              )}
            {['DRAFT', 'REJECTED'].includes(status) &&
              can?.submit &&
              button(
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
        const shortages = availability.filter((a) => Number(a.shortage) > 0);
        const makeCell = (line) => {
          if (line.fulfilment !== 'MAKE_TO_ORDER') return '—';
          const openLine =
            ['APPROVED', 'PARTIALLY_DELIVERED'].includes(doc?.status) &&
            Number(line.open_quantity) > 0;
          return openLine && canProduce?.create ? (
            <AppButton
              size="sm"
              variant="soft-primary"
              icon="solar:factory-broken"
              onClick={() => setMtoLine(line)}
            >
              Make
            </AppButton>
          ) : (
            'Make to order'
          );
        };

        const LinesTab = () => (
          <DocumentLinesTable
            lines={doc.lines || []}
            extra={[
              {
                key: 'wh',
                label: 'Warehouse',
                render: (l) => l.warehouse_name || '—',
              },
              {
                key: 'delivered',
                label: 'Delivered',
                align: 'end',
                render: (l) => Number(l.delivered_quantity),
              },
              {
                key: 'open',
                label: 'Open',
                align: 'end',
                render: (l) => Number(l.open_quantity),
              },
              { key: 'make', label: 'Production', render: makeCell },
            ]}
          />
        );

        const StockTab = () => (
          <Table bordered size="sm" className="fs-13 mb-0">
            <thead className="table-light">
              <tr>
                <th>Item</th>
                <th>Warehouse</th>
                <th className="text-end">Needed (base)</th>
                <th className="text-end">Reserved</th>
                <th className="text-end">Available to promise</th>
                <th className="text-end">Shortage</th>
              </tr>
            </thead>
            <tbody>
              {availability.map((a) => (
                <tr key={a.line}>
                  <td>
                    {a.item}
                    {a.fulfilment === 'MAKE_TO_ORDER' ? ' (make to order)' : ''}
                  </td>
                  <td>{a.warehouse || '—'}</td>
                  <td className="text-end font-monospace">
                    {Number(a.base_quantity_needed)}
                  </td>
                  <td className="text-end font-monospace">
                    {Number(a.reserved_quantity)}
                  </td>
                  <td className="text-end font-monospace">
                    {a.available_to_promise === null
                      ? '—'
                      : Number(a.available_to_promise)}
                  </td>
                  <td
                    className={`text-end font-monospace ${Number(a.shortage) > 0 ? 'text-danger fw-semibold' : ''}`}
                  >
                    {Number(a.shortage)}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        );

        const AdvancesTab = () =>
          (doc.advances || []).length === 0 ? (
            <div className="text-muted fs-13">No advances linked.</div>
          ) : (
            <Table bordered size="sm" className="fs-13 mb-0">
              <thead className="table-light">
                <tr>
                  <th>Receipt</th>
                  <th>Date</th>
                  <th className="text-end">Receipt Amount</th>
                  <th className="text-end">Linked</th>
                  <th className="text-end">Adjusted</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {doc.advances.map((a) => (
                  <tr key={a.id}>
                    <td className="font-monospace">{a.receipt_no}</td>
                    <td>{a.receipt_date}</td>
                    <td className="text-end font-monospace">
                      {money(a.receipt_amount)}
                    </td>
                    <td className="text-end font-monospace">{money(a.amount)}</td>
                    <td className="text-end font-monospace">
                      {money(a.adjusted_amount)}
                    </td>
                    <td className="text-center">
                      {Number(a.adjusted_amount) === 0 && can?.update && (
                        <AppButton
                          size="sm"
                          variant="link"
                          className="text-danger p-0"
                          onClick={async () => {
                            try {
                              await salesOrderCrudApi.postAction(
                                id,
                                'unlink-advance',
                                { link: a.id }
                              );
                              showToast('Advance unlinked', 'success');
                              await refreshAll(reload);
                            } catch (err) {
                              showToast(err.message, 'danger');
                            }
                          }}
                        >
                          Unlink
                        </AppButton>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          );

        const DeliveriesTab = () =>
          deliveries.length === 0 ? (
            <div className="text-muted fs-13">No deliveries yet.</div>
          ) : (
            <Table size="sm" className="fs-13 mb-0">
              <tbody>
                {deliveries.map((d) => (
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
                    <td className="text-end font-monospace">
                      {money(d.cogs_amount)}
                    </td>
                    <td className="text-end">
                      <StatusBadge
                        value={d.status}
                        status_display={labelOf(DELIVERY_STATUSES, d.status)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          );

        const InvoicesTab = () =>
          invoices.length === 0 ? (
            <div className="text-muted fs-13">No invoices yet.</div>
          ) : (
            <Table size="sm" className="fs-13 mb-0">
              <tbody>
                {invoices.map((v) => (
                  <tr
                    key={v.id}
                    className="cursor-pointer"
                    onClick={() =>
                      goTo(
                        `/sales-management/sales-invoices/${v.id}`,
                        doc.company
                      )
                    }
                  >
                    <td className="font-monospace">{v.invoice_no}</td>
                    <td>{v.document_date}</td>
                    <td className="text-end font-monospace">
                      {money(v.grand_total)}
                    </td>
                    <td className="text-end font-monospace">
                      open {money(v.open_amount)}
                    </td>
                    <td className="text-end">
                      <StatusBadge
                        value={v.status}
                        status_display={labelOf(INVOICE_STATUSES, v.status)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          );

        const CalloffsTab = () => (
          <Table size="sm" className="fs-13 mb-0">
            <tbody>
              {(doc.call_offs || []).map((o) => (
                <tr
                  key={o.id}
                  className="cursor-pointer"
                  onClick={() =>
                    goTo(`/sales-management/sales-orders/${o.id}`, doc.company)
                  }
                >
                  <td className="font-monospace">{o.order_no}</td>
                  <td className="text-end font-monospace">
                    {money(o.grand_total)}
                  </td>
                  <td className="text-end">
                    <StatusBadge
                      value={o.status}
                      status_display={labelOf(ORDER_STATUSES, o.status)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        );

        const tabs = [
          {
            key: 'lines',
            label: 'Lines',
            icon: 'solar:list-check-broken',
            badge: (doc.lines || []).length,
            component: LinesTab,
          },
          {
            key: 'stock',
            label: 'Stock',
            icon: 'solar:box-broken',
            badge: shortages.length,
            component: StockTab,
          },
          {
            key: 'advances',
            label: 'Advances',
            icon: 'solar:wallet-money-broken',
            badge: (doc.advances || []).length,
            component: AdvancesTab,
          },
          ...(canDeliver?.view
            ? [
                {
                  key: 'deliveries',
                  label: 'Deliveries',
                  icon: 'solar:delivery-broken',
                  badge: deliveries.length,
                  component: DeliveriesTab,
                },
              ]
            : []),
          ...(canInvoice?.view && doc.order_type !== 'INTERNAL_PROJECT'
            ? [
                {
                  key: 'invoices',
                  label: 'Invoices',
                  icon: 'solar:bill-list-broken',
                  badge: invoices.length,
                  component: InvoicesTab,
                },
              ]
            : []),
          ...(doc.order_type === 'BLANKET'
            ? [
                {
                  key: 'calloffs',
                  label: 'Call-offs',
                  icon: 'solar:cart-plus-broken',
                  badge: (doc.call_offs || []).length,
                  component: CalloffsTab,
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
            <Col xs={12} data-guide="sales-orders/detail.tabs">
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
          <LinkAdvanceModal
            show={advanceModal.open}
            onHide={advanceModal.hide}
            orderId={doc?.id}
            onDone={() => {
              advanceModal.hide();
              refreshAll(reload);
            }}
          />
          <PickLinesModal
            show={callOffModal.open}
            onHide={callOffModal.hide}
            title={`Call-off from ${doc?.order_no || ''}`}
            submitLabel="Create Call-off"
            warehouses={warehouses}
            lines={(doc?.lines || []).map((l) => ({
              id: l.id,
              item_name: l.item_name,
              uom_symbol: l.uom_symbol,
              left: l.call_off_remaining,
            }))}
            onSubmit={async ({ lines, warehouse }) => {
              try {
                const res = await salesOrderCrudApi.postAction(id, 'call-off', {
                  lines,
                  warehouse,
                });
                showToast(res?.message || 'Call-off created', 'success');
                callOffModal.hide();
                goTo(
                  `/sales-management/sales-orders/${res.data.id}`,
                  doc?.company
                );
              } catch (err) {
                showToast(
                  err?.message || 'Could not create a call-off',
                  'danger'
                );
              }
            }}
          />
          <PickLinesModal
            show={deliveryModal.open && deliverable !== null}
            onHide={deliveryModal.hide}
            title={`Delivery against ${doc?.order_no || ''}`}
            submitLabel="Create Draft Delivery"
            warehouses={warehouses}
            emptyText="Nothing is left to deliver."
            lines={(deliverable || []).map((l) => ({
              id: l.id,
              item_name: l.item_name,
              uom_symbol: l.uom_symbol,
              left: l.left,
            }))}
            onSubmit={async ({ lines, warehouse }) => {
              try {
                const res = await deliveryCrudApi.fromOrder({
                  sales_order: id,
                  lines,
                  warehouse,
                });
                showToast(res?.message || 'Delivery created', 'success');
                deliveryModal.hide();
                goTo(
                  `/sales-management/deliveries/${res.data.id}`,
                  doc?.company
                );
              } catch (err) {
                showToast(
                  err?.message || 'Could not create the delivery',
                  'danger'
                );
              }
            }}
          />
          <NewInvoiceModal
            show={invoiceModal.open}
            onHide={invoiceModal.hide}
            companyId={company || doc?.company}
            initialOrder={doc?.id}
            onCreated={(invoice) => {
              invoiceModal.hide();
              goTo(
                `/sales-management/sales-invoices/${invoice.id}`,
                doc?.company
              );
            }}
          />
          <ReasonModal
            show={Boolean(reason)}
            onHide={() => setReason(null)}
            title={reason ? ORDER_REASONS[reason].title : ''}
            submitLabel={reason ? ORDER_REASONS[reason].label : ''}
            variant={reason ? ORDER_REASONS[reason].variant : 'primary'}
            message={reason ? ORDER_REASONS[reason].message : ''}
            onSubmit={async ({ reason: text }) => {
              try {
                const res = await salesOrderCrudApi.postAction(
                  id,
                  ORDER_REASONS[reason].path,
                  { reason: text }
                );
                showToast(res?.message || 'Done', 'success');
                setReason(null);
                await refreshAll(reload);
              } catch (err) {
                showToast(err?.message || 'Action failed', 'danger');
              }
            }}
          />
          <ActionConfirmModal
            show={Boolean(confirm)}
            onHide={() => !busy && setConfirm(null)}
            onConfirm={() => runConfirm(doc, reload)}
            actionName={confirm ? ORDER_CONFIRM[confirm].label : ''}
            variant={confirm ? ORDER_CONFIRM[confirm].variant : 'primary'}
            icon={confirm ? ORDER_CONFIRM[confirm].icon : undefined}
            message={confirm ? ORDER_CONFIRM[confirm].message : ''}
            itemName={doc?.order_no}
            submitting={busy}
          />
          <OrderModal
            show={Boolean(mtoLine)}
            onHide={() => setMtoLine(null)}
            companyId={company || doc?.company}
            salesOrderLine={mtoLine}
            onSaved={(order) => {
              setMtoLine(null);
              if (order?.id) {
                router.push(
                  `/production-management/production-orders/${order.id}?company=${company || doc?.company}`
                );
              }
            }}
          />
        </>
      )}
    />
  );
}
