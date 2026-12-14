'use client';

import React, { useCallback, useMemo } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Col, Row } from 'react-bootstrap';
import {
  AccountingTraceCard,
  CrudDetailsPage,
  CrudDocumentLinesSection,
  StatusBadge,
  VoucherLink,
  formatAmount,
  handleFormError,
  showToast,
  sumMoney,
} from '@/core';
import {
  productionOrderApi,
  productionReceiptApi,
} from '@/components/production/productionApi';
import {
  ISSUE_STATUSES,
  OUTPUT_ROLES,
  QC_STATES,
  RECEIPT_STATUSES,
  labelOf,
} from '@/components/production/productionHelpers';
import ProductionReceiptModal from '../../../production-orders/modals/ProductionReceiptModal';
import { PRODUCTION_EXECUTION_CONFIG } from '../../config/module.config';
import {
  PRODUCTION_RECEIPT_DETAIL_CONFIG,
  buildReceiptActions,
} from '../../config/detail.config';

const qty = (v) => Number(v || 0).toFixed(3);

export default function ProductionReceiptPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const company = useSearchParams().get('company') || '';

  const { data: orderRes } = useQuery({
    queryKey: ['prod-receipt-order', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const receipt = (await productionReceiptApi.detail(id))?.data;
      if (!receipt?.order) return null;
      return (await productionOrderApi.detail(receipt.order))?.data || null;
    },
  });

  const invalidateReceipt = useCallback(async () => {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: [PRODUCTION_EXECUTION_CONFIG.queryKey],
      }),
      queryClient.invalidateQueries({ queryKey: ['prod-receipt-order', id] }),
      queryClient.invalidateQueries({ queryKey: ['prod-receipt-detail', id] }),
    ]);
  }, [id, queryClient]);

  const actions = useMemo(
    () => buildReceiptActions({ hasOrder: Boolean(orderRes) }),
    [orderRes]
  );

  const customHandlers = useMemo(
    () => ({
      submit: async () => {
        try {
          const res = await productionReceiptApi.submitApproval(id);
          showToast(res?.message || 'Submitted for approval', 'success');
          await invalidateReceipt();
        } catch (err) {
          showToast(err?.message || 'Action failed', 'danger');
          throw err;
        }
      },
      qc_release: async () => {
        try {
          const res = await productionReceiptApi.postAction(id, 'qc-release');
          showToast(res?.message || 'QC released', 'success');
          await invalidateReceipt();
        } catch (err) {
          showToast(err?.message || 'Action failed', 'danger');
          throw err;
        }
      },
      qc_reject: async (values, form) => {
        try {
          const res = await productionReceiptApi.postAction(id, 'qc-reject', {
            reason: values.reason,
          });
          showToast(res?.message || 'QC rejected', 'success');
          await invalidateReceipt();
        } catch (err) {
          handleFormError(err, form, 'Failed to reject QC.');
          throw err;
        }
      },
      cancel: async (values, form) => {
        try {
          const res = await productionReceiptApi.postAction(id, 'cancel', {
            reason: values.reason,
          });
          showToast(res?.message || 'Receipt cancelled', 'success');
          await invalidateReceipt();
        } catch (err) {
          handleFormError(err, form, 'Failed to cancel receipt.');
          throw err;
        }
      },
    }),
    [id, invalidateReceipt]
  );

  const handleDeleteSuccess = useCallback(() => {
    const targetCompany = company || orderRes?.company || '';
    if (orderRes?.id) {
      router.push(
        targetCompany
          ? `/production-management/production-orders/${orderRes.id}?company=${targetCompany}`
          : `/production-management/production-orders/${orderRes.id}`
      );
      return;
    }
    router.push(
      targetCompany
        ? `/production-management/production-execution?company=${targetCompany}`
        : '/production-management/production-execution'
    );
  }, [company, orderRes?.company, orderRes?.id, router]);

  return (
    <CrudDetailsPage
      config={PRODUCTION_EXECUTION_CONFIG}
      api={productionReceiptApi}
      detailsConfig={PRODUCTION_RECEIPT_DETAIL_CONFIG}
      actions={actions}
      customHandlers={customHandlers}
      onDeleteSuccess={handleDeleteSuccess}
      recordId={id}
      title={(doc) => (
        <span className="font-monospace">
          {doc?.receipt_no || 'Production Receipt'}
        </span>
      )}
      subtitle={(doc) =>
        doc
          ? `Output of ${doc.order_no} · ${doc.order_item}`
          : 'Production Management'
      }
      status={(doc) => doc?.status}
      status_display={(doc) => labelOf(RECEIPT_STATUSES, doc?.status)}
      afterSections={({ record: doc }) => {
        if (!doc) return null;
        const posted = doc.status === 'POSTED' || doc.status === 'CANCELLED';
        const backflush = doc.backflush_issues || [];
        const lines = doc.lines || [];
        const docCompany = company || doc.company || '';

        const traceVouchers = [];
        if (doc.voucher) {
          traceVouchers.push({
            key: 'receipt-voucher',
            label: 'Receipt Voucher',
            voucher: doc.voucher,
          });
        }
        if (doc.reversal_voucher) {
          traceVouchers.push({
            key: 'reversal-voucher',
            label: 'Reversal Voucher',
            voucher: doc.reversal_voucher,
          });
        }
        backflush.forEach((bf) => {
          if (bf.voucher) {
            traceVouchers.push({
              key: `backflush-${bf.id}`,
              label: `Backflush (${bf.issue_no})`,
              voucher: bf.voucher,
            });
          }
        });

        const backflushColumns = [
          {
            key: 'issue_no',
            label: 'Issue No.',
            render: (v) => <span className="font-monospace">{v}</span>,
          },
          {
            key: 'voucher',
            label: 'Voucher',
            render: (v) => (
              <VoucherLink voucher={v} companyId={docCompany} />
            ),
          },
          {
            key: 'total_value',
            label: 'Value',
            align: 'end',
            render: (v) => (
              <span className="font-monospace">{formatAmount(v)}</span>
            ),
          },
          {
            key: 'status',
            label: 'Status',
            align: 'center',
            render: (v) => (
              <StatusBadge
                value={v}
                status_display={labelOf(ISSUE_STATUSES, v)}
              />
            ),
          },
        ];

        const outputColumns = [
          {
            key: 'item_name',
            label: 'Item',
            render: (_, l) => (
              <span>
                <span className="fw-semibold text-body">{l.item_name}</span>{' '}
                <span className="text-muted fs-11">{l.item_sku}</span>
              </span>
            ),
          },
          {
            key: 'role',
            label: 'Role',
            render: (v) => labelOf(OUTPUT_ROLES, v),
          },
          {
            key: 'quantity',
            label: 'Quantity',
            align: 'end',
            render: (v, l) => (
              <span className="font-monospace">
                {qty(v)} {l.uom_symbol || ''}
              </span>
            ),
          },
          {
            key: 'unit_value',
            label: 'Standard / unit',
            align: 'end',
            render: (v) => (
              <span className="font-monospace">
                {posted ? formatAmount(v) : '—'}
              </span>
            ),
          },
          {
            key: 'total_value',
            label: 'Value',
            align: 'end',
            render: (v) => (
              <span className="font-monospace fw-semibold">
                {formatAmount(v)}
              </span>
            ),
          },
          {
            key: 'batch_number',
            label: 'Batch',
            render: (v, l) => (
              <>
                {v || '—'}
                {l.serial_numbers?.length > 0 && (
                  <div className="text-muted fs-11">
                    {l.serial_numbers.join(', ')}
                  </div>
                )}
              </>
            ),
          },
          {
            key: 'qc_state',
            label: 'QC',
            align: 'center',
            render: (v) =>
              posted ? (
                <Badge
                  bg={`soft-${QC_STATES[v]?.variant || 'secondary'}`}
                  className={`text-${QC_STATES[v]?.variant || 'secondary'}`}
                >
                  {QC_STATES[v]?.label || v || '—'}
                </Badge>
              ) : (
                <span className="text-muted fs-12">
                  {doc.qc_required ? 'On approval' : '—'}
                </span>
              ),
          },
        ];

        const backflushTotal = sumMoney(backflush.map((i) => i.total_value));

        return (
          <Row className="gy-3">
            {traceVouchers.length > 0 && (
              <Col lg={5}>
                <AccountingTraceCard
                  title="Accounting & GL Trace"
                  vouchers={traceVouchers}
                  companyId={docCompany}
                  className="mb-0 h-100"
                />
              </Col>
            )}
            <Col lg={traceVouchers.length > 0 ? 7 : 12}>
              <CrudDocumentLinesSection
                mode="modal"
                title="Backflushed Components"
                titleIcon="solar:box-minimalistic-broken"
                lines={backflush}
                columns={backflushColumns}
                readOnly={true}
                showSerial={false}
                emptyText={
                  doc.status === 'POSTED'
                    ? 'Nothing was backflushed.'
                    : 'Backflush components are issued when the receipt is approved.'
                }
                className="mb-0 h-100"
              />
            </Col>
            <Col xs={12}>
              <CrudDocumentLinesSection
                mode="modal"
                title="Output"
                titleIcon="solar:box-broken"
                lines={lines}
                columns={outputColumns}
                readOnly={true}
                showSerial={false}
                emptyText="No output lines recorded."
                showTotals={lines.length > 0}
                totals={{ grandTotal: doc.total_value ?? 0 }}
                totalsProps={{
                  rows: [
                    {
                      key: 'output_lines',
                      label: 'Output Lines',
                      display: String(lines.length),
                    },
                    ...(backflush.length > 0
                      ? [
                          {
                            key: 'backflushed',
                            label: 'Backflushed Components',
                            value: backflushTotal,
                          },
                        ]
                      : []),
                  ],
                  totalLabel: 'Value at Standard',
                }}
                className="mb-0"
              />
            </Col>
          </Row>
        );
      }}
      extraModals={({ record: doc, editModal, reload }) =>
        orderRes && doc ? (
          <ProductionReceiptModal
            show={editModal.open}
            onHide={editModal.hide}
            order={orderRes}
            receiptId={doc.id}
            onSaved={async () => {
              editModal.hide();
              await invalidateReceipt();
              await reload?.();
            }}
          />
        ) : null
      }
    />
  );
}
