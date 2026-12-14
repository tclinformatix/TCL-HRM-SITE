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
  showToast,
  useModal,
} from '@/core';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import formatDate from '@/utils/formatDate';
import { dprApi } from '../../_features/site/utils/siteApi';
import DprModal from '../../_features/site/dpr/modals/DprModal';
import DprLineModal from '../../_features/site/dpr/modals/DprLineModal';
import { DPR_DETAIL_MODULE_CONFIG } from './config/module.config';
import { DPR_DETAIL_CONFIG } from './config/detail.config';
import { DPR_LINE_TYPE_LABELS } from './config/form.config';

export default function DailyProgressDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [linePage, setLinePage] = useState(1);
  const [linePageSize, setLinePageSize] = useState(20);
  const [historyLine, setHistoryLine] = useState(null);
  const lineHistoryModal = useModal();
  const lineModelHistoryModal = useModal();

  const { data: linesRes, isLoading: linesLoading } = useQuery({
    queryKey: ['construction-dpr-lines', id, linePage, linePageSize],
    enabled: Boolean(id),
    queryFn: () =>
      dprApi.getLines(id, {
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
    queryClient.invalidateQueries({ queryKey: ['construction-dpr-lines', id] });

  const lineColumns = useMemo(
    () => [
      {
        key: 'line_type',
        label: 'Line Type',
        render: (v, r) =>
          DPR_LINE_TYPE_LABELS[v] || r.line_type_display || v || '—',
      },
      {
        key: 'trade_resource_ref',
        label: 'Resource / Trade Reference',
        render: (v) => v || '—',
      },
      {
        key: 'boq_code',
        label: 'BOQ Code',
        render: (v) => <span className="font-monospace fs-13">{v || '—'}</span>,
      },
      {
        key: 'headcount',
        label: 'Headcount',
        align: 'end',
        render: (v) => (
          <span className="font-monospace">
            {v != null ? Number(v).toLocaleString() : '—'}
          </span>
        ),
      },
      {
        key: 'hours',
        label: 'Hours',
        align: 'end',
        render: (v) => (
          <span className="font-monospace">
            {v != null ? Number(v).toFixed(3) : '—'}
          </span>
        ),
      },
      {
        key: 'quantity_done',
        label: 'Quantity Done',
        align: 'end',
        render: (v) => (
          <span className="font-monospace">
            {v != null ? Number(v).toFixed(3) : '—'}
          </span>
        ),
      },
      {
        key: 'remarks',
        label: 'Remarks',
        render: (v) => v || '—',
      },
    ],
    []
  );

  return (
    <CrudDetailsPage
      config={DPR_DETAIL_MODULE_CONFIG}
      api={dprApi}
      detailsConfig={DPR_DETAIL_CONFIG}
      recordId={id}
      EditModal={DprModal}
      title={(doc) =>
        doc?.report_date
          ? `DPR Details — ${formatDate(doc.report_date)}`
          : 'Daily Progress Report Details'
      }
      subtitle={(doc) => doc?.project_code || 'Planning & Forecasting'}
      status={(doc) => doc?.status}
      status_display={(doc) => doc?.status_display}
      onDeleteSuccess={() => {
        router.push('/planning-forecasting/construction?tab=site&sub_tab=dpr');
      }}
      stats={(doc) => {
        if (!doc) return [];
        const totalHeadcount = lines.reduce(
          (sum, l) => sum + (Number(l.headcount) || 0),
          0
        );
        const totalHours = lines.reduce(
          (sum, l) => sum + (Number(l.hours) || 0),
          0
        );
        return [
          {
            label: 'Weather',
            value: doc.weather_display || doc.weather || '—',
            icon: 'solar:cloud-sun-broken',
            variant: 'info',
          },
          {
            label: 'Weather Lost Hours',
            value:
              doc.weather_lost_hours != null
                ? Number(doc.weather_lost_hours).toFixed(2)
                : '0.00',
            icon: 'solar:clock-circle-broken',
            variant: Number(doc.weather_lost_hours) > 0 ? 'warning' : 'secondary',
          },
          {
            label: 'Line Items',
            value: String(linePagination.totalRecords),
            icon: 'solar:list-broken',
            variant: 'primary',
          },
          {
            label: 'Crew / Hours (Page)',
            value: `${totalHeadcount} / ${totalHours.toFixed(1)}h`,
            icon: 'solar:users-group-rounded-broken',
            variant: 'success',
          },
        ];
      }}
      afterSections={({ record: doc, can, reload }) => {
        if (!doc) return null;
        const isDraft = doc.status === 'draft';
        const canAdd = Boolean(isDraft && can?.create);
        const canEdit = Boolean(isDraft && can?.update);

        return (
          <>
            <CrudDocumentLinesSection
              mode="modal"
              title="DPR Line Items"
              titleIcon="solar:list-broken"
              lines={lines}
              columns={lineColumns}
              loading={linesLoading}
              can={can}
              readOnly={!canAdd && !canEdit}
              canAdd={canAdd}
              canEdit={canEdit}
              canDelete={canEdit}
              addLabel="Add Line"
              emptyText="No line items recorded."
              showSerial={true}
              LineModal={DprLineModal}
              modalProps={{
                dprId: doc.id,
                project: doc.project_code,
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
                await dprApi.addLine(doc.id, payload);
                showToast('DPR line added.', 'success');
                await Promise.all([invalidateLines(), reload?.()]);
              }}
              onEditLine={async (row, payload) => {
                await dprApi.updateLine(row.id, payload);
                showToast('DPR line updated.', 'success');
                await Promise.all([invalidateLines(), reload?.()]);
              }}
              onDeleteLine={async (row) => {
                await dprApi.deleteLine(row.id);
                showToast('Line removed.', 'success');
                await Promise.all([invalidateLines(), reload?.()]);
              }}
              deleteConfirmTitle="Remove DPR Line"
              deleteConfirmMessage="Are you sure you want to remove this DPR line item?"
              getLineLabel={(row) =>
                row?.trade_resource_ref || row?.boq_code || `#${row?.id || ''}`
              }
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
          {historyLine && (
            <RecordHistoryModal
              show={lineHistoryModal.open}
              onHide={lineHistoryModal.hide}
              fetchData={() => dprApi.getLineHistory(historyLine.id)}
              modelName={`DPR Line: ${historyLine.id}`}
            />
          )}
          {doc && (
            <HistoryViewModal
              show={lineModelHistoryModal.open}
              onHide={lineModelHistoryModal.hide}
              fetchData={() =>
                dprApi.getLineModelHistory({ daily_progress_report: doc.id })
              }
            />
          )}
        </>
      )}
    />
  );
}
