'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { Card, CardBody, Col, Row, Table } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  DetailsCard,
  FEATURE_KEYS,
  PERMISSIONS,
  StatusBadge,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import QuotationModal from '@/components/sales/QuotationModal';
import {
  DocumentLinesTable,
  PickLinesModal,
  ReasonModal,
} from '@/components/sales/DocumentParts';
import { SalesTotals } from '@/components/sales/SalesLinesEditor';
import {
  ORDER_STATUSES,
  PDF_SOURCES,
  QUOTATION_STATUSES,
  labelOf,
  money,
  openDocumentPdf,
} from '@/components/sales/salesHelpers';
import {
  quotationCrudApi,
  salesOrderCrudApi,
} from '../../_shared/salesO2cApi';
import { QUOTATIONS_CONFIG } from '../config/module.config';
import {
  LOST_REASONS,
  QUOTATION_CONFIRM,
  QUOTATIONS_DETAIL_CONFIG,
} from '../config/detail.config';

export default function QuotationDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const company = searchParams.get('company') || '';

  const { can: orderCan } = useFeaturePermissions(FEATURE_KEYS.SALES_ORDERS, [
    PERMISSIONS.CREATE,
  ]);

  const [confirm, setConfirm] = useState(null);
  const [busy, setBusy] = useState(false);
  const [warehouses, setWarehouses] = useState([]);

  const lostModal = useModal();
  const convertModal = useModal();

  const goTo = useCallback(
    (path, docCompany) => {
      const targetCompany = company || docCompany || '';
      router.push(
        targetCompany ? `${path}?company=${targetCompany}` : path
      );
    },
    [company, router]
  );

  const loadWarehouses = useCallback(async (docCompany) => {
    if (!docCompany) return;
    try {
      const r = await salesOrderCrudApi.getLookups(docCompany);
      setWarehouses(r?.data?.warehouses || []);
    } catch {
      setWarehouses([]);
    }
  }, []);

  useEffect(() => {
    if (!convertModal.open) return;
    if (company) loadWarehouses(company);
  }, [convertModal.open, company, loadWarehouses]);

  const runConfirm = async (doc, reload) => {
    setBusy(true);
    try {
      if (confirm === 'delete') {
        await quotationCrudApi.delete(id);
        showToast('Quotation deleted', 'success');
        return goTo('/sales-management/quotations', doc?.company);
      }
      const res =
        confirm === 'submit'
          ? await quotationCrudApi.submitApproval(id)
          : await quotationCrudApi.postAction(id, confirm);
      showToast(res?.message || 'Done', 'success');
      setConfirm(null);
      if (confirm === 'revise' && res?.data?.id) {
        goTo(`/sales-management/quotations/${res.data.id}`, doc?.company);
      } else {
        await reload?.();
      }
    } catch (err) {
      showToast(err?.message || 'Action failed', 'danger');
    } finally {
      setBusy(false);
    }
  };

  return (
    <CrudDetailsPage
      config={QUOTATIONS_CONFIG}
      api={quotationCrudApi}
      detailsConfig={QUOTATIONS_DETAIL_CONFIG}
      recordId={id}
      title={(doc) => (
        <span className="font-monospace">{doc?.display_no || 'Quotation'}</span>
      )}
      subtitle={(doc) =>
        doc
          ? `${doc.customer_name} · ${money(doc.grand_total)}${doc.is_expired ? ' · expired' : ''}`
          : 'Sales Management'
      }
      status={(doc) => doc?.status}
      status_display={(doc) => labelOf(QUOTATION_STATUSES, doc?.status)}
      EditModal={QuotationModal}
      headerExtra={({ record: doc, can, reload, openEdit }) => {
        if (!doc) return null;
        const status = doc.status;
        const convertible =
          ['APPROVED', 'PARTIALLY_CONVERTED'].includes(status) &&
          !doc.is_expired;
        const nothingOrdered = (doc.lines || []).every(
          (l) => Number(l.ordered_quantity) === 0
        );
        const canMarkLost = Boolean(can?.markLost || can?.['mark-lost']);
        const actionKeys = [
          status === 'DRAFT' && can?.delete && 'delete',
          ['DRAFT', 'REJECTED', 'APPROVED'].includes(status) &&
            can?.cancel &&
            'cancel',
          ['APPROVED', 'REJECTED', 'LOST'].includes(status) &&
            nothingOrdered &&
            can?.revise &&
            'revise',
          doc.is_editable && can?.submit && 'submit',
        ].filter(Boolean);

        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            {can?.export && (
              <AppButton
                variant="soft-secondary"
                size="sm"
                icon="solar:printer-minimalistic-broken"
                onClick={() =>
                  openDocumentPdf(
                    { source: PDF_SOURCES.quotation, id: doc.id },
                    (msg) => showToast(msg, 'danger')
                  )
                }
              >
                <span>PDF</span>
              </AppButton>
            )}
            {doc.is_editable && can?.update && (
              <AppButton
                variant="soft-warning"
                size="sm"
                icon="solar:pen-2-broken"
                onClick={openEdit}
              >
                <span>Edit</span>
              </AppButton>
            )}
            {['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED'].includes(
              status
            ) &&
              nothingOrdered &&
              canMarkLost && (
                <AppButton
                  variant="soft-danger"
                  size="sm"
                  icon="solar:sad-circle-broken"
                  onClick={lostModal.show}
                >
                  <span>Mark Lost</span>
                </AppButton>
              )}
            {actionKeys.map((key) => (
              <AppButton
                key={key}
                variant={`soft-${QUOTATION_CONFIRM[key].variant}`}
                size="sm"
                icon={QUOTATION_CONFIRM[key].icon}
                onClick={() => setConfirm(key)}
              >
                <span>{QUOTATION_CONFIRM[key].label}</span>
              </AppButton>
            ))}
            {convertible && orderCan?.create && (
              <AppButton
                variant="soft-success"
                size="sm"
                icon="solar:cart-check-broken"
                onClick={() => {
                  loadWarehouses(company || doc.company);
                  convertModal.show();
                }}
              >
                <span>Create Sales Order</span>
              </AppButton>
            )}
          </div>
        );
      }}
      afterSections={({ record: doc }) => {
        if (!doc) return null;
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
            <Col lg={8}>
              <Row className="gy-3">
                <Col md={6}>
                  <DetailsCard title="Revisions" className="h-100">
                    <Col xs={12}>
                      <Table size="sm" className="fs-13 mb-0">
                        <tbody>
                          {(doc.revisions || []).map((r) => (
                            <tr
                              key={r.id}
                              className={
                                r.id === doc.id
                                  ? 'table-active'
                                  : 'cursor-pointer'
                              }
                              onClick={() =>
                                r.id !== doc.id &&
                                goTo(
                                  `/sales-management/quotations/${r.id}`,
                                  doc.company
                                )
                              }
                            >
                              <td>R{r.revision}</td>
                              <td>{r.document_date}</td>
                              <td className="text-end font-monospace">
                                {money(r.grand_total)}
                              </td>
                              <td className="text-end">
                                <StatusBadge
                                  value={r.status}
                                  status_display={labelOf(
                                    QUOTATION_STATUSES,
                                    r.status
                                  )}
                                />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    </Col>
                  </DetailsCard>
                </Col>
                <Col md={6}>
                  <DetailsCard title="Sales Orders" className="h-100">
                    <Col xs={12}>
                      {(doc.sales_orders || []).length === 0 ? (
                        <div className="text-muted fs-13">None yet.</div>
                      ) : (
                        <Table size="sm" className="fs-13 mb-0">
                          <tbody>
                            {doc.sales_orders.map((o) => (
                              <tr
                                key={o.id}
                                className="cursor-pointer"
                                onClick={() =>
                                  goTo(
                                    `/sales-management/sales-orders/${o.id}`,
                                    doc.company
                                  )
                                }
                              >
                                <td className="font-monospace">{o.order_no}</td>
                                <td>{o.document_date}</td>
                                <td className="text-end font-monospace">
                                  {money(o.grand_total)}
                                </td>
                                <td className="text-end">
                                  <StatusBadge
                                    value={o.status}
                                    status_display={labelOf(
                                      ORDER_STATUSES,
                                      o.status
                                    )}
                                  />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      )}
                    </Col>
                  </DetailsCard>
                </Col>
              </Row>
            </Col>
            <Col xs={12}>
              <Card
                className="border-0 shadow-sm"
                data-guide="quotations/detail.lines"
              >
                <CardBody className="p-3">
                  <h6 className="fw-bold mb-2">Lines</h6>
                  <DocumentLinesTable
                    lines={doc.lines || []}
                    extra={[
                      {
                        key: 'ordered',
                        label: 'Ordered',
                        align: 'end',
                        render: (l) => Number(l.ordered_quantity),
                      },
                    ]}
                  />
                </CardBody>
              </Card>
            </Col>
          </Row>
        );
      }}
      extraModals={({ record: doc, reload }) => (
        <>
          <ReasonModal
            show={lostModal.open}
            onHide={lostModal.hide}
            title="Mark Quotation Lost"
            submitLabel="Mark Lost"
            choices={LOST_REASONS}
            choiceLabel="Why was it lost?"
            reasonRequired={false}
            onSubmit={async ({ reason, choice }) => {
              try {
                await quotationCrudApi.postAction(id, 'mark-lost', {
                  reason: choice,
                  remarks: reason,
                });
                showToast('Quotation marked as lost', 'success');
                lostModal.hide();
                await reload?.();
              } catch (err) {
                showToast(err?.message || 'Action failed', 'danger');
              }
            }}
          />
          <PickLinesModal
            show={convertModal.open}
            onHide={convertModal.hide}
            title={`Create Sales Order from ${doc?.display_no || ''}`}
            submitLabel="Create Sales Order"
            warehouses={warehouses}
            lines={(doc?.lines || []).map((l) => ({
              id: l.id,
              item_name: l.item_name,
              uom_symbol: l.uom_symbol,
              left: l.remaining_quantity,
            }))}
            onSubmit={async ({ lines, warehouse }) => {
              try {
                const res = await salesOrderCrudApi.fromQuotation({
                  quotation: doc.id,
                  lines,
                  warehouse,
                });
                showToast(res?.message || 'Sales order created', 'success');
                convertModal.hide();
                goTo(
                  `/sales-management/sales-orders/${res.data.id}`,
                  doc?.company
                );
              } catch (err) {
                showToast(
                  err?.message || 'Could not create the order',
                  'danger'
                );
              }
            }}
          />
          <ActionConfirmModal
            show={Boolean(confirm)}
            onHide={() => !busy && setConfirm(null)}
            onConfirm={() => runConfirm(doc, reload)}
            actionName={confirm ? QUOTATION_CONFIRM[confirm].label : ''}
            variant={confirm ? QUOTATION_CONFIRM[confirm].variant : 'primary'}
            icon={confirm ? QUOTATION_CONFIRM[confirm].icon : undefined}
            message={confirm ? QUOTATION_CONFIRM[confirm].message : ''}
            itemName={doc?.display_no}
            submitting={busy}
          />
        </>
      )}
    />
  );
}
