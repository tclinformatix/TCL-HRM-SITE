'use client';

import React, { useCallback, useMemo } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useRouter } from 'next/navigation';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import {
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
import { RECEIPT_MANAGEMENT_CONFIG } from './config/module.config';
import { receiptApi } from './utils/receiptApi';
import ReceiptFilters from './components/ReceiptFilters';
import ReceiptModal from './modals/ReceiptModal';
import { useReceiptTableConfig } from './hooks/useReceiptTableConfig';

const FILTER_KEYS = ['status', 'receipt_type', 'date_from', 'date_to'];

const ReceiptManagementPage = () => {
  const router = useRouter();

  const { loading: permissionsLoading, can } = useFeaturePermissions(
    RECEIPT_MANAGEMENT_CONFIG,
    RECEIPT_MANAGEMENT_CONFIG.listPermissions
  );

  const fetchCompanies = useCallback(async () => {
    const res = await receiptApi.lookups.companies();
    const list = (res?.companies || res?.results || []).map((c) => ({
      id: c.id,
      company_name: c.company_name || c.label,
    }));
    return { companies: list };
  }, []);

  const {
    selectedCompany: company,
    setCompany,
    companyOptions,
    isLoading: companiesLoading,
    error: utilsError,
  } = useCompanySolver(fetchCompanies, { urlKey: 'company' });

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

  const appliedFilters = useMemo(() => {
    const out = [];
    if (activeFilters.status) out.push({ key: 'status', label: 'Status', value: activeFilters.status });
    if (activeFilters.receipt_type) out.push({ key: 'receipt_type', label: 'Type', value: activeFilters.receipt_type });
    if (activeFilters.date_from) out.push({ key: 'date_from', label: 'From', value: activeFilters.date_from });
    if (activeFilters.date_to) out.push({ key: 'date_to', label: 'To', value: activeFilters.date_to });
    return out;
  }, [activeFilters]);

  const listQuery = useQuery({
    queryKey: ['receipts-register', company, pageNo, pageSize, activeFilters],
    queryFn: () =>
      receiptApi.receipts.fetch({
        company,
        status: activeFilters?.status || undefined,
        receiptType: activeFilters?.receipt_type || undefined,
        dateFrom: activeFilters?.date_from || undefined,
        dateTo: activeFilters?.date_to || undefined,
        page: pageNo,
        pageSize,
      }),
    enabled: Boolean(company),
    placeholderData: keepPreviousData,
  });

  const { items: receipts, pagination } = useMemo(
    () => normalizePaginatedResponse(listQuery.data),
    [listQuery.data]
  );

  const refresh = useCallback(() => {
    listQuery.refetch();
  }, [listQuery]);

  const createModal = useModal();

  const recordActions = useRecordActions({
    modelName: RECEIPT_MANAGEMENT_CONFIG.modelName,
    basePath: RECEIPT_MANAGEMENT_CONFIG.basePath,
    selectedCompany: company,
    historyApiFn: receiptApi.receipts.getHistory,
    modelHistoryApiFn: receiptApi.receipts.getHistory,
    recordLabel: RECEIPT_MANAGEMENT_CONFIG.recordLabel,
  });

  const { columns, actions } = useReceiptTableConfig({
    onHistory: recordActions.recordHistoryModal.show,
  });

  const tableCan = useMemo(
    () => ({
      view: can.view,
      auditView: can.auditView,
      auditViewModel: can.auditViewModel,
    }),
    [can]
  );

  const filteredReceipts = useMemo(() => {
    const q = (searchText || '').trim().toLowerCase();
    if (!q) return receipts;
    return receipts.filter((p) =>
      [p.receipt_no, p.payer_display, p.payer_name, p.bank_account_number].some((v) =>
        v?.toLowerCase?.().includes(q)
      )
    );
  }, [receipts, searchText]);

  const handleRowClick = useCallback(
    (row) => {
      router.push(`/accounting/receipt-management/${row.id}?company=${company}`);
    },
    [router, company]
  );

  if (permissionsLoading || companiesLoading) {
    return (
      <LoadingComponent
        subName={RECEIPT_MANAGEMENT_CONFIG.subName}
        title={RECEIPT_MANAGEMENT_CONFIG.title}
        message="Loading receipts workspace..."
      />
    );
  }

  return (
    <ModuleGuard
      config={RECEIPT_MANAGEMENT_CONFIG}
      can={can}
      apiError={utilsError || listQuery.error}
      isLoading={false}
    >
      <PageTitle title="Receipts" />

      <Row>
        <Col xl={12}>
          <ReceiptFilters
            companyOptions={companyOptions}
            company={company}
            onCompanyChange={handleCompanyChange}
            filters={activeFilters}
            onFilterChange={handleFilterChange}
            onClearFilters={handleClearFilters}
            activeFilters={appliedFilters}
            activeFilterCount={activeFilterCount}
            canCreate={can.create}
            onCreate={createModal.show}
            canAuditViewModel={can.auditViewModel}
            onOpenModelHistory={recordActions.modelHistoryModal.show}
          />

          <div
            className="mb-3 border rounded p-2 bg-light d-flex align-items-center"
            {...guideAnchor('receipt-management.hint')}
          >
            <IconifyIcon icon="solar:info-circle-broken" className="me-2 text-muted fs-18" />
            <small className="text-muted">
              Click a row to open the receipt, run its maker-checker approval lifecycle (submit → approve → post) and manage receivable allocations.
            </small>
          </div>

          <SmartTableSection
            title="Receipt Register"
            titleIcon="solar:wallet-money-broken"
            guideId={RECEIPT_MANAGEMENT_CONFIG.guideId}
            company={company}
            data={filteredReceipts}
            columns={columns}
            actions={actions}
            can={tableCan}
            pagination={pagination}
            tableLoading={listQuery.isFetching}
            searchPlaceholder="Search by receipt no, payer…"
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
            onRowClick={handleRowClick}
            emptyText="No receipts found."
            selectCompanyText="Select a company to view receipts."
          />
        </Col>
      </Row>

      <ReceiptModal
        show={createModal.open}
        companyId={company}
        onHide={createModal.hide}
        onSaved={(receipt) => {
          createModal.hide();
          showToast('Receipt created.', 'success');
          if (receipt?.id) {
            router.push(`/accounting/receipt-management/${receipt.id}?company=${company}`);
          } else {
            refresh();
          }
        }}
        showAlert={showToast}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
};

export default ReceiptManagementPage;
