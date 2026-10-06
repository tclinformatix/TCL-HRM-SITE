'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'

import PageAccessGuard from '@/components/guards/PageAccessGuard'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import PageTitle from '@/components/ui/PageTitle'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import useFetchList from '@/hooks/useFetchList'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import SmartTableSection from '@/components/table/SmartTableSection'
import { showToast } from '@/utils/toast'

// Feature Imports
import { messFoodingHeaderApi } from './utils/messFoodingHeaderApi'
import MessFoodingHeaderFilters from './components/MessFoodingHeaderFilters'
import { useMessFoodingHeaderTableConfig } from './hooks/useMessFoodingHeaderTableConfig'
import CreateMessFoodingHeaderModal from './modals/CreateMessFoodingHeaderModal'

const FEATURE_NAME = 'mess-fooding-management'

const MessFoodingManagementPage = () => {
  const router = useRouter()

  // 1. RBAC Permissions
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  // 2. Company Filter Context
  const {
    companies,
    companyId: company,
    loading: companyLoading,
    handleCompanyChange,
  } = useCompanyFilter(async () => {
    const res = await messFoodingHeaderApi.getUtils({ static: 'true' })
    return res?.companies || []
  })

  // 3. Static Utilities (Status options)
  const [statusOptions, setStatusOptions] = useState([
    { value: 'DRAFT', label: 'Draft' },
    { value: 'SUBMITTED', label: 'Submitted' },
    { value: 'FINALIZED', label: 'Finalized' },
    { value: 'COLLECTED', label: 'Collected' },
  ])

  useEffect(() => {
    let active = true
    messFoodingHeaderApi
      .getUtils({ static: 'true' })
      .then((res) => {
        if (active && res?.status) {
          const opts = Object.entries(res.status).map(([val, lbl]) => ({
            value: val,
            label: lbl,
          }))
          if (opts.length) setStatusOptions(opts)
        }
      })
      .catch(() => {})

    return () => {
      active = false
    }
  }, [])

  // 4. Cascading Dropdown Config & Dependency Hook
  const dropdownConfig = useMemo(
    () => ({
      company: {
        value: company,
        queryParamKey: 'company_id',
      },
      mess_fooding: {
        dependsOn: 'company',
        apiKey: 'mess_fooding',
        queryParamKey: 'mess_fooding_id',
        responseKey: 'mess_fooding',
        searchParam: 'mess_fooding_search',
        pageParam: 'mess_fooding_page',
        label: 'Mess Fooding',
        valueKey: 'id',
        labelKey: (item) => item.location__name || item.location_name || item.name || `Setup #${item.id || item.pk}`,
      },
      pay_period: {
        dependsOn: 'company',
        apiKey: 'pay_period',
        queryParamKey: 'pay_period_id',
        responseKey: 'payperiods',
        pageParam: 'payperiods_page',
        label: 'Pay Period',
        valueKey: 'id',
        labelKey: (item) => item.period_name,
      },
      status: {
        apiKey: 'static',
        queryParamKey: 'status',
        label: 'Status',
        options: statusOptions,
        isStatic: true,
      },
    }),
    [company, statusOptions],
  )

  const {
    appliedFilters,
    fields,
    handleFilterChange,
    handleClearFilters,
    searchText,
    setSearchText,
    pageNo,
    pageSize,
    activeFilters,
    activeFilterCount,
    patchUrl,
  } = useDependencyDropdowns(messFoodingHeaderApi.getUtils, dropdownConfig, {
    defaultPageSize: 20,
  })

  // 5. Paginated List Fetching
  const {
    dataList: records,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList,
  } = useFetchList(messFoodingHeaderApi.get, {
    companyId: company,
    page: pageNo,
    pageSize: pageSize,
    filters: activeFilters,
    passAsObject: true,
    autoFetch: Boolean(company) && !companyLoading,
    errorMessage: 'Failed to fetch mess fooding header records.',
  })

  // 6. Modal Controllers & State
  const createModal = useModal()
  const [submitting, setSubmitting] = useState(false)

  // 7. Record Actions (View Navigation, History Modals)
  const recordActions = useRecordActions({
    modelName: 'Mess Fooding Management',
    basePath: '/mess-fooding/mess-fooding-management',
    selectedCompany: company,
    urlCompanyKey: 'company',
    historyApiFn: messFoodingHeaderApi.getHistory,
    modelHistoryApiFn: messFoodingHeaderApi.getModelHistory,
  })

  const handleCreate = async (payload) => {
    setSubmitting(true)
    try {
      const res = await messFoodingHeaderApi.create(payload)
      showToast('Mess fooding header created successfully.', 'success')
      createModal.hide()
      if (res?.pk || res?.id) {
        router.push(`/mess-fooding/mess-fooding-management/${res.pk || res.id}`)
      } else {
        fetchList(company, pageNo, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create mess fooding header.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // 8. Table Configuration
  const { columns, actions } = useMessFoodingHeaderTableConfig({
    can,
    onView: recordActions.handleView,
    onHistory: (row) => recordActions.openHistory(row),
  })

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || companyLoading}
        subName="Mess Fooding"
        title="Mess Fooding Management"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Mess Fooding Management" />

        <Row>
          <Col xl={12}>
            {/* High-density Filters Section */}
            <MessFoodingHeaderFilters
              companyOptions={companies}
              company={company}
              onCompanyChange={handleCompanyChange}
              fields={fields}
              onFilterChange={handleFilterChange}
              onResetFilters={handleClearFilters}
              activeFilterCount={activeFilterCount}
              appliedFilters={appliedFilters}
              canCreate={can.create}
              canAuditViewModel={Boolean(can?.auditViewModel)}
              onCreateClick={createModal.show}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            {/* Smart Table Section */}
            <SmartTableSection
              title="Mess Fooding Management"
              titleIcon="solar:tuning-square-2-broken"
              data={records}
              columns={columns}
              actions={actions}
              can={can}
              isNavigation={true}
              searchPlaceholder="Company name, Location name, Period name"
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) =>
                patchUrl({
                  page_size: String(size),
                  page: '1',
                })
              }
              onPageChange={(p) => patchUrl({ page: String(p) })}
              company={company}
              onRowClick={recordActions.handleView}
              rowClassName="entity-list-row cursor-pointer"
              emptyText={!company ? 'Select a company to load records.' : 'No mess fooding header records found.'}
              emptyAction={
                can.create && company
                  ? {
                      label: 'Create Header',
                      icon: 'solar:add-circle-broken',
                      variant: 'primary',
                      onClick: createModal.show,
                    }
                  : null
              }
            />
          </Col>
        </Row>

        {/* Create Modal */}
        <CreateMessFoodingHeaderModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreate}
          companies={companies}
          preselectedCompany={company}
          submitting={submitting}
        />

        {/* Module Action Modals (History Modals) */}
        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default MessFoodingManagementPage
