'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'

import { supplierQuotationApi } from './utils/supplierQuotationApi'
import SupplierQuotationFilters from './components/SupplierQuotationFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useSupplierQuotationTableConfig } from './hooks/useSupplierQuotationTableConfig'
import useUtilsOptions from '@/hooks/useUtilsOptions'

const FEATURE_NAME = 'supplier-quotation'

const SupplierQuotationsPage = () => {
  const router = useRouter()

  // 1. Permissions
  const { loading: permissionsLoading, can: sqPermissions } = useModulePermissions(FEATURE_NAME, [
    'view', 'audit-view', 'audit-view-model'
  ])

  const can = useMemo(
    () => ({
      auditView: sqPermissions.auditView,
      auditViewModel: sqPermissions.auditViewModel,
    }),
    [sqPermissions]
  )

  // 2. Utils Loader
  const [company, setCompany] = useState('')

  const {
    initLoading,
    companies = [],
    status: rawStatuses = {},
  } = useModuleUtils(
    supplierQuotationApi.getUtils,
    {
      companies: [],
      status: {},
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company_id',
      errorMessage: 'Failed to load Supplier Quotation options',
      useParamsObject: true,
    }
  )

  // Paginated, server-searchable filter pickers (supplier-quotation/utils keys)
  const rfqField = useUtilsOptions(supplierQuotationApi.getUtils, 'rfqs', {
    params: { company_id: company }, enabled: !!company, labelKey: 'rfq_no',
  })
  const supplierField = useUtilsOptions(supplierQuotationApi.getUtils, 'suppliers', {
    params: { company_id: company }, enabled: !!company, labelKey: 'supplier_name',
  })

  // Options mapping
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusOptions = useOpt(rawStatuses)
  const rfqOptions = rfqField.options
  const supplierOptions = supplierField.options

  // 3. Filters setup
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
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['rfq', 'supplier', 'status', 'date_from', 'date_to'],
    defaultPageSize: 10,
    urlCompanyKey: 'company_id',
  })

  // 4. Fetch Paginated List
  const fetchSqList = useCallback(async (companyId, size, pageNum, filters) => {
    return supplierQuotationApi.list(companyId, size, pageNum, filters)
  }, [])

  const {
    dataList: quotations,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchQuotations,
  } = useFetchList(fetchSqList, {
    errorMessage: 'Failed to fetch supplier quotations.',
  })

  useEffect(() => {
    if (company && !initLoading) {
      fetchQuotations(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchQuotations, initLoading])

  // Modals & Record Actions Setup
  const recordActions = useRecordActions({
    modelName: 'Supplier Quotation',
    basePath: '/procurement-management/supplier-quotation',
    selectedCompany: company,
    urlCompanyKey: 'company_id',
    historyApiFn: supplierQuotationApi.getHistory,
    modelHistoryApiFn: supplierQuotationApi.getModelHistory,
    recordLabel: (row) => row?.quotation_no || 'Supplier Quotation',
    onDeleteSuccess: () => {
      fetchQuotations(company, pageNo, pageSize, activeFilters)
    },
  })

  const handleViewDetails = useCallback(
    (row) => {
      router.push(`/procurement-management/supplier-quotation/${row.id}?company_id=${company}`)
    },
    [router, company]
  )

  const { columns, actions } = useSupplierQuotationTableConfig({
    recordHistory: recordActions.recordHistoryModal,
    onView: handleViewDetails,
  })

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Procurement Management"
        title="Supplier Quotation"
      >
        <PageTitle title="Supplier Quotation" />

        <Row>
          <Col xl={12}>
            <SupplierQuotationFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              rfqOptions={rfqOptions}
              rfqDropdown={rfqField.dropdownProps}
              supplierOptions={supplierOptions}
              supplierDropdown={supplierField.dropdownProps}
              statusOptions={statusOptions}
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onResetFilter={handleClearFilters}
              onClearFilters={handleClearFilters}
              canResetFilter={activeFilterCount > 0}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            <SmartTableSection
              title="All Supplier Quotations"
              titleIcon="solar:clipboard-list-broken"
              company={company}
              data={quotations}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by Quotation No, Requisition No, Status…"
              searchText={searchText}
              onSearchChange={setSearchText}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onRowClick={handleViewDetails}
              rowClassName="entity-list-row cursor-pointer"
              emptyText="No Supplier Quotations Found."
              selectCompanyText="Select A Company To Load Supplier Quotations."
            />
          </Col>
        </Row>

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default SupplierQuotationsPage
