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
import { PAYMENT_MANAGEMENT_CONFIG } from './config/module.config';
import { paymentApi } from './utils/paymentApi';
import PaymentFilters from './components/PaymentFilters';
import PaymentModal from './modals/PaymentModal';
import { usePaymentTableConfig } from './hooks/usePaymentTableConfig';

const FILTER_KEYS = ['status', 'payment_type', 'date_from', 'date_to'];

const PaymentManagementPage = () => {
  const router = useRouter();

  const { loading: permissionsLoading, can } = useFeaturePermissions(
    PAYMENT_MANAGEMENT_CONFIG,
    PAYMENT_MANAGEMENT_CONFIG.listPermissions
  );

  const fetchCompanies = useCallback(async () => {
    const res = await paymentApi.lookups.companies();
    const list = (res?.results || []).map((c) => ({
      id: c.id,
      company_name: c.label,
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
    if (activeFilters.payment_type) out.push({ key: 'payment_type', label: 'Type', value: activeFilters.payment_type });
    if (activeFilters.date_from) out.push({ key: 'date_from', label: 'From', value: activeFilters.date_from });
    if (activeFilters.date_to) out.push({ key: 'date_to', label: 'To', value: activeFilters.date_to });
    return out;
  }, [activeFilters]);

  const listQuery = useQuery({
    queryKey: ['payments-register', company, pageNo, pageSize, activeFilters],
    queryFn: () =>
      paymentApi.payments.fetch({
        company,
        status: activeFilters?.status || undefined,
        paymentType: activeFilters?.payment_type || undefined,
        dateFrom: activeFilters?.date_from || undefined,
        dateTo: activeFilters?.date_to || undefined,
        page: pageNo,
        pageSize,
      }),
    enabled: Boolean(company),
    placeholderData: keepPreviousData,
  });

  const { items: payments, pagination } = useMemo(
    () => normalizePaginatedResponse(listQuery.data),
    [listQuery.data]
  );

  const refresh = useCallback(() => {
    listQuery.refetch();
  }, [listQuery]);

  const createModal = useModal();

  const recordActions = useRecordActions({
    modelName: PAYMENT_MANAGEMENT_CONFIG.modelName,
    basePath: PAYMENT_MANAGEMENT_CONFIG.basePath,
    selectedCompany: company,
    historyApiFn: paymentApi.payments.getHistory,
    modelHistoryApiFn: paymentApi.payments.getHistory,
    recordLabel: PAYMENT_MANAGEMENT_CONFIG.recordLabel,
  });

  const { columns, actions } = usePaymentTableConfig({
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

  const filteredPayments = useMemo(() => {
    const q = (searchText || '').trim().toLowerCase();
    if (!q) return payments;
    return payments.filter((p) =>
      [p.payment_no, p.payee_name, p.supplier_name].some((v) =>
        v?.toLowerCase?.().includes(q)
      )
    );
  }, [payments, searchText]);

  const handleRowClick = useCallback(
    (row) => {
      router.push(`/accounting/payment-management/${row.id}?company=${company}`);
    },
    [router, company]
  );

  if (permissionsLoading || companiesLoading) {
    return (
      <LoadingComponent
        subName={PAYMENT_MANAGEMENT_CONFIG.subName}
        title="Payments (AP)"
        message="Loading payments workspace..."
      />
    );
  }

  return (
    <ModuleGuard
      config={PAYMENT_MANAGEMENT_CONFIG}
      can={can}
      apiError={utilsError || listQuery.error}
      isLoading={false}
    >
      <PageTitle title="Payments (AP)" />

      <Row>
        <Col xl={12}>
          <PaymentFilters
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
            {...guideAnchor('payment-management.hint')}
          >
            <IconifyIcon icon="solar:info-circle-broken" className="me-2 text-muted fs-18" />
            <small className="text-muted">
              Click a row to open the payment, run its lifecycle (submit → release → post) and view the signatory approval chain. Sensitive actions are confirmed before they run.
            </small>
          </div>

          <SmartTableSection
            title="Payment Register"
            titleIcon="solar:wallet-money-broken"
            guideId={PAYMENT_MANAGEMENT_CONFIG.guideId}
            company={company}
            data={filteredPayments}
            columns={columns}
            actions={actions}
            can={tableCan}
            pagination={pagination}
            tableLoading={listQuery.isFetching}
            searchPlaceholder="Search by payment no, payee…"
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
            emptyText="No payments found."
            selectCompanyText="Select a company to view payments."
          />
        </Col>
      </Row>

      <PaymentModal
        show={createModal.open}
        companyId={company}
        onHide={createModal.hide}
        onSaved={(payment) => {
          createModal.hide();
          showToast('Payment created.', 'success');
          if (payment?.id) {
            router.push(`/accounting/payment-management/${payment.id}?company=${company}`);
          } else {
            refresh();
          }
        }}
      />

      <ModuleActionModals recordActions={recordActions} />
    </ModuleGuard>
  );
};

export default PaymentManagementPage;
