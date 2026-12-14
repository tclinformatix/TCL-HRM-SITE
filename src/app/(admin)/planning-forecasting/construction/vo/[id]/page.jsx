'use client';

import React, { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CrudDetailsPage,
  CrudDocumentLinesSection,
  HistoryViewModal,
  PaginationBar,
  RecordHistoryModal,
  StatusBadge,
  showToast,
  sumMoney,
  useModal,
} from '@/core';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import { formatMoney } from '@/utils/numberFormatter';
import { variationOrderApi } from '../../utils/constructionApi';
import VoLineModal from '../../_features/vo/modals/VoLineModal';
import { VO_DETAIL_MODULE_CONFIG } from './config/module.config';
import { VO_DETAIL_CONFIG } from './config/detail.config';
import { VO_LINE_ACTION_LABELS } from './config/form.config';
import EditVoModal from './modals/EditVoModal';

export default function VariationOrderDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [linePage, setLinePage] = useState(1);
  const [linePageSize, setLinePageSize] = useState(20);
  const [historyLine, setHistoryLine] = useState(null);
  const lineHistoryModal = useModal();
  const lineModelHistoryModal = useModal();

  const { data: linesRes, isLoading: linesLoading } = useQuery({
    queryKey: ['construction-vo-lines', id, linePage, linePageSize],
    enabled: Boolean(id),
    queryFn: () =>
      variationOrderApi.fetchLines(id, {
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
    queryClient.invalidateQueries({ queryKey: ['construction-vo-lines', id] });

  const lineColumns = useMemo(
    () => [
      {
        key: 'action',
        label: 'Action',
        render: (v, r) =>
          VO_LINE_ACTION_LABELS[v] || r.action_display || v || '—',
      },
      {
        key: 'boq_code',
        label: 'BOQ Code',
        render: (v) => <span className="font-monospace fs-13">{v || '—'}</span>,
      },
      {
        key: 'new_item_payload',
        label: 'New Item Payload',
        render: (v) =>
          v ? (
            <div className="small">
              <strong>Code:</strong> {v.code || '—'}
              <br />
              <strong>Desc:</strong> {v.description || '—'}
            </div>
          ) : (
            '—'
          ),
      },
      {
        key: 'quantity',
        label: 'Quantity',
        align: 'end',
        render: (v) => (
          <span className="font-monospace">
            {v != null ? Number(v).toFixed(3) : '—'}
          </span>
        ),
      },
      {
        key: 'rate',
        label: 'Rate',
        align: 'end',
        render: (v) => (
          <span className="font-monospace">{v != null ? formatMoney(v) : '—'}</span>
        ),
      },
      {
        key: 'amount',
        label: 'Amount',
        align: 'end',
        render: (v) =>
          v != null ? (
            <span className="font-monospace fw-semibold">{formatMoney(v)}</span>
          ) : (
            '—'
          ),
      },
      {
        key: 'applied',
        label: 'Applied',
        align: 'center',
        render: (v) => (
          <StatusBadge
            value={v ? 'yes' : 'no'}
            status_display={v ? 'Yes' : 'No'}
          />
        ),
      },
    ],
    []
  );

  return (
    <CrudDetailsPage
      config={VO_DETAIL_MODULE_CONFIG}
      api={variationOrderApi}
      detailsConfig={VO_DETAIL_CONFIG}
      recordId={id}
      EditModal={EditVoModal}
      title={(doc) =>
        doc ? `VO Details — ${doc.vo_no}` : 'Variation Order Details'
      }
      subtitle={(doc) => doc?.contract_no || 'Planning & Forecasting'}
      status={(doc) => doc?.status}
      status_display={(doc) => doc?.status_display}
      onDeleteSuccess={() => {
        router.push('/planning-forecasting/construction?tab=vo');
      }}
      stats={(doc) => {
        if (!doc) return [];
        const impact = Number(doc.contract_value_impact || 0);
        return [
          {
            label: 'Value Impact',
            value:
              doc.contract_value_impact != null
                ? formatMoney(doc.contract_value_impact)
                : '—',
            icon: 'solar:graph-up-broken',
            variant: impact < 0 ? 'danger' : 'success',
          },
          {
            label: 'Time Impact',
            value:
              doc.time_impact_days != null ? `${doc.time_impact_days} days` : '0 days',
            icon: 'solar:clock-circle-broken',
            variant: 'info',
          },
          {
            label: 'Revised Contract Value',
            value:
              doc.revised_contract_value != null
                ? formatMoney(doc.revised_contract_value)
                : '—',
            icon: 'solar:wallet-money-broken',
            variant: 'primary',
          },
          {
            label: 'VO Lines',
            value: String(linePagination.totalRecords),
            icon: 'solar:list-broken',
            variant: 'secondary',
          },
        ];
      }}
      afterSections={({ record: doc, can, reload }) => {
        if (!doc) return null;
        const isDraft = doc.status === 'draft';
        const editable = Boolean(isDraft && can?.update);
        const linesTotal = sumMoney(lines.map((l) => l.amount));

        return (
          <>
            <CrudDocumentLinesSection
              mode="modal"
              title="VO Lines"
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
              LineModal={VoLineModal}
              modalProps={{
                voId: doc.id,
                project: doc.project,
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
                await variationOrderApi.addLine(doc.id, payload);
                showToast('Variation order line added.', 'success');
                await Promise.all([invalidateLines(), reload?.()]);
              }}
              onEditLine={async (row, payload) => {
                await variationOrderApi.updateLine(row.id, payload);
                showToast('Variation order line updated.', 'success');
                await Promise.all([invalidateLines(), reload?.()]);
              }}
              onDeleteLine={async (row) => {
                await variationOrderApi.deleteLine(row.id);
                showToast('Line removed.', 'success');
                await Promise.all([invalidateLines(), reload?.()]);
              }}
              deleteConfirmTitle="Remove VO Line"
              deleteConfirmMessage="Are you sure you want to remove this variation order line?"
              getLineLabel={(row) =>
                row?.boq_code || row?.new_item_payload?.code || `#${row?.id || ''}`
              }
              showTotals={lines.length > 0}
              totals={{ grandTotal: doc.contract_value_impact ?? linesTotal }}
              totalsProps={{
                rows: [
                  {
                    key: 'lines_sum',
                    label: 'Page Lines Total',
                    value: linesTotal,
                  },
                  ...(doc.revised_contract_value != null
                    ? [
                        {
                          key: 'revised_contract',
                          label: 'Revised Contract Value',
                          value: doc.revised_contract_value,
                        },
                      ]
                    : []),
                ],
                totalLabel: 'VO Value Impact',
              }}
            />

            {linePagination.totalPage > 1 && (
              <div className="mb-3">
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
              </div>
            )}
          </>
        );
      }}
      extraModals={({ record: doc }) => (
        <>
          <RecordHistoryModal
            show={lineHistoryModal.open}
            onHide={lineHistoryModal.hide}
            fetchData={() => variationOrderApi.getLineHistory(historyLine?.id)}
            modelName="VO Line"
          />
          {doc && (
            <HistoryViewModal
              show={lineModelHistoryModal.open}
              onHide={lineModelHistoryModal.hide}
              fetchData={() =>
                variationOrderApi.getLineModelHistory({
                  variation_order: doc.id,
                })
              }
            />
          )}
        </>
      )}
    />
  );
}
