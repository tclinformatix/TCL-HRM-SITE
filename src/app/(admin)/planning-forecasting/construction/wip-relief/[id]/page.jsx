'use client';

import React, { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Col, Row } from 'react-bootstrap';
import {
  AccountingTraceCard,
  CrudDetailsPage,
  CrudDocumentLinesSection,
  HistoryViewModal,
  PaginationBar,
  RecordHistoryModal,
  formatAmount,
  showToast,
  sumMoney,
  useModal,
} from '@/core';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import { formatMoney } from '@/utils/numberFormatter';
import { wipReliefApi } from '../../utils/wipApi';
import {
  buildConstructionTraceVouchers,
  buildWipReliefGlLines,
} from '../../_shared/constructionGl';
import EditReliefModal from '../../_features/wip/relief/modals/EditReliefModal';
import ReliefLineModal from '../../_features/wip/relief/modals/ReliefLineModal';
import { WIP_RELIEF_DETAIL_MODULE_CONFIG } from './config/module.config';
import { WIP_RELIEF_DETAIL_CONFIG } from './config/detail.config';

export default function WipReliefDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [linePage, setLinePage] = useState(1);
  const [linePageSize, setLinePageSize] = useState(20);
  const [historyLine, setHistoryLine] = useState(null);
  const lineHistoryModal = useModal();
  const lineModelHistoryModal = useModal();

  const { data: linesRes, isLoading: linesLoading } = useQuery({
    queryKey: ['construction-wip-relief-lines', id, linePage, linePageSize],
    enabled: Boolean(id),
    queryFn: () =>
      wipReliefApi.getLines(id, {
        page: linePage,
        page_size: linePageSize,
      }),
  });

  const lines = useMemo(
    () => (Array.isArray(linesRes) ? linesRes : linesRes?.results || []),
    [linesRes]
  );

  const linePagination = useMemo(
    () => ({
      currentPage: linesRes?.current_page || 1,
      totalPage: linesRes?.total_pages || 1,
      totalRecords: linesRes?.count ?? lines.length,
    }),
    [linesRes, lines.length]
  );

  const invalidateLines = () =>
    queryClient.invalidateQueries({
      queryKey: ['construction-wip-relief-lines', id],
    });

  const lineColumns = useMemo(
    () => [
      {
        key: 'cost_center_name',
        label: 'Cost Center',
        render: (v, r) => r.cost_center_name || '—',
      },
      {
        key: 'item_category_name',
        label: 'Item Category',
        render: (v, r) => r.item_category_name || '—',
      },
      {
        key: 'amount_base',
        label: 'Amount',
        align: 'end',
        render: (v) =>
          v != null ? (
            <span className="font-monospace fw-semibold">{formatMoney(v)}</span>
          ) : (
            '—'
          ),
      },
    ],
    []
  );

  return (
    <CrudDetailsPage
      config={WIP_RELIEF_DETAIL_MODULE_CONFIG}
      api={wipReliefApi}
      detailsConfig={WIP_RELIEF_DETAIL_CONFIG}
      recordId={id}
      EditModal={EditReliefModal}
      title={(doc) =>
        doc ? `Relief Details — ${doc.relief_no}` : 'WIP Relief Details'
      }
      subtitle={(doc) => doc?.project_code || 'Planning & Forecasting'}
      status={(doc) => doc?.status}
      status_display={(doc) => doc?.status_display}
      onDeleteSuccess={() => {
        router.push('/planning-forecasting/construction?tab=wip&sub_tab=relief');
      }}
      stats={(doc) => {
        if (!doc) return [];
        return [
          {
            label: 'Total Relief Amount',
            value: formatMoney(doc.total_amount_base || 0),
            icon: 'solar:wallet-money-broken',
            variant: 'primary',
          },
          {
            label: 'Relief Lines',
            value: String(linePagination.totalRecords),
            icon: 'solar:list-broken',
            variant: 'info',
          },
          {
            label: 'Trigger',
            value: doc.trigger_display || doc.trigger || '—',
            icon: 'solar:bolt-broken',
            variant: 'warning',
          },
          {
            label: 'Journal Entry',
            value: doc.journal_doc_no || 'Pending',
            icon: 'solar:document-medicine-broken',
            variant: doc.journal_doc_no ? 'success' : 'secondary',
          },
        ];
      }}
      afterSections={({ record: doc, can, reload }) => {
        if (!doc) return null;
        const isDraft = doc.status === 'draft';
        const editable = Boolean(isDraft && can?.update);
        const traceVouchers = buildConstructionTraceVouchers(doc);
        const draftGlLines =
          isDraft ? buildWipReliefGlLines(doc) : null;
        const linesSum = sumMoney(lines.map((l) => l.amount_base));

        return (
          <Row className="gy-3">
            <Col xs={12}>
              <AccountingTraceCard
                title="Accounting & GL Trace"
                vouchers={traceVouchers}
                companyId={doc.company}
                glLines={draftGlLines}
                glTitle="GL Preview — on approval"
                glNote="Posts Dr COGS / Cr WIP when the signatory approves."
                hideWhenEmpty
                className="mb-0"
              />
            </Col>

            <Col xs={12}>
              <CrudDocumentLinesSection
                mode="modal"
                title="Relief Lines"
                titleIcon="solar:list-broken"
                lines={lines}
                columns={lineColumns}
                loading={linesLoading}
                can={can}
                readOnly={!editable}
                canAdd={editable}
                canEdit={editable}
                canDelete={editable}
                addLabel="Add Line"
                emptyText="No lines recorded."
                showSerial={true}
                LineModal={ReliefLineModal}
                modalProps={{
                  reliefId: doc.id,
                  company: doc.company,
                }}
                headerActions={
                  <ModelHistoryButton
                    show={Boolean(can?.auditViewModel)}
                    onClick={lineModelHistoryModal.show}
                  />
                }
                extraRowActions={[
                  {
                    key: 'history',
                    onClick: (row) => {
                      setHistoryLine(row);
                      lineHistoryModal.show();
                    },
                    visibleWhen: () => Boolean(can?.auditView),
                  },
                ]}
                onAddLine={async (payload) => {
                  await wipReliefApi.addLine(doc.id, payload);
                  showToast('Relief line added.', 'success');
                  await Promise.all([invalidateLines(), reload?.()]);
                }}
                onEditLine={async (row, payload) => {
                  await wipReliefApi.updateLine(row.id, payload);
                  showToast('Relief line updated.', 'success');
                  await Promise.all([invalidateLines(), reload?.()]);
                }}
                onDeleteLine={async (row) => {
                  await wipReliefApi.deleteLine(row.id);
                  showToast('Line removed.', 'success');
                  await Promise.all([invalidateLines(), reload?.()]);
                }}
                deleteConfirmTitle="Delete Relief Line"
                deleteConfirmMessage="Are you sure you want to permanently delete this relief line?"
                getLineLabel={(row) =>
                  `${row?.item_category_name || 'Line Item'} — ${formatAmount(row?.amount_base)}`
                }
                showTotals={lines.length > 0}
                totals={{ grandTotal: doc.total_amount_base ?? linesSum }}
                totalsProps={{
                  rows: [
                    {
                      key: 'page_lines',
                      label: 'Page Lines Sum',
                      value: linesSum,
                    },
                  ],
                  totalLabel: 'Total Relief Amount',
                }}
                className="mb-0"
              />
            </Col>

            {linePagination.totalPage > 1 && (
              <Col xs={12}>
                <PaginationBar
                  currentPage={linePagination.currentPage}
                  totalPage={linePagination.totalPage}
                  totalRecords={linePagination.totalRecords}
                  pageSize={linePageSize}
                  onPageChange={setLinePage}
                  onPageSizeChange={(size) => {
                    setLinePageSize(size);
                    setLinePage(1);
                  }}
                />
              </Col>
            )}
          </Row>
        );
      }}
      extraModals={({ record: doc }) => (
        <>
          <RecordHistoryModal
            show={lineHistoryModal.open}
            onHide={lineHistoryModal.hide}
            fetchData={() => wipReliefApi.getLineHistory(historyLine?.id)}
            modelName="Relief Line"
          />
          {doc && (
            <HistoryViewModal
              show={lineModelHistoryModal.open}
              onHide={lineModelHistoryModal.hide}
              fetchData={() =>
                wipReliefApi.getLineModelHistory({ relief: doc.id })
              }
            />
          )}
        </>
      )}
    />
  );
}
