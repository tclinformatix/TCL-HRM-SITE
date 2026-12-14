'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Card, CardBody, Table } from 'react-bootstrap';
import {
  AppButton,
  CrudDetailsPage,
  CrudDocumentLinesSection,
  CrudTabs,
  FEATURE_KEYS,
  PERMISSIONS,
  StatusBadge,
  VoucherLink,
  WorkflowActionModal,
  formatAmount,
  handleFormError,
  openPdfPreview,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import { PDF_SOURCES } from '@/components/sales/salesHelpers';
import {
  operationLogApi,
  productionCostingApi,
  productionIssueApi,
  productionOrderApi,
  productionReceiptApi,
} from '@/components/production/productionApi';
import {
  ISSUE_KINDS,
  ISSUE_STATUSES,
  ORDER_STATUSES,
  OUTPUT_ROLES,
  RECEIPT_STATUSES,
  isActiveOrder,
  labelOf,
  outstandingQuantity,
} from '@/components/production/productionHelpers';
import { PRODUCTION_ORDERS_CONFIG } from '../config/module.config';
import {
  PRODUCTION_ORDERS_DETAIL_CONFIG,
  buildProductionOrderActions,
} from '../config/detail.config';
import ProductionOrderFormModal from '../modals/ProductionOrderFormModal';
import IssueMaterialsModal from '../modals/IssueMaterialsModal';
import OperationLogModal from '../modals/OperationLogModal';
import ProductionReceiptModal from '../modals/ProductionReceiptModal';
import OrderCostPanel from '../components/OrderCostPanel';

const BASE = '/production-management/production-orders';
const qty = (v) => Number(v || 0).toFixed(3);

export default function ProductionOrderDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const company = useSearchParams().get('company') || '';
  const queryClient = useQueryClient();

  const { can: execCan } = useFeaturePermissions(
    FEATURE_KEYS.PRODUCTION_EXECUTION,
    [PERMISSIONS.VIEW, PERMISSIONS.CREATE, PERMISSIONS.POST, PERMISSIONS.CANCEL]
  );
  const { can: costCan } = useFeaturePermissions(
    FEATURE_KEYS.PRODUCTION_COSTING,
    [PERMISSIONS.VIEW, PERMISSIONS.CLOSE, PERMISSIONS.REOPEN]
  );

  const [rowCancelTarget, setRowCancelTarget] = useState(null);
  const [rowCancelBusy, setRowCancelBusy] = useState(false);
  const [issueKind, setIssueKind] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const logModal = useModal();
  const receiptModal = useModal();

  const { data: records = { issues: [], logs: [], receipts: [] } } = useQuery({
    queryKey: ['prod-order-execution-records', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const [issues, logs, receipts] = await Promise.all([
        productionIssueApi.get({ order: id, page_size: 100 }),
        operationLogApi.get({ order: id, page_size: 100 }),
        productionReceiptApi.get({ order: id, page_size: 100 }),
      ]);
      return {
        issues: issues?.results || [],
        logs: logs?.results || [],
        receipts: receipts?.results || [],
      };
    },
  });

  const reloadAll = useCallback(
    async (reload) => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [PRODUCTION_ORDERS_CONFIG.queryKey],
        }),
        queryClient.invalidateQueries({
          queryKey: ['prod-order-execution-records', id],
        }),
        queryClient.invalidateQueries({
          queryKey: ['prod-order-cost', id],
        }),
      ]);
      if (typeof reload === 'function') {
        await reload();
      }
      setRefreshKey((k) => k + 1);
    },
    [id, queryClient]
  );

  const goTo = useCallback(
    (path, docCompany) => {
      const targetCompany = company || docCompany || '';
      router.push(targetCompany ? `${path}?company=${targetCompany}` : path);
    },
    [company, router]
  );

  const hasPostings = useMemo(
    () =>
      [...records.issues, ...records.logs, ...records.receipts].some((r) =>
        ['POSTED', 'PENDING_APPROVAL'].includes(r.status)
      ),
    [records.issues, records.logs, records.receipts]
  );

  const detailActions = useMemo(
    () => buildProductionOrderActions({ hasPostings }),
    [hasPostings]
  );

  const canByFeature = useMemo(
    () => ({
      [FEATURE_KEYS.PRODUCTION_COSTING]: costCan,
    }),
    [costCan]
  );

  const runOrderAction = useCallback(
    async (fn) => {
      try {
        const res = await fn();
        showToast(res?.message || 'Done', 'success');
        (res?.warnings || []).forEach((w) => showToast(w, 'warning'));
        await reloadAll();
      } catch (err) {
        showToast(err?.message || 'Action failed', 'danger');
        throw err;
      }
    },
    [reloadAll]
  );

  const customHandlers = useMemo(
    () => ({
      export: () => {
        try {
          openPdfPreview({ source: PDF_SOURCES.productionOrder, id });
        } catch (err) {
          showToast(err?.message || 'Could not open the PDF.', 'danger');
        }
      },
      submit: () => runOrderAction(() => productionOrderApi.submitApproval(id)),
      release: () =>
        runOrderAction(() => productionOrderApi.postAction(id, 'release')),
      complete: () =>
        runOrderAction(() => productionOrderApi.postAction(id, 'complete')),
      close: () => runOrderAction(() => productionCostingApi.close(id)),
      reopen: async (values, form) => {
        try {
          const res = await productionCostingApi.reopen(id, values.reason);
          showToast(res?.message || 'Order reopened', 'success');
          await reloadAll();
        } catch (err) {
          handleFormError(err, form, 'Failed to reopen order.');
          throw err;
        }
      },
      cancel: async (values, form) => {
        try {
          const res = await productionOrderApi.postAction(id, 'cancel', {
            reason: values.reason,
          });
          showToast(res?.message || 'Order cancelled', 'success');
          await reloadAll();
        } catch (err) {
          handleFormError(err, form, 'Failed to cancel order.');
          throw err;
        }
      },
    }),
    [id, runOrderAction, reloadAll]
  );

  const handleRowCancel = async (values, form) => {
    if (!rowCancelTarget) return;
    setRowCancelBusy(true);
    try {
      const { kind, record } = rowCancelTarget;
      const res =
        kind === 'issue'
          ? await productionIssueApi.postAction(record.id, 'cancel', {
              reason: values.reason,
            })
          : await operationLogApi.postAction(record.id, 'cancel', {
              reason: values.reason,
            });
      showToast(res?.message || 'Cancelled', 'success');
      setRowCancelTarget(null);
      await reloadAll();
    } catch (err) {
      handleFormError(err, form, 'Action failed');
      throw err;
    } finally {
      setRowCancelBusy(false);
    }
  };

  const postIssue = async (issue, reload) => {
    try {
      const res = await productionIssueApi.postAction(issue.id, 'post');
      showToast(res?.message || 'Posted', 'success');
      await reloadAll(reload);
    } catch (err) {
      showToast(err?.message || 'Post failed', 'danger');
    }
  };

  return (
    <CrudDetailsPage
      config={PRODUCTION_ORDERS_CONFIG}
      api={productionOrderApi}
      detailsConfig={PRODUCTION_ORDERS_DETAIL_CONFIG}
      actions={detailActions}
      canByFeature={canByFeature}
      customHandlers={customHandlers}
      recordId={id}
      onDeleteSuccess={() => goTo(BASE)}
      title={(doc) => (
        <span className="font-monospace">
          {doc?.order_no || 'Production Order'}
        </span>
      )}
      subtitle={(doc) =>
        doc
          ? `${qty(doc.quantity)} ${doc.uom_symbol} of ${doc.item_name}`
          : 'Production Management'
      }
      status={(doc) => doc?.status}
      status_display={(doc) => labelOf(ORDER_STATUSES, doc?.status)}
      EditModal={ProductionOrderFormModal}
      onUpdateSuccess={() => reloadAll()}
      onSignatorySuccess={() => reloadAll()}
      headerExtra={({ record: doc }) => {
        if (!doc) return null;
        if (!isActiveOrder(doc.status) || !execCan?.create) return null;

        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            <AppButton
              variant="soft-secondary"
              size="sm"
              icon="solar:undo-left-broken"
              onClick={() => setIssueKind('RETURN')}
            >
              <span>Return</span>
            </AppButton>
            <AppButton
              variant="soft-primary"
              size="sm"
              icon="solar:box-minimalistic-broken"
              onClick={() => setIssueKind('ISSUE')}
            >
              <span>Issue</span>
            </AppButton>
            {(doc.operations || []).length > 0 && (
              <AppButton
                variant="soft-primary"
                size="sm"
                icon="solar:clock-circle-broken"
                onClick={logModal.show}
              >
                <span>Log Hours</span>
              </AppButton>
            )}
            <AppButton
              variant="soft-success"
              size="sm"
              icon="solar:inbox-in-broken"
              onClick={receiptModal.show}
            >
              <span>Receive Output</span>
            </AppButton>
          </div>
        );
      }}
      afterSections={({ record: doc, can, reload }) => {
        if (!doc) return null;
        const active = isActiveOrder(doc.status);
        const docCompany = company || doc.company;
        const components = doc.components || [];
        const operations = doc.operations || [];
        const outputs = doc.outputs || [];

        const componentColumns = [
          {
            key: 'item_name',
            label: 'Component',
            render: (_, c) => (
              <span>
                <span className="fw-semibold text-body">{c.item_name}</span>{' '}
                <span className="text-muted fs-11">{c.item_sku}</span>
                {c.operation_sequence && (
                  <span className="text-muted fs-11">
                    {' '}
                    · op {c.operation_sequence}
                  </span>
                )}
              </span>
            ),
          },
          {
            key: 'issue_method',
            label: 'Issue',
            render: (v) =>
              v === 'BACKFLUSH' ? (
                <Badge bg="soft-info" className="text-info">
                  Backflush
                </Badge>
              ) : (
                'Manual'
              ),
          },
          {
            key: 'required_quantity',
            label: 'Required',
            align: 'end',
            render: (v, c) => (
              <span className="font-monospace">
                {qty(v)} {c.uom_symbol}
              </span>
            ),
          },
          {
            key: 'reserved_quantity',
            label: 'Held',
            align: 'end',
            render: (v) => <span className="font-monospace">{qty(v)}</span>,
          },
          {
            key: 'issued_quantity',
            label: 'Issued (net)',
            align: 'end',
            render: (v) => <span className="font-monospace">{qty(v)}</span>,
          },
          {
            key: 'outstanding',
            label: 'Outstanding',
            align: 'end',
            render: (_, c) => (
              <span className="font-monospace">
                {qty(outstandingQuantity(c))}
              </span>
            ),
          },
          {
            key: 'std_unit_cost',
            label: 'Std Cost / unit',
            align: 'end',
            render: (v) => (
              <span className="font-monospace">
                {doc.released_at ? formatAmount(v) : '—'}
              </span>
            ),
          },
          {
            key: 'issued_value',
            label: 'Issued Value',
            align: 'end',
            render: (v) => (
              <span className="font-monospace">{formatAmount(v)}</span>
            ),
          },
        ];

        const operationColumns = [
          {
            key: 'name',
            label: 'Operation',
            render: (v, o) => (
              <span>
                {o.sequence} · {v}
                {o.is_milestone && (
                  <Badge bg="soft-primary" className="text-primary ms-1">
                    Milestone
                  </Badge>
                )}
              </span>
            ),
          },
          {
            key: 'work_center_name',
            label: 'Work Center',
            render: (v, o) => (
              <span>
                {v}{' '}
                <span className="text-muted fs-11">{o.work_center_code}</span>
              </span>
            ),
          },
          {
            key: 'planned_hours',
            label: 'Planned h',
            align: 'end',
            render: (v) => <span className="font-monospace">{Number(v)}</span>,
          },
          {
            key: 'actual_labour_hours',
            label: 'Labour h',
            align: 'end',
            render: (v) => <span className="font-monospace">{Number(v)}</span>,
          },
          {
            key: 'actual_machine_hours',
            label: 'Machine h',
            align: 'end',
            render: (v) => <span className="font-monospace">{Number(v)}</span>,
          },
          {
            key: 'output_quantity',
            label: 'Output',
            align: 'end',
            render: (v) => <span className="font-monospace">{qty(v)}</span>,
          },
          {
            key: 'std_total',
            label: 'Standard',
            align: 'end',
            render: (v) => (
              <span className="font-monospace">{formatAmount(v)}</span>
            ),
          },
          {
            key: 'absorbed_total',
            label: 'Absorbed',
            align: 'end',
            render: (v) => (
              <span className="font-monospace">{formatAmount(v)}</span>
            ),
          },
        ];

        const outputColumns = [
          {
            key: 'item_name',
            label: 'Item',
            render: (_, o) => (
              <span>
                <span className="fw-semibold text-body">{o.item_name}</span>{' '}
                <span className="text-muted fs-11">{o.item_sku}</span>
              </span>
            ),
          },
          {
            key: 'role',
            label: 'Role',
            render: (v, o) =>
              `${labelOf(OUTPUT_ROLES, v)}${o.role === 'CO_PRODUCT' ? ` · ${Number(o.cost_share_percent)}%` : ''}`,
          },
          {
            key: 'planned_quantity',
            label: 'Planned',
            align: 'end',
            render: (v, o) => (
              <span className="font-monospace">
                {qty(v)} {o.uom_symbol}
              </span>
            ),
          },
          {
            key: 'received_quantity',
            label: 'Received',
            align: 'end',
            render: (v) => <span className="font-monospace">{qty(v)}</span>,
          },
          {
            key: 'std_unit_value',
            label: 'Standard / unit',
            align: 'end',
            render: (v) => (
              <span className="font-monospace">
                {doc.released_at ? formatAmount(v) : '—'}
              </span>
            ),
          },
          {
            key: 'received_value',
            label: 'Received Value',
            align: 'end',
            render: (v) => (
              <span className="font-monospace">{formatAmount(v)}</span>
            ),
          },
        ];

        function ComponentsTab() {
          return (
            <CrudDocumentLinesSection
              mode="modal"
              title="Components"
              titleIcon="solar:box-broken"
              lines={components}
              columns={componentColumns}
              readOnly={true}
              showSerial={false}
              emptyText="No components on this order."
              className="mb-0"
            />
          );
        }

        function OperationsTab() {
          return (
            <CrudDocumentLinesSection
              mode="modal"
              title="Operations"
              titleIcon="solar:settings-minimalistic-broken"
              lines={operations}
              columns={operationColumns}
              readOnly={true}
              showSerial={false}
              emptyText="The BOM has no routing."
              className="mb-0"
            />
          );
        }

        function OutputsTab() {
          return (
            <CrudDocumentLinesSection
              mode="modal"
              title="Outputs"
              titleIcon="solar:inbox-in-broken"
              lines={outputs}
              columns={outputColumns}
              readOnly={true}
              showSerial={false}
              emptyText="No planned outputs on this order."
              className="mb-0"
            />
          );
        }

        function IssuesTab() {
          return (
            <Card className="border-0 shadow-sm mb-0">
              <CardBody className="p-3">
                <div className="table-responsive">
                  <Table
                    bordered
                    hover
                    size="sm"
                    className="align-middle fs-13 mb-0"
                  >
                    <thead className="table-light">
                      <tr>
                        <th>No.</th>
                        <th>Kind</th>
                        <th>Date</th>
                        <th>Lines</th>
                        <th className="text-end">Value</th>
                        <th>Voucher</th>
                        <th className="text-center">Status</th>
                        <th style={{ width: 150 }} />
                      </tr>
                    </thead>
                    <tbody>
                      {records.issues.map((i) => (
                        <tr key={i.id}>
                          <td className="font-monospace">
                            {i.issue_no}
                            {i.receipt_no && (
                              <div className="text-muted fs-11">
                                backflush · {i.receipt_no}
                              </div>
                            )}
                          </td>
                          <td>{labelOf(ISSUE_KINDS, i.kind)}</td>
                          <td>{i.issue_date}</td>
                          <td className="fs-12">
                            {(i.lines || [])
                              .map(
                                (l) =>
                                  `${l.item_name} ${qty(l.quantity)} ${l.uom_symbol}`
                              )
                              .join(', ')}
                          </td>
                          <td className="text-end font-monospace">
                            {formatAmount(i.total_value)}
                          </td>
                          <td>
                            <VoucherLink
                              voucher={i.voucher}
                              companyId={docCompany}
                            />
                          </td>
                          <td className="text-center">
                            <StatusBadge
                              value={i.status}
                              status_display={labelOf(ISSUE_STATUSES, i.status)}
                            />
                          </td>
                          <td className="text-end">
                            <div className="d-flex gap-1 justify-content-end">
                              {i.status !== 'CANCELLED' &&
                                !i.receipt &&
                                active &&
                                execCan?.cancel && (
                                  <AppButton
                                    size="sm"
                                    variant="soft-danger"
                                    onClick={() =>
                                      setRowCancelTarget({
                                        kind: 'issue',
                                        record: i,
                                      })
                                    }
                                  >
                                    Cancel
                                  </AppButton>
                                )}
                              {i.status === 'DRAFT' &&
                                active &&
                                execCan?.post && (
                                  <AppButton
                                    size="sm"
                                    variant="soft-success"
                                    onClick={() => postIssue(i, reload)}
                                  >
                                    Post
                                  </AppButton>
                                )}
                            </div>
                          </td>
                        </tr>
                      ))}
                      {!records.issues.length && (
                        <tr>
                          <td colSpan={8} className="text-center text-muted">
                            Nothing issued yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </Table>
                </div>
              </CardBody>
            </Card>
          );
        }

        function LogsTab() {
          return (
            <Card className="border-0 shadow-sm mb-0">
              <CardBody className="p-3">
                <div className="table-responsive">
                  <Table
                    bordered
                    hover
                    size="sm"
                    className="align-middle fs-13 mb-0"
                  >
                    <thead className="table-light">
                      <tr>
                        <th>No.</th>
                        <th>Date</th>
                        <th>Operation</th>
                        <th className="text-end">Labour h</th>
                        <th className="text-end">Machine h</th>
                        <th className="text-end">Output</th>
                        <th className="text-end">Absorbed</th>
                        <th>Voucher</th>
                        <th className="text-center">Status</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {records.logs.map((l) => (
                        <tr key={l.id}>
                          <td className="font-monospace">{l.log_no}</td>
                          <td>{l.log_date}</td>
                          <td>
                            {l.operation_sequence} · {l.operation_name}{' '}
                            <span className="text-muted fs-11">
                              {l.work_center_name}
                            </span>
                          </td>
                          <td className="text-end font-monospace">
                            {Number(l.labour_hours)}
                          </td>
                          <td className="text-end font-monospace">
                            {Number(l.machine_hours)}
                          </td>
                          <td className="text-end font-monospace">
                            {qty(l.output_quantity)}
                          </td>
                          <td className="text-end font-monospace">
                            {formatAmount(l.total_amount)}
                          </td>
                          <td>
                            <VoucherLink
                              voucher={l.voucher}
                              companyId={docCompany}
                            />
                          </td>
                          <td className="text-center">
                            <StatusBadge value={l.status} />
                          </td>
                          <td className="text-end">
                            {l.status === 'POSTED' &&
                              active &&
                              execCan?.cancel && (
                                <AppButton
                                  size="sm"
                                  variant="soft-danger"
                                  onClick={() =>
                                    setRowCancelTarget({
                                      kind: 'log',
                                      record: l,
                                    })
                                  }
                                >
                                  Cancel
                                </AppButton>
                              )}
                          </td>
                        </tr>
                      ))}
                      {!records.logs.length && (
                        <tr>
                          <td colSpan={10} className="text-center text-muted">
                            No hours logged yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </Table>
                </div>
              </CardBody>
            </Card>
          );
        }

        function ReceiptsTab() {
          return (
            <Card className="border-0 shadow-sm mb-0">
              <CardBody className="p-3">
                <div className="table-responsive">
                  <Table
                    bordered
                    hover
                    size="sm"
                    className="align-middle fs-13 mb-0"
                  >
                    <thead className="table-light">
                      <tr>
                        <th>No.</th>
                        <th>Date</th>
                        <th>QC</th>
                        <th className="text-end">Value</th>
                        <th className="text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {records.receipts.map((r) => (
                        <tr
                          key={r.id}
                          className="cursor-pointer"
                          onClick={() =>
                            goTo(
                              `/production-management/production-execution/receipts/${r.id}`,
                              doc.company
                            )
                          }
                        >
                          <td className="font-monospace text-primary">
                            {r.receipt_no}
                          </td>
                          <td>{r.receipt_date}</td>
                          <td>{r.qc_required ? 'Required' : '—'}</td>
                          <td className="text-end font-monospace">
                            {formatAmount(r.total_value)}
                          </td>
                          <td className="text-center">
                            <StatusBadge
                              value={r.status}
                              status_display={labelOf(
                                RECEIPT_STATUSES,
                                r.status
                              )}
                            />
                          </td>
                        </tr>
                      ))}
                      {!records.receipts.length && (
                        <tr>
                          <td colSpan={5} className="text-center text-muted">
                            No output received yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </Table>
                </div>
              </CardBody>
            </Card>
          );
        }

        function CostTab() {
          return (
            <OrderCostPanel
              orderId={doc.id}
              companyId={docCompany}
              refreshKey={refreshKey}
            />
          );
        }

        const tabs = [
          {
            key: 'components',
            label: 'Components',
            icon: 'solar:box-broken',
            badge: components.length,
            component: ComponentsTab,
          },
          {
            key: 'operations',
            label: 'Operations',
            icon: 'solar:settings-minimalistic-broken',
            badge: operations.length,
            component: OperationsTab,
          },
          {
            key: 'outputs',
            label: 'Outputs',
            icon: 'solar:inbox-in-broken',
            badge: outputs.length,
            component: OutputsTab,
          },
          {
            key: 'issues',
            label: 'Issues',
            icon: 'solar:box-minimalistic-broken',
            badge: records.issues.length,
            component: IssuesTab,
          },
          {
            key: 'logs',
            label: 'Logs',
            icon: 'solar:clock-circle-broken',
            badge: records.logs.length,
            component: LogsTab,
          },
          {
            key: 'receipts',
            label: 'Receipts',
            icon: 'solar:inbox-in-broken',
            badge: records.receipts.length,
            component: ReceiptsTab,
          },
          ...(doc.released_at && costCan?.view
            ? [
                {
                  key: 'cost',
                  label: 'Cost & Variance',
                  icon: 'solar:calculator-broken',
                  component: CostTab,
                },
              ]
            : []),
        ];

        return (
          <CrudTabs
            tabs={tabs}
            tabKey="tab"
            defaultTab="components"
            can={can}
            record={doc}
            reload={() => reloadAll(reload)}
            cardWrapper={false}
          />
        );
      }}
      extraModals={({ record: doc, reload }) => (
        <>
          <IssueMaterialsModal
            show={Boolean(issueKind)}
            onHide={() => setIssueKind(null)}
            order={doc}
            kind={issueKind || 'ISSUE'}
            onSaved={() => {
              setIssueKind(null);
              reloadAll(reload);
            }}
          />
          <OperationLogModal
            show={logModal.open}
            onHide={logModal.hide}
            order={doc}
            onSaved={() => {
              logModal.hide();
              reloadAll(reload);
            }}
          />
          <ProductionReceiptModal
            show={receiptModal.open}
            onHide={receiptModal.hide}
            order={doc}
            onSaved={(receipt) => {
              receiptModal.hide();
              if (receipt?.id) {
                goTo(
                  `/production-management/production-execution/receipts/${receipt.id}`,
                  doc?.company
                );
              } else {
                reloadAll(reload);
              }
            }}
          />
          <WorkflowActionModal
            show={Boolean(rowCancelTarget)}
            onHide={() => !rowCancelBusy && setRowCancelTarget(null)}
            onSubmit={handleRowCancel}
            submitting={rowCancelBusy}
            requiresReason={true}
            irreversible={true}
            variant="danger"
            submitLabel="Cancel It"
            title={
              rowCancelTarget?.kind === 'issue'
                ? 'Cancel Issue'
                : 'Cancel Operation Log'
            }
            message={
              rowCancelTarget?.kind === 'issue'
                ? 'A posted issue or return is reversed: stock goes back where it was and its voucher is reversed.'
                : 'The absorbed conversion is reversed.'
            }
            itemName={
              rowCancelTarget?.record?.issue_no ||
              rowCancelTarget?.record?.log_no ||
              ''
            }
          />
        </>
      )}
    />
  );
}
