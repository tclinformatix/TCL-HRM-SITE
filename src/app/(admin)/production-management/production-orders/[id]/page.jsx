'use client';

import React, { useCallback, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Badge, Card, CardBody, Table } from 'react-bootstrap';
import {
  ActionConfirmModal,
  AppButton,
  CrudDetailsPage,
  CrudTabs,
  FEATURE_KEYS,
  PERMISSIONS,
  StatusBadge,
  showToast,
  useFeaturePermissions,
  useModal,
} from '@/core';
import { ReasonModal } from '@/components/sales/DocumentParts';
import OrderModal from '@/components/production/OrderModal';
import IssueModal from '@/components/production/IssueModal';
import LogModal from '@/components/production/LogModal';
import ReceiptModal from '@/components/production/ReceiptModal';
import OrderCostPanel from '@/components/production/OrderCostPanel';
import { PDF_SOURCES, openDocumentPdf } from '@/components/sales/salesHelpers';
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
  money,
  outstandingQuantity,
} from '@/components/production/productionHelpers';
import { PRODUCTION_ORDERS_CONFIG } from '../config/module.config';
import {
  PRODUCTION_ORDERS_DETAIL_CONFIG,
  PRODUCTION_ORDER_STEPS,
} from '../config/detail.config';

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

  const [step, setStep] = useState(null);
  const [reasonFor, setReasonFor] = useState(null);
  const [issueKind, setIssueKind] = useState(null);
  const [busy, setBusy] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const logModal = useModal();
  const receiptModal = useModal();

  const { data: records = { issues: [], logs: [], receipts: [] } } = useQuery({
    queryKey: ['prod-order-execution-records', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const [issues, logs, receipts] = await Promise.all([
        productionIssueApi.fetch({ order: id, page_size: 100 }),
        operationLogApi.fetch({ order: id, page_size: 100 }),
        productionReceiptApi.fetch({ order: id, page_size: 100 }),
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
        reload?.(),
        queryClient.invalidateQueries({
          queryKey: ['prod-order-execution-records', id],
        }),
      ]);
      setRefreshKey((k) => k + 1);
    },
    [id, queryClient]
  );

  const goTo = (path, docCompany) => {
    const targetCompany = company || docCompany || '';
    router.push(targetCompany ? `${path}?company=${targetCompany}` : path);
  };

  const runStep = async (doc, reload) => {
    setBusy(true);
    try {
      if (step === 'delete') {
        await productionOrderApi.delete(id);
        showToast('Production order deleted', 'success');
        goTo(BASE, doc?.company);
        return;
      }
      const res =
        step === 'submit'
          ? await productionOrderApi.submitApproval(id)
          : step === 'close'
            ? await productionCostingApi.close(id)
            : await productionOrderApi.postAction(id, step);
      showToast(res?.message || 'Done', 'success');
      (res?.warnings || []).forEach((w) => showToast(w, 'warning'));
      setStep(null);
      await reloadAll(reload);
    } catch (err) {
      showToast(err?.message || 'Action failed', 'danger');
    } finally {
      setBusy(false);
    }
  };

  const withReason = async ({ reason }, reload) => {
    try {
      const { kind, record } = reasonFor;
      const res =
        kind === 'order'
          ? await productionOrderApi.postAction(id, 'cancel', { reason })
          : kind === 'reopen'
            ? await productionCostingApi.reopen(id, reason)
            : kind === 'issue'
              ? await productionIssueApi.postAction(record.id, 'cancel', {
                  reason,
                })
              : await operationLogApi.postAction(record.id, 'cancel', {
                  reason,
                });
      showToast(res?.message || 'Done', 'success');
      setReasonFor(null);
      await reloadAll(reload);
    } catch (err) {
      showToast(err?.message || 'Action failed', 'danger');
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
      recordId={id}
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
      EditModal={OrderModal}
      onSignatorySuccess={async () => {
        await queryClient.invalidateQueries({
          queryKey: ['prod-order-execution-records', id],
        });
        setRefreshKey((k) => k + 1);
      }}
      headerExtra={({ record: doc, can, openEdit }) => {
        if (!doc) return null;
        const active = isActiveOrder(doc.status);
        const buttons = [
          doc.status === 'DRAFT' && can?.delete && 'delete',
          doc.is_editable && can?.submit && 'submit',
          doc.status === 'APPROVED' && can?.release && 'release',
          active && can?.complete && Number(doc.received_quantity) > 0 && 'complete',
          doc.status === 'COMPLETED' && costCan?.close && 'close',
        ].filter(Boolean);

        const hasPostings = [
          ...records.issues,
          ...records.logs,
          ...records.receipts,
        ].some((r) => ['POSTED', 'PENDING_APPROVAL'].includes(r.status));
        const cancellable =
          ['DRAFT', 'REJECTED', 'APPROVED', 'RELEASED', 'IN_PROGRESS'].includes(
            doc.status
          ) &&
          !hasPostings &&
          can?.cancel;

        return (
          <div className="d-flex flex-wrap align-items-center gap-2">
            {can?.export && (
              <AppButton
                variant="soft-secondary"
                size="sm"
                icon="solar:printer-minimalistic-broken"
                onClick={() =>
                  openDocumentPdf(
                    { source: PDF_SOURCES.productionOrder, id: doc.id },
                    (msg) => showToast(msg, 'danger')
                  )
                }
              >
                <span>Job Card</span>
              </AppButton>
            )}
            {cancellable && (
              <AppButton
                variant="soft-danger"
                size="sm"
                icon="solar:close-circle-broken"
                onClick={() => setReasonFor({ kind: 'order' })}
              >
                <span>Cancel Order</span>
              </AppButton>
            )}
            {doc.status === 'CLOSED' && costCan?.reopen && (
              <AppButton
                variant="soft-warning"
                size="sm"
                icon="solar:lock-keyhole-unlocked-broken"
                onClick={() => setReasonFor({ kind: 'reopen' })}
              >
                <span>Reopen</span>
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
            {active && execCan?.create && (
              <>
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
              </>
            )}
            {buttons.map((key) => (
              <AppButton
                key={key}
                variant={`soft-${PRODUCTION_ORDER_STEPS[key].variant}`}
                size="sm"
                icon={PRODUCTION_ORDER_STEPS[key].icon}
                onClick={() => setStep(key)}
              >
                <span>{PRODUCTION_ORDER_STEPS[key].label}</span>
              </AppButton>
            ))}
          </div>
        );
      }}
      afterSections={({ record: doc, can, reload }) => {
        if (!doc) return null;
        const active = isActiveOrder(doc.status);
        const components = doc.components || [];
        const operations = doc.operations || [];
        const outputs = doc.outputs || [];

        const tabs = [
          {
            key: 'components',
            label: 'Components',
            icon: 'solar:box-broken',
            badge: components.length,
            component: () => (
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
                          <th>Component</th>
                          <th>Issue</th>
                          <th className="text-end">Required</th>
                          <th className="text-end">Held</th>
                          <th className="text-end">Issued (net)</th>
                          <th className="text-end">Outstanding</th>
                          <th className="text-end">Std Cost / unit</th>
                          <th className="text-end">Issued Value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {components.map((c) => (
                          <tr key={c.id}>
                            <td>
                              <span className="fw-semibold">{c.item_name}</span>{' '}
                              <span className="text-muted fs-11">
                                {c.item_sku}
                              </span>
                              {c.operation_sequence && (
                                <span className="text-muted fs-11">
                                  {' '}
                                  · op {c.operation_sequence}
                                </span>
                              )}
                            </td>
                            <td>
                              {c.issue_method === 'BACKFLUSH' ? (
                                <Badge bg="soft-info" className="text-info">
                                  Backflush
                                </Badge>
                              ) : (
                                'Manual'
                              )}
                            </td>
                            <td className="text-end font-monospace">
                              {qty(c.required_quantity)} {c.uom_symbol}
                            </td>
                            <td className="text-end font-monospace">
                              {qty(c.reserved_quantity)}
                            </td>
                            <td className="text-end font-monospace">
                              {qty(c.issued_quantity)}
                            </td>
                            <td className="text-end font-monospace">
                              {qty(outstandingQuantity(c))}
                            </td>
                            <td className="text-end font-monospace">
                              {doc.released_at ? money(c.std_unit_cost) : '—'}
                            </td>
                            <td className="text-end font-monospace">
                              {money(c.issued_value)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                </CardBody>
              </Card>
            ),
          },
          {
            key: 'operations',
            label: 'Operations',
            icon: 'solar:settings-minimalistic-broken',
            badge: operations.length,
            component: () => (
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
                          <th>Operation</th>
                          <th>Work Center</th>
                          <th className="text-end">Planned h</th>
                          <th className="text-end">Labour h</th>
                          <th className="text-end">Machine h</th>
                          <th className="text-end">Output</th>
                          <th className="text-end">Standard</th>
                          <th className="text-end">Absorbed</th>
                        </tr>
                      </thead>
                      <tbody>
                        {operations.map((o) => (
                          <tr key={o.id}>
                            <td>
                              {o.sequence} · {o.name}
                              {o.is_milestone && (
                                <Badge
                                  bg="soft-primary"
                                  className="text-primary ms-1"
                                >
                                  Milestone
                                </Badge>
                              )}
                            </td>
                            <td>
                              {o.work_center_name}{' '}
                              <span className="text-muted fs-11">
                                {o.work_center_code}
                              </span>
                            </td>
                            <td className="text-end font-monospace">
                              {Number(o.planned_hours)}
                            </td>
                            <td className="text-end font-monospace">
                              {Number(o.actual_labour_hours)}
                            </td>
                            <td className="text-end font-monospace">
                              {Number(o.actual_machine_hours)}
                            </td>
                            <td className="text-end font-monospace">
                              {qty(o.output_quantity)}
                            </td>
                            <td className="text-end font-monospace">
                              {money(o.std_total)}
                            </td>
                            <td className="text-end font-monospace">
                              {money(o.absorbed_total)}
                            </td>
                          </tr>
                        ))}
                        {!operations.length && (
                          <tr>
                            <td colSpan={8} className="text-center text-muted">
                              The BOM has no routing.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </Table>
                  </div>
                </CardBody>
              </Card>
            ),
          },
          {
            key: 'outputs',
            label: 'Outputs',
            icon: 'solar:inbox-in-broken',
            badge: outputs.length,
            component: () => (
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
                          <th>Item</th>
                          <th>Role</th>
                          <th className="text-end">Planned</th>
                          <th className="text-end">Received</th>
                          <th className="text-end">Standard / unit</th>
                          <th className="text-end">Received Value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {outputs.map((o) => (
                          <tr key={o.id}>
                            <td>
                              <span className="fw-semibold">{o.item_name}</span>{' '}
                              <span className="text-muted fs-11">
                                {o.item_sku}
                              </span>
                            </td>
                            <td>
                              {labelOf(OUTPUT_ROLES, o.role)}
                              {o.role === 'CO_PRODUCT' &&
                                ` · ${Number(o.cost_share_percent)}%`}
                            </td>
                            <td className="text-end font-monospace">
                              {qty(o.planned_quantity)} {o.uom_symbol}
                            </td>
                            <td className="text-end font-monospace">
                              {qty(o.received_quantity)}
                            </td>
                            <td className="text-end font-monospace">
                              {doc.released_at ? money(o.std_unit_value) : '—'}
                            </td>
                            <td className="text-end font-monospace">
                              {money(o.received_value)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  </div>
                </CardBody>
              </Card>
            ),
          },
          {
            key: 'issues',
            label: 'Issues',
            icon: 'solar:box-minimalistic-broken',
            badge: records.issues.length,
            component: () => (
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
                              {money(i.total_value)}
                            </td>
                            <td className="font-monospace fs-12">
                              {i.voucher?.doc_no || '—'}
                            </td>
                            <td className="text-center">
                              <StatusBadge
                                value={i.status}
                                status_display={labelOf(
                                  ISSUE_STATUSES,
                                  i.status
                                )}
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
                                        setReasonFor({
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
            ),
          },
          {
            key: 'logs',
            label: 'Logs',
            icon: 'solar:clock-circle-broken',
            badge: records.logs.length,
            component: () => (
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
                              {money(l.total_amount)}
                            </td>
                            <td className="font-monospace fs-12">
                              {l.voucher?.doc_no || '—'}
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
                                      setReasonFor({ kind: 'log', record: l })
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
            ),
          },
          {
            key: 'receipts',
            label: 'Receipts',
            icon: 'solar:inbox-in-broken',
            badge: records.receipts.length,
            component: () => (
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
                              {money(r.total_value)}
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
            ),
          },
          ...(doc.released_at && costCan?.view
            ? [
                {
                  key: 'cost',
                  label: 'Cost & Variance',
                  icon: 'solar:calculator-broken',
                  component: () => (
                    <OrderCostPanel
                      orderId={doc.id}
                      refreshKey={refreshKey}
                    />
                  ),
                },
              ]
            : []),
        ];

        return (
          <>
            <CrudTabs
              tabs={tabs}
              tabKey="tab"
              defaultTab="components"
              can={can}
              record={doc}
              reload={() => reloadAll(reload)}
              cardWrapper={false}
            />

            <IssueModal
              show={Boolean(issueKind)}
              onHide={() => setIssueKind(null)}
              order={doc}
              kind={issueKind || 'ISSUE'}
              onSaved={() => {
                setIssueKind(null);
                reloadAll(reload);
              }}
            />
            <LogModal
              show={logModal.open}
              onHide={logModal.hide}
              order={doc}
              onSaved={() => {
                logModal.hide();
                reloadAll(reload);
              }}
            />
            <ReceiptModal
              show={receiptModal.open}
              onHide={receiptModal.hide}
              order={doc}
              onSaved={(receipt) => {
                receiptModal.hide();
                if (receipt?.id) {
                  goTo(
                    `/production-management/production-execution/receipts/${receipt.id}`,
                    doc.company
                  );
                } else {
                  reloadAll(reload);
                }
              }}
            />
            <ActionConfirmModal
              show={Boolean(step)}
              onHide={() => setStep(null)}
              onConfirm={() => runStep(doc, reload)}
              actionName={step ? PRODUCTION_ORDER_STEPS[step].label : ''}
              variant={step ? PRODUCTION_ORDER_STEPS[step].variant : 'primary'}
              icon={step ? PRODUCTION_ORDER_STEPS[step].icon : undefined}
              message={step ? PRODUCTION_ORDER_STEPS[step].message : ''}
              itemName={doc.order_no}
              submitting={busy}
            />
            <ReasonModal
              show={Boolean(reasonFor)}
              onHide={() => setReasonFor(null)}
              onSubmit={(vals) => withReason(vals, reload)}
              title={
                {
                  order: 'Cancel Production Order',
                  reopen: 'Reopen Production Order',
                  issue: 'Cancel Issue',
                  log: 'Cancel Operation Log',
                }[reasonFor?.kind] || ''
              }
              message={
                {
                  order:
                    'Only possible while nothing is posted on the order. Component holds are released.',
                  reopen:
                    'The variance voucher is reversed and the order goes back to Completed.',
                  issue:
                    'A posted issue or return is reversed: stock goes back where it was and its voucher is reversed.',
                  log: 'The absorbed conversion is reversed.',
                }[reasonFor?.kind] || ''
              }
              submitLabel={reasonFor?.kind === 'reopen' ? 'Reopen' : 'Cancel It'}
              variant={reasonFor?.kind === 'reopen' ? 'warning' : 'danger'}
            />
          </>
        );
      }}
    />
  );
}
