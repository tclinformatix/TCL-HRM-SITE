'use client';

import React, { useCallback, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
  ActionConfirmModal,
  IconifyIcon,
  ModuleActionModals,
  ModuleGuard,
  PageTitle,
  SmartTableSection,
  guideAnchor,
  normalizePaginatedResponse,
  showToast,
  useCompanySolver,
  useFeaturePermissions,
  useModal,
  useRecordActions,
  useUrlFilter,
} from '@/core';
import LoadingComponent from '@/components/ui/LoadingComponent';
import { openPdfPreview } from '@/utils/openPdfPreview';
import { VOUCHER_MANAGEMENT_CONFIG } from './config/module.config';
import { voucherApi, voucherUtilsApi } from './utils/voucherApi';
import { unwrapUtilsList } from '../_shared/accountingApiUtils';
import JournalEntryModal from './modals/JournalEntryModal';
import VoucherFilters from './components/VoucherFilters';
import { useVoucherTableConfig } from './hooks/useVoucherTableConfig';

const FILTER_KEYS = ['status', 'journal_id', 'start_date', 'end_date', 'is_system_generated'];

const JournalManagementPage = () => {
  const router = useRouter();

  const { loading: permissionsLoading, can } = useFeaturePermissions(
    VOUCHER_MANAGEMENT_CONFIG,
    VOUCHER_MANAGEMENT_CONFIG.listPermissions
  );

  const fetchStaticUtils = useCallback(() => voucherUtilsApi.getJournalUtils(), []);
  const {
    companies,
    selectedCompany: company,
    setCompany,
    companyOptions,
    rawUtils: staticUtils,
    isLoading: companiesLoading,
    error: utilsError,
  } = useCompanySolver(fetchStaticUtils, { urlKey: 'company' });

  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
    handleCompanyChange,
  } = useUrlFilter({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: FILTER_KEYS,
    defaultPageSize: 20,
    urlCompanyKey: 'company',
  });

  // Fetch company-scoped journals (MetadataBuilder paged block)
  const { data: companyUtils } = useQuery({
    queryKey: ['voucher-company-utils', company],
    queryFn: () => voucherUtilsApi.getCompanyCurrencies(company),
    enabled: Boolean(company),
    staleTime: 60_000,
  });

  const statuses = useMemo(() => {
    const raw =
      staticUtils?.journal_entry_status_options ||
      (staticUtils?.journal_entry_statuses || []).map((s) => ({
        value: String(s).toUpperCase(),
        label: s,
      }));
    return (raw || [])
      .filter((s) => String(s?.value ?? s).toUpperCase() !== 'ALL')
      .map((s) => (typeof s === 'object' ? { value: s.value, label: s.label } : { value: s, label: s }));
  }, [staticUtils]);

  const journalOptions = useMemo(
    () =>
      unwrapUtilsList(companyUtils?.company_journals).map((j) => ({
        value: j.id,
        label: `${j.name} (${j.code})`,
      })),
    [companyUtils]
  );

  const listQuery = useQuery({
    queryKey: ['voucher-entries', company, pageNo, pageSize, searchText, activeFilters],
    queryFn: () =>
      voucherApi.getAll(company, {
        ...activeFilters,
        search: searchText || undefined,
        pageNo,
        pageSize,
      }),
    enabled: Boolean(company),
    placeholderData: keepPreviousData,
  });

  const { items: itemsList, pagination } = useMemo(
    () => normalizePaginatedResponse(listQuery.data),
    [listQuery.data]
  );

  const refreshList = useCallback(() => {
    listQuery.refetch();
  }, [listQuery]);

  const entryModal = useModal();
  const submitModal = useModal();
  const resubmitModal = useModal();

  const [modalMode, setModalMode] = useState('create');
  const [submitting, setSubmitting] = useState(false);
  const [exportingId, setExportingId] = useState(null);

  const recordActions = useRecordActions({
    modelName: VOUCHER_MANAGEMENT_CONFIG.modelName,
    selectedCompany: company,
    urlCompanyKey: 'company',
    deleteApiFn: voucherApi.delete,
    historyApiFn: voucherApi.getHistory,
    modelHistoryApiFn: voucherApi.getHistory,
    recordLabel: VOUCHER_MANAGEMENT_CONFIG.recordLabel,
    onDeleteSuccess: refreshList,
  });

  const loadEntryDetails = useCallback(
    async (entryId) => {
      try {
        const details = await voucherApi.get(entryId);
        recordActions.setSelectedRecord(details);
      } catch (err) {
        showToast(err?.message || 'Failed to load entry details', 'danger');
      }
    },
    [recordActions]
  );

  const openModal = useCallback(
    (mode, row = null) => {
      setModalMode(mode);
      if (row) {
        recordActions.setSelectedRecord(row);
        loadEntryDetails(row.id);
      } else {
        recordActions.setSelectedRecord(null);
      }
      entryModal.show();
    },
    [entryModal, recordActions, loadEntryDetails]
  );

  const handleSave = async (data) => {
    setSubmitting(true);
    try {
      if (modalMode === 'create') {
        const newVoucher = await voucherApi.create(data);
        if (newVoucher?.id) {
          router.replace(`/accounting/voucher-details/${newVoucher.id}/?comp=${company}`);
        }
        showToast('Voucher entry created successfully.');
      } else {
        await voucherApi.update(recordActions.selectedRecord.id, data);
        showToast('Voucher entry updated successfully.');
      }
      entryModal.hide();
      refreshList();
    } catch (err) {
      showToast(err?.message || 'Failed to save voucher entry', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAction = useCallback(
    async (action) => {
      const selectedRecord = recordActions.selectedRecord;
      if (!selectedRecord) return;

      const apiCall = {
        submit: () => voucherApi.submitJournal(selectedRecord.id),
        resubmit: () => voucherApi.resubmit(selectedRecord.id),
      }[action];
      const label = {
        submit: 'posted',
        resubmit: 'resubmitted',
      }[action];

      setSubmitting(true);
      try {
        await apiCall();
        showToast(`Voucher entry ${label} successfully.`, 'success');
        refreshList();
        submitModal.hide();
        resubmitModal.hide();
        recordActions.setSelectedRecord(null);
      } catch (err) {
        showToast(err?.message || `Failed to ${action} voucher entry`, 'danger');
      } finally {
        setSubmitting(false);
      }
    },
    [recordActions, submitModal, resubmitModal, refreshList]
  );

  const handleExport = useCallback((vou) => {
    if (!vou) return;
    setExportingId(vou.id);
    try {
      openPdfPreview({
        source: voucherApi.pdfPreviewSource,
        id: vou.id,
      });
      showToast('Voucher report opened in a new tab.', 'success');
    } catch (error) {
      showToast(error?.message || 'Failed to export voucher', 'danger');
    } finally {
      setExportingId(null);
    }
  }, []);

  const handleRecordClick = useCallback((entryId, companyId) => {
    window.open(`/accounting/voucher-details/${entryId}/?comp=${companyId}`, '_blank');
  }, []);

  const { columns, actions } = useVoucherTableConfig({
    canExport: can.export,
    exportingId,
    onView: useCallback((row) => handleRecordClick(row.id, company), [handleRecordClick, company]),
    onDelete: recordActions.deleteConfirmModal.show,
    onExport: handleExport,
    onHistory: recordActions.recordHistoryModal.show,
  });

  if (permissionsLoading || companiesLoading) {
    return (
      <LoadingComponent
        subName={VOUCHER_MANAGEMENT_CONFIG.subName}
        title={VOUCHER_MANAGEMENT_CONFIG.title}
        message="Loading voucher workspace..."
      />
    );
  }

  return (
    <ModuleGuard
      config={VOUCHER_MANAGEMENT_CONFIG}
      can={can}
      apiError={utilsError || listQuery.error}
      isLoading={false}
    >
      <PageTitle title="Voucher Management" />

      <Row>
        <Col xl={12}>
          <VoucherFilters
            company={company}
            companyOptions={companyOptions}
            onCompanyChange={handleCompanyChange}
            filters={activeFilters}
            onFilterChange={handleFilterChange}
            journalOptions={journalOptions}
            statusOptions={statuses}
            onResetFilter={handleClearFilters}
            canResetFilter={activeFilterCount > 0 || !!searchText}
            canCreate={can.create}
            onCreateClick={() => openModal('create')}
            canAuditViewModel={can.auditViewModel}
            onOpenHistory={recordActions.modelHistoryModal.show}
          />

          <div
            className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-center"
            {...guideAnchor('voucher-management.hint')}
          >
            <IconifyIcon icon="solar:info-circle-broken" className="me-2 fs-16 flex-shrink-0" />
            <span>
              Click on a voucher entry to view its lines &amp; details. Use the filters to narrow down entries by company, voucher, date, or status. You can also search by document number or voucher name.
            </span>
          </div>

          <SmartTableSection
            title="All Vouchers"
            titleIcon="solar:clipboard-list-broken"
            guideId={VOUCHER_MANAGEMENT_CONFIG.guideId}
            company={company}
            data={itemsList}
            columns={columns}
            actions={actions}
            can={can}
            pagination={pagination}
            tableLoading={listQuery.isFetching}
            searchPlaceholder="Search by Doc No, Voucher Name…"
            searchText={searchText}
            onSearchChange={setSearchText}
            onPageChange={(p) => patchUrl({ page: String(p) })}
            pageSize={pageSize}
            onPageSizeChange={(size) =>
              patchUrl({
                page_size: String(size),
                page: '1',
              })
            }
            onRowClick={(r) => handleRecordClick(r.id, company)}
            rowClassName="entity-list-row cursor-pointer"
            emptyText="No Voucher Entries Found."
            selectCompanyText="Select A Company To Load Voucher Entries."
          />
        </Col>
      </Row>

      <JournalEntryModal
        show={entryModal.open}
        mode={modalMode}
        entry={recordActions.selectedRecord}
        companies={companies}
        companiesLoading={companiesLoading}
        onHide={() => {
          entryModal.hide();
          recordActions.setSelectedRecord(null);
        }}
        selectedComp={company}
        onSave={handleSave}
        submitting={submitting}
      />

      {(submitModal.open || resubmitModal.open) && (
        <ActionConfirmModal
          show={submitModal.open || resubmitModal.open}
          onHide={() => {
            submitModal.hide();
            resubmitModal.hide();
          }}
          onConfirm={() => handleAction(submitModal.open ? 'submit' : 'resubmit')}
          itemName={recordActions.selectedRecord?.doc_no || 'DRAFT'}
          message={
            submitModal.open
              ? `Post voucher "${recordActions.selectedRecord?.doc_no || 'DRAFT'}"?`
              : `Resubmit voucher "${recordActions.selectedRecord?.doc_no || 'DRAFT'}"?`
          }
        />
      )}

      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
};

export default JournalManagementPage;
