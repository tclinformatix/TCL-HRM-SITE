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
  erpMoney,
  formatAmount,
  showToast,
  sumMoney,
  useModal,
} from '@/core';
import ModelHistoryButton from '@/components/ui/ModelHistoryButton';
import { formatMoney } from '@/utils/numberFormatter';
import { subcontractPackageApi } from '../../utils/constructionApi';
import PackageLineModal from '../../_features/subcontracts/packages/modals/PackageLineModal';
import EditPackageModal from '../../_features/subcontracts/packages/modals/EditPackageModal';
import { PACKAGE_DETAIL_MODULE_CONFIG } from './config/module.config';
import { PACKAGE_DETAIL_CONFIG } from './config/detail.config';

export default function SubcontractPackageDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [linePage, setLinePage] = useState(1);
  const [linePageSize, setLinePageSize] = useState(20);
  const [historyLine, setHistoryLine] = useState(null);
  const lineHistoryModal = useModal();
  const lineModelHistoryModal = useModal();

  const { data: linesRes, isLoading: linesLoading } = useQuery({
    queryKey: ['construction-package-lines', id, linePage, linePageSize],
    enabled: Boolean(id),
    queryFn: () =>
      subcontractPackageApi.fetchLines(id, {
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

  const invalidatePackage = () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: [PACKAGE_DETAIL_MODULE_CONFIG.queryKey],
      }),
      queryClient.invalidateQueries({
        queryKey: ['construction-package-lines', id],
      }),
    ]);

  const customHandlers = useMemo(
    () => ({
      award: async () => {
        try {
          await subcontractPackageApi.award(id);
          showToast('Package awarded — committed cost recorded.', 'success');
          await invalidatePackage();
        } catch (err) {
          showToast(err?.message || 'Failed to award package.', 'danger');
          throw err;
        }
      },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id]
  );

  const lineColumns = useMemo(
    () => [
      {
        key: 'description',
        label: 'Description',
        render: (v) => v || '—',
      },
      {
        key: 'boq_line',
        label: 'BOQ Line',
        render: (v, r) => {
          if (r.boq_code) return r.boq_code;
          if (r.boq_line_display) return r.boq_line_display;
          if (v && typeof v === 'object') {
            return `${v.item_name || ''} (${v.code || ''})`.trim();
          }
          return v || '—';
        },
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
        key: 'unit',
        label: 'Unit',
        align: 'center',
        render: (v) => v?.symbol || '—',
      },
      {
        key: 'sub_rate',
        label: 'Sub Rate',
        align: 'end',
        render: (v) => (
          <span className="font-monospace">
            {v != null ? formatMoney(v) : '—'}
          </span>
        ),
      },
      {
        key: 'client_rate',
        label: 'Client Rate',
        align: 'end',
        render: (v) => (
          <span className="font-monospace">
            {v != null ? formatMoney(v) : '—'}
          </span>
        ),
      },
      {
        key: 'margin',
        label: 'Margin',
        align: 'end',
        render: (v, r) => {
          const val =
            v != null
              ? Number(v)
              : Number(erpMoney.subtract(r.client_rate ?? 0, r.sub_rate ?? 0, 3));
          return (
            <span
              className={`font-monospace ${
                val < 0 ? 'text-danger' : 'text-success'
              }`}
            >
              {formatAmount(val)}
            </span>
          );
        },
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
    ],
    []
  );

  return (
    <CrudDetailsPage
      config={PACKAGE_DETAIL_MODULE_CONFIG}
      api={subcontractPackageApi}
      detailsConfig={PACKAGE_DETAIL_CONFIG}
      customHandlers={customHandlers}
      recordId={id}
      EditModal={EditPackageModal}
      title={(doc) =>
        doc
          ? `Package Details — ${doc.package_no}`
          : 'Subcontract Package Details'
      }
      subtitle={(doc) => doc?.project_code || 'Planning & Forecasting'}
      status={(doc) => doc?.status}
      status_display={(doc) => doc?.status_display}
      onDeleteSuccess={() => {
        router.push(
          '/planning-forecasting/construction?tab=subcontracts&sub_tab=packages'
        );
      }}
      stats={(doc) => {
        if (!doc) return [];
        const curr = doc.currency_code ? ` ${doc.currency_code}` : '';
        return [
          {
            label: 'Package Value',
            value:
              doc.package_value != null
                ? `${formatMoney(doc.package_value)}${curr}`
                : '—',
            icon: 'solar:wallet-money-broken',
            variant: 'primary',
          },
          {
            label: 'Retention',
            value: doc.retention_pct != null ? `${doc.retention_pct}%` : '—',
            icon: 'solar:lock-keyhole-broken',
            variant: 'warning',
          },
          {
            label: 'Advance / Recovery',
            value:
              doc.advance_pct != null
                ? `${doc.advance_pct}% / ${doc.advance_recovery_pct ?? 0}%`
                : '—',
            icon: 'solar:hand-money-broken',
            variant: 'info',
          },
          {
            label: 'BOQ Lines',
            value: String(linePagination.totalRecords),
            icon: 'solar:list-broken',
            variant: 'success',
          },
        ];
      }}
      afterSections={({ record: doc, can, reload }) => {
        if (!doc) return null;
        const canEdit = Boolean(can?.update && doc.can_edit);
        const linesTotal = sumMoney(lines.map((l) => l.amount));

        return (
          <>
            <CrudDocumentLinesSection
              mode="modal"
              title="BOQ Lines"
              titleIcon="solar:list-broken"
              lines={lines}
              columns={lineColumns}
              loading={linesLoading}
              can={can}
              readOnly={!canEdit}
              canAdd={canEdit}
              canEdit={canEdit}
              canDelete={canEdit}
              addLabel="Add Line"
              emptyText="No lines recorded."
              showSerial={true}
              LineModal={PackageLineModal}
              modalProps={{
                packageId: doc.id,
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
                await subcontractPackageApi.addLine(doc.id, payload);
                showToast('Package BOQ line added.', 'success');
                await Promise.all([invalidatePackage(), reload?.()]);
              }}
              onEditLine={async (row, payload) => {
                await subcontractPackageApi.updateLine(row.id, payload);
                showToast('Package BOQ line updated.', 'success');
                await Promise.all([invalidatePackage(), reload?.()]);
              }}
              onDeleteLine={async (row) => {
                await subcontractPackageApi.deleteLine(row.id);
                showToast('Line removed.', 'success');
                await Promise.all([invalidatePackage(), reload?.()]);
              }}
              deleteConfirmTitle="Remove Package BOQ Line"
              deleteConfirmMessage="Are you sure you want to remove this BOQ line?"
              getLineLabel={(row) => row?.description || `#${row?.id || ''}`}
              showTotals={lines.length > 0}
              totals={{ grandTotal: doc.package_value ?? linesTotal }}
              totalsProps={{
                currencyCode: doc.currency_code || '',
                rows: [
                  {
                    key: 'lines_total',
                    label: 'Page BOQ Lines Sum',
                    value: linesTotal,
                  },
                ],
                totalLabel: 'Package Value',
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
          {historyLine && (
            <RecordHistoryModal
              show={lineHistoryModal.open}
              onHide={lineHistoryModal.hide}
              fetchData={() =>
                subcontractPackageApi.getLineHistory(historyLine.id)
              }
              title={`Line History — ${historyLine.description || ''}`}
            />
          )}
          {doc && (
            <HistoryViewModal
              show={lineModelHistoryModal.open}
              onHide={lineModelHistoryModal.hide}
              fetchData={() =>
                subcontractPackageApi.getLineModelHistory({
                  package: doc.id,
                  package_id: doc.id,
                })
              }
              modelName="Subcontract Package BOQ Lines"
            />
          )}
        </>
      )}
    />
  );
}
