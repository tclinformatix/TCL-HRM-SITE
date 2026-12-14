'use client';

import React, { useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  CrudListPage,
  formatCurrency,
  guideAnchor,
  showToast,
  useCrudList,
  useModal,
  useUrlFilter,
} from '@/core';

import { EMERGENCY_ADVANCE_PAYOUT_CONFIG } from './config/module.config';
import { emergencyAdvancePayoutApi } from './utils/emergencyAdvancePayoutApi';
import { NEXT_ACTION_SHORTCUTS } from './utils/emergencyMeta';
import { useEmergencyAdvancePayoutTableConfig } from './hooks/useEmergencyAdvancePayoutTableConfig';
import EmergencySummaryStrip from './components/EmergencySummaryStrip';
import EmergencyRecordCards from './components/EmergencyRecordCards';
import CreateEmergencyAdvancePayoutModal from './modals/CreateEmergencyAdvancePayoutModal';
import EditEmergencyAdvancePayoutModal from './modals/EditEmergencyAdvancePayoutModal';

export default function EmergencyAdvancePayoutsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const patchUrl = useUrlFilter();
  const createModal = useModal();

  const crud = useCrudList(EMERGENCY_ADVANCE_PAYOUT_CONFIG, emergencyAdvancePayoutApi, {
    defaultPageSize: 10,
    recordLabel: EMERGENCY_ADVANCE_PAYOUT_CONFIG.recordLabel,
    onDeleteSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [EMERGENCY_ADVANCE_PAYOUT_CONFIG.queryKey] });
    },
  });

  const company = crud.company;
  const can = crud.can;

  const { data: summary } = useQuery({
    queryKey: [EMERGENCY_ADVANCE_PAYOUT_CONFIG.queryKey, 'summary', company, crud.filterValues],
    queryFn: () =>
      emergencyAdvancePayoutApi.getSummary({
        company_id: company,
        ...crud.filterValues,
      }),
    enabled: Boolean(company && can?.view && !crud.companyLoading),
  });

  const handleSaved = (record) => {
    createModal.hide();
    queryClient.invalidateQueries({ queryKey: [EMERGENCY_ADVANCE_PAYOUT_CONFIG.queryKey] });
    if (Array.isArray(record?.created)) {
      showToast(
        `Recorded ${record.count} requests (${formatCurrency(record.total)}). The people who pay have been notified.`,
        'success'
      );
      crud.refetch();
      return;
    }
    showToast('Recorded — waiting to be resolved. Nothing has been paid yet.', 'success');
    if (record?.id) {
      const recCompanyId =
        record?.company_id ??
        (record?.company && typeof record.company === 'object' ? record.company.id : record?.company);
      const targetCompany = recCompanyId || company;
      router.push(
        `${EMERGENCY_ADVANCE_PAYOUT_CONFIG.basePath}/${record.id}${targetCompany ? `?company_id=${targetCompany}` : ''}`
      );
    } else {
      crud.refetch();
    }
  };

  // Straight into the step: the detail page opens that step's modal when it sees `open=`.
  const handleNextStep = useCallback(
    (row, actionKey) => {
      const flag = NEXT_ACTION_SHORTCUTS[actionKey];
      if (!row?.id || !flag) return;
      const companyPart = company ? `company=${company}&` : '';
      router.push(`${EMERGENCY_ADVANCE_PAYOUT_CONFIG.basePath}/${row.id}?${companyPart}open=${flag}`);
    },
    [router, company]
  );

  const { columns } = useEmergencyAdvancePayoutTableConfig({ onNextStep: handleNextStep });

  const pagination = crud.tableProps?.pagination;
  const pageNo = crud.tableProps?.page || 1;

  return (
    <CrudListPage
      crud={crud}
      columns={columns}
      tableTitle="Emergency Requests"
      titleIcon={EMERGENCY_ADVANCE_PAYOUT_CONFIG.icon}
      EditModal={EditEmergencyAdvancePayoutModal}
      onCreateClick={createModal.show}
      emptyText="No emergency requests found."
      preActions={
        <AppButton
          pill
          variant="outline-secondary"
          size="sm"
          icon="solar:document-text-broken"
          onClick={() =>
            router.push(
              `${EMERGENCY_ADVANCE_PAYOUT_CONFIG.basePath}/reports?company=${company}&report=emergency-payout-register`
            )
          }
          className="shadow-sm transition-all"
          style={{ height: '34px', fontSize: '12px', fontWeight: '600' }}
          {...guideAnchor('emergency-advance-payout.reports')}
        >
          Reports
        </AppButton>
      }
      beforeTable={
        company ? (
          <div {...guideAnchor('emergency-advance-payout.summary')}>
            <EmergencySummaryStrip
              summary={summary}
              activeStatus={crud.filterValues?.status || ''}
              activeNextAction={crud.filterValues?.next_action || ''}
              onFilter={(filter) => patchUrl({ ...filter, page: '1' })}
            />
          </div>
        ) : null
      }
      tableProps={{
        className: 'd-none d-md-block',
      }}
    >
      {/* Phones: cards instead of a sideways-scrolling table, same server paging. */}
      <div className="d-md-none mb-3">
        <input
          type="search"
          className="form-control mb-2"
          placeholder="Search name, ID, period, #record"
          value={crud.tableProps?.search || ''}
          onChange={(e) => crud.tableProps?.onSearchChange?.(e.target.value)}
        />
        <EmergencyRecordCards
          data={crud.records}
          loading={crud.tableProps?.loading}
          onOpen={crud.handleView}
          onNextStep={handleNextStep}
        />
        {pagination?.totalPage > 1 && (
          <div className="d-flex justify-content-between align-items-center mt-2 fs-13">
            <button
              type="button"
              className="btn btn-sm btn-soft-secondary"
              disabled={Number(pageNo) <= 1}
              onClick={() => crud.tableProps?.onPageChange?.(Number(pageNo) - 1)}
            >
              Previous
            </button>
            <span className="text-muted">
              Page {pageNo} of {pagination.totalPage}
            </span>
            <button
              type="button"
              className="btn btn-sm btn-soft-primary"
              disabled={Number(pageNo) >= pagination.totalPage}
              onClick={() => crud.tableProps?.onPageChange?.(Number(pageNo) + 1)}
            >
              Next
            </button>
          </div>
        )}
      </div>

      <CreateEmergencyAdvancePayoutModal
        show={createModal.open}
        onHide={createModal.hide}
        companies={crud.companies}
        preselectedCompany={company}
        onSaved={handleSaved}
        guideId={`${EMERGENCY_ADVANCE_PAYOUT_CONFIG.guideId}.create`}
      />
    </CrudListPage>
  );
}
