'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Col, Row, Table } from 'react-bootstrap';
import {
  AppButton,
  CrudDetailsPage,
  DetailsCard,
  FEATURE_KEYS,
  PERMISSIONS,
  StatusBadge,
  formatAmount,
  handleFormError,
  openPdfPreview,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import {
  ORDER_STATUSES,
  PDF_SOURCES,
  QUOTATION_STATUSES,
  labelOf,
} from '@/components/sales/salesHelpers';
import {
  quotationCrudApi,
  salesOrderCrudApi,
} from '../../_shared/salesO2cApi';
import SalesLinesSection from '../../_shared/SalesLinesSection';
import SalesPickLinesModal from '../../_shared/SalesPickLinesModal';
import { QUOTATIONS_CONFIG } from '../config/module.config';
import { QUOTATIONS_DETAIL_CONFIG } from '../config/detail.config';
import QuotationFormModal from '../modals/QuotationFormModal';

const QUOTATION_EXTRA_LINE_COLUMNS = [
  {
    key: 'ordered',
    label: 'Ordered',
    align: 'end',
    render: (l) => Number(l.ordered_quantity || 0),
  },
];

export default function QuotationDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const company = searchParams.get('company') || '';

  const { can: orderCan } = useFeaturePermissions(FEATURE_KEYS.SALES_ORDERS, [
    PERMISSIONS.CREATE,
  ]);

  const [warehouseCompany, setWarehouseCompany] = useState(company);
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

  const invalidateQuotation = useCallback(
    () =>
      queryClient.invalidateQueries({
        queryKey: [QUOTATIONS_CONFIG.queryKey],
      }),
    [queryClient]
  );

  const targetWarehouseCompany = warehouseCompany || company;

  const { data: warehouses = [] } = useQuery({
    queryKey: ['sales-order-warehouses', targetWarehouseCompany],
    queryFn: async () => {
      try {
        const r = await salesOrderCrudApi.getLookups(targetWarehouseCompany);
        return r?.data?.warehouses || [];
      } catch {
        return [];
      }
    },
    enabled: Boolean(convertModal.open && targetWarehouseCompany),
    staleTime: 5 * 60 * 1000,
  });

  const customHandlers = useMemo(
    () => ({
      export: () => {
        try {
          openPdfPreview({ source: PDF_SOURCES.quotation, id });
        } catch (err) {
          showToast(err?.message || 'Could not open the PDF.', 'danger');
        }
      },
      mark_lost: async (values, form) => {
        try {
          const res = await quotationCrudApi.postAction(id, 'mark-lost', {
            reason: values.reason,
            remarks: values.remarks || '',
          });
          showToast(res?.message || 'Quotation marked as lost', 'success');
          await invalidateQuotation();
        } catch (err) {
          handleFormError(err, form, 'Failed to mark quotation as lost.');
          throw err;
        }
      },
      revise: async () => {
        try {
          const res = await quotationCrudApi.postAction(id, 'revise');
          showToast(res?.message || 'Revision created', 'success');
          await invalidateQuotation();
          if (res?.data?.id) {
            goTo(`/sales-management/quotations/${res.data.id}`);
          }
        } catch (err) {
          showToast(err?.message || 'Action failed', 'danger');
          throw err;
        }
      },
      cancel: async () => {
        try {
          const res = await quotationCrudApi.postAction(id, 'cancel');
          showToast(res?.message || 'Quotation cancelled', 'success');
          await invalidateQuotation();
        } catch (err) {
          showToast(err?.message || 'Action failed', 'danger');
          throw err;
        }
      },
    }),
    [id, invalidateQuotation, goTo]
  );

  return (
    <CrudDetailsPage
      config={QUOTATIONS_CONFIG}
      api={quotationCrudApi}
      detailsConfig={QUOTATIONS_DETAIL_CONFIG}
      recordId={id}
      customHandlers={customHandlers}
      onDeleteSuccess={() => goTo('/sales-management/quotations')}
      title={(doc) => (
        <span className="font-monospace">{doc?.display_no || 'Quotation'}</span>
      )}
      subtitle={(doc) =>
        doc
          ? `${doc.customer_name} · ${formatAmount(doc.grand_total)}${doc.is_expired ? ' · expired' : ''}`
          : 'Sales Management'
      }
      status={(doc) => doc?.status}
      status_display={(doc) => labelOf(QUOTATION_STATUSES, doc?.status)}
      EditModal={QuotationFormModal}
      headerExtra={({ record: doc }) => {
        if (!doc) return null;
        const convertible =
          ['APPROVED', 'PARTIALLY_CONVERTED'].includes(doc.status) &&
          !doc.is_expired;
        if (!convertible || !orderCan?.create) return null;

        return (
          <AppButton
            variant="soft-success"
            size="sm"
            icon="solar:cart-check-broken"
            onClick={() => {
              setWarehouseCompany(company || doc.company);
              convertModal.show();
            }}
          >
            <span>Create Sales Order</span>
          </AppButton>
        );
      }}
      afterSections={({ record: doc }) => {
        if (!doc) return null;
        return (
          <Row className="gy-3 mb-3">
            <Col md={6}>
              <DetailsCard title="Revisions" className="h-100">
                <Col xs={12}>
                  <Table size="sm" className="fs-13 mb-0">
                    <tbody>
                      {(doc.revisions || []).map((r) => (
                        <tr
                          key={r.id}
                          className={
                            r.id === doc.id ? 'table-active' : 'cursor-pointer'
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
                            {formatAmount(r.grand_total)}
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
                              {formatAmount(o.grand_total)}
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
            <Col xs={12}>
              <SalesLinesSection
                title="Lines"
                lines={doc.lines || []}
                record={doc}
                extraColumns={QUOTATION_EXTRA_LINE_COLUMNS}
                guideId="quotations/detail.lines"
              />
            </Col>
          </Row>
        );
      }}
      extraModals={({ record: doc }) => (
        <SalesPickLinesModal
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
            const res = await salesOrderCrudApi.fromQuotation({
              quotation: doc.id,
              lines,
              warehouse,
            });
            showToast(res?.message || 'Sales order created', 'success');
            convertModal.hide();
            goTo(`/sales-management/sales-orders/${res.data.id}`, doc?.company);
          }}
        />
      )}
    />
  );
}
