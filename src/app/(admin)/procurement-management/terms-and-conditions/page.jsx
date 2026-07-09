'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModal } from '@/hooks/useModalView'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'

import { termsAndConditionsApi } from './utils/termsAndConditionsApi'
import TermsAndConditionsFilters from './components/TermsAndConditionsFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useTermsAndConditionsTableConfig } from './hooks/useTermsAndConditionsTableConfig'
import CreateTermsAndConditionsModal from './modals/CreateTermsAndConditionsModal'

const FEATURE_NAME = 'terms-and-conditions'

const TermsAndConditionsPage = () => {
  const router = useRouter()

  // 1. Permissions
  const { loading: permissionsLoading, can: tcPermissions } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  const can = useMemo(
    () => ({
      create: tcPermissions.create,
      update: tcPermissions.update,
      delete: tcPermissions.delete,
      auditView: tcPermissions.auditView,
      auditViewModel: tcPermissions.auditViewModel,
    }),
    [tcPermissions]
  )

  // 2. Utils Loader
  const [company, setCompany] = useState('')

  const fetchTcUtils = useCallback(async () => {
    const response = await termsAndConditionsApi.getUtils()
    if (response && Array.isArray(response.companies)) {
      response.companies = response.companies.flat()
    }
    return response
  }, [])

  const {
    initLoading,
    companies = [],
  } = useModuleUtils(
    fetchTcUtils,
    {
      companies: [],
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company',
      errorMessage: 'Failed to load Terms & Conditions options',
    }
  )

  // Options mapping
  const companyOptions = useOpt(companies, 'id', 'company_name')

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
    filterKeys: ['is_active'],
    defaultPageSize: 10,
    urlCompanyKey: 'company',
  })

  // 4. Fetch Paginated List
  const fetchTcList = useCallback(async (companyId, size, pageNum, filters) => {
    return termsAndConditionsApi.list(companyId, size, pageNum, filters)
  }, [])

  const {
    dataList: itemsList,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchItems,
  } = useFetchList(fetchTcList, {
    errorMessage: 'Failed to fetch Terms & Conditions.',
  })

  useEffect(() => {
    if (company && !initLoading) {
      fetchItems(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchItems, initLoading])

  // Modals & Record Actions Setup
  const createModal = useModal()
  const [submitting, setSubmitting] = useState(false)

  const recordActions = useRecordActions({
    modelName: 'Terms & Conditions',
    basePath: '/procurement-management/terms-and-conditions',
    selectedCompany: company,
    urlCompanyKey: 'company',
    deleteApiFn: termsAndConditionsApi.delete,
    historyApiFn: termsAndConditionsApi.getHistory,
    modelHistoryApiFn: termsAndConditionsApi.getModelHistory,
    recordLabel: (row) => row?.title || 'Terms & Conditions Template',
    onDeleteSuccess: () => {
      fetchItems(company, pageNo, pageSize, activeFilters)
    },
  })

  // Form Submission for Create Terms and Conditions
  const handleCreate = async (data) => {
    setSubmitting(true)
    try {
      const res = await termsAndConditionsApi.create(data)
      showToast('Terms & Conditions created successfully.', 'success')
      createModal.hide()
      if (res && res.id) {
        router.push(`/procurement-management/terms-and-conditions/${res.id}?company=${company}`)
      } else {
        fetchItems(company, pageNo, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create Terms & Conditions.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const { columns, actions } = useTermsAndConditionsTableConfig({
    can,
    onView: recordActions.handleView,
    onDelete: (row) => {
      recordActions.setSelectedRecord(row)
      recordActions.deleteConfirmModal.show()
    },
    onHistory: (row) => {
      recordActions.setSelectedRecord(row)
      recordActions.recordHistoryModal.show()
    },
  })

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Procurement Management"
        title="Terms & Conditions"
      >
        <PageTitle title="Terms & Conditions" />

        <Row>
          <Col xl={12}>
            <TermsAndConditionsFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onClearFilters={handleClearFilters}
              canResetFilter={activeFilterCount > 0}
              canCreate={can.create}
              onCreateClick={createModal.show}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            <SmartTableSection
              title="All Terms & Conditions"
              titleIcon="solar:clipboard-list-broken"
              titleBadge={pagination.totalRecords}
              company={company}
              data={itemsList}
              columns={columns}
              actions={actions}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by Title, Description…"
              searchText={searchText}
              onSearchChange={setSearchText}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onRowClick={recordActions.handleView}
              rowClassName="entity-list-row cursor-pointer"
              emptyText="No Terms & Conditions Found."
              selectCompanyText="Select A Company To Load Terms & Conditions."
            />
          </Col>
        </Row>

        <CreateTermsAndConditionsModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreate}
          company={company}
          submitting={submitting}
        />

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default TermsAndConditionsPage
