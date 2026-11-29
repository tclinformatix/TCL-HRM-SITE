'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import PageTitle from '@/components/ui/PageTitle'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModal } from '@/hooks/useModalView'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'

import { comparativeStatementApi } from './utils/comparativeStatementApi'
import ComparativeStatementFilters from './components/ComparativeStatementFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useComparativeStatementTableConfig } from './hooks/useComparativeStatementTableConfig'
import CreateComparativeStatementModal from './components/CreateComparativeStatementModal'
import useUtilsOptions from '@/hooks/useUtilsOptions'

const FEATURE_NAME = 'comparative-statement'

const ComparativeStatementsPage = () => {
  const router = useRouter()

  // 1. Permissions
  const { loading: permissionsLoading, can: csPermissions } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'audit-view', 'audit-view-model', 'submit', 'resubmit'
  ])

  // 2. Utils Loader
  const [company, setCompany] = useState('')

  const {
    initLoading,
    companies = [],
    status: rawStatuses = {},
  } = useModuleUtils(
    comparativeStatementApi.getUtils,
    {
      companies: [],
      status: {},
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company_id',
      errorMessage: 'Failed to load Comparative Statement options',
      useParamsObject: true,
    }
  )

  // Paginated, server-searchable RFQ filter (comparision-cs/utils `request_for_quotations`)
  const rfqField = useUtilsOptions(comparativeStatementApi.getUtils, 'request_for_quotations', {
    params: { company_id: company }, enabled: !!company, labelKey: 'rfq_no',
  })

  // Options mapping
  const companyOptions = useOpt(companies, 'id', 'company_name')
  const statusOptions = useOpt(rawStatuses)
  const rfqOptions = rfqField.options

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
    filterKeys: ['rfq', 'status', 'date_from', 'date_to'],
    defaultPageSize: 10,
    urlCompanyKey: 'company_id',
  })

  // 4. Fetch Paginated List
  const fetchCsList = useCallback(async (companyId, size, pageNum, filters) => {
    return comparativeStatementApi.list(companyId, size, pageNum, filters)
  }, [])

  const {
    dataList: statements,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchStatements,
  } = useFetchList(fetchCsList, {
    errorMessage: 'Failed to fetch Comparative Statements.',
  })

  useEffect(() => {
    if (company && !initLoading) {
      fetchStatements(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchStatements, initLoading])

  // Modals & Record Actions Setup
  const createModal = useModal()

  const recordActions = useRecordActions({
    modelName: 'Comparative Statement',
    basePath: '/procurement-management/comparative-statement',
    selectedCompany: company,
    urlCompanyKey: 'company_id',
    historyApiFn: comparativeStatementApi.getHistory,
    modelHistoryApiFn: comparativeStatementApi.getModelHistory,
    recordLabel: (row) => row?.comparison_no || 'Comparative Statement',
    onDeleteSuccess: () => {
      fetchStatements(company, pageNo, pageSize, activeFilters)
    },
  })

  const handleViewDetails = useCallback(
    (row) => {
      router.push(`/procurement-management/comparative-statement/${row.id}?company_id=${company}`)
    },
    [router, company]
  )

  const can = useMemo(
    () => ({
      create: csPermissions.create,
      update: csPermissions.update,
      auditView: csPermissions.auditView,
      auditViewModel: csPermissions.auditViewModel,
    }),
    [csPermissions]
  )

  const { columns, actions } = useComparativeStatementTableConfig({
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
        title="Comparative Statement"
      >
        <PageTitle title="Comparative Statement" />

        <Row>
          <Col xl={12}>
            <ComparativeStatementFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              rfqOptions={rfqOptions}
              rfqDropdown={rfqField.dropdownProps}
              statusOptions={statusOptions}
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onResetFilter={handleClearFilters}
              onClearFilters={handleClearFilters}
              canResetFilter={activeFilterCount > 0}
              canCreate={can.create}
              onCreateClick={createModal.show}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            <SmartTableSection
              title="All Comparative Statements"
              titleIcon="solar:clipboard-list-broken"
              company={company}
              data={statements}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by Comparison No, RFQ No, Status…"
              searchText={searchText}
              onSearchChange={setSearchText}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onRowClick={handleViewDetails}
              rowClassName="entity-list-row cursor-pointer"
              emptyText="No Comparative Statements Found."
              selectCompanyText="Select A Company To Load Comparative Statements."
            />
          </Col>
        </Row>

        <CreateComparativeStatementModal
          show={createModal.open}
          onHide={createModal.hide}
          companyId={company}
          onSuccess={(newCS) => {
            if (newCS?.id) {
              router.push(`/procurement-management/comparative-statement/${newCS.id}?company_id=${company}`)
            } else {
              fetchStatements(company, pageNo, pageSize, activeFilters)
            }
          }}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default ComparativeStatementsPage
