'use client'

import React, { useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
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

// Module imports
import { messFoodingApi } from './utils/messFoodingApi'
import MessFoodingFilters from './components/MessFoodingFilters'
import { useMessFoodingTableConfig } from './hooks/useMessFoodingTableConfig'
import CreateMessFoodingModal from './modals/CreateMessFoodingModal'
import EditMessFoodingModal from './modals/EditMessFoodingModal'

const FEATURE_NAME = 'mess-fooding-config'

const MessFoodingPage = () => {
  // 1. Permissions
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME)

  // 2. Company Filter Context
  const {
    companies,
    companyId: company,
    loading: companyLoading,
    handleCompanyChange,
  } = useCompanyFilter(async () => {
    const res = await messFoodingApi.getUtils({ static: 'true' })
    return res?.companies || []
  })

  // 3. Cascading Dropdown Config & Dependency Hook
  const dropdownConfig = useMemo(
    () => ({
      company: {
        value: company,
        queryParamKey: 'company_id',
      },
      location: {
        dependsOn: 'company',
        apiKey: 'location',
        queryParamKey: 'location_id',
        responseKey: 'locations',
        label: 'Location',
        pageParam: 'locations_page',
        labelKey: (item) => (item.location_code ? `${item.location_code} - ${item.name}` : item.name),
        valueKey: 'id',
      },
    }),
    [company],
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
  } = useDependencyDropdowns(messFoodingApi.getUtils, dropdownConfig, {
    defaultPageSize: 20,
  })

  // 4. Paginated List Fetching
  const {
    dataList: records,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList,
  } = useFetchList(messFoodingApi.get, {
    companyId: company,
    page: pageNo,
    pageSize: pageSize,
    filters: activeFilters,
    passAsObject: true,
    autoFetch: Boolean(company) && !companyLoading,
    errorMessage: 'Failed to fetch mess fooding records.',
  })

  // 5. Modal Controllers & Selection State
  const createModal = useModal()
  const editModal = useModal()
  const [selectedRecord, setSelectedRecord] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  // 6. Record Actions (Row History, Model History, Delete Confirm)
  const recordActions = useRecordActions({
    modelName: 'Mess Fooding',
    selectedCompany: company,
    urlCompanyKey: 'company',
    deleteApiFn: messFoodingApi.delete,
    historyApiFn: messFoodingApi.getHistory,
    modelHistoryApiFn: messFoodingApi.getModelHistory,
    recordLabel: (row) => row?.location_name || 'Mess Fooding Configuration',
    onDeleteSuccess: () => {
      fetchList(company, pageNo, pageSize, activeFilters)
    },
  })


  const handleEdit = (row) => {
    setSelectedRecord(row)
    editModal.show()
  }

  const handleCreate = async (payload) => {
    setSubmitting(true)
    try {
      await messFoodingApi.create(payload)
      showToast('Mess fooding record created successfully.', 'success')
      createModal.hide()
      fetchList(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to create mess fooding record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdate = async (id, payload) => {
    setSubmitting(true)
    try {
      await messFoodingApi.update(id, payload)
      showToast('Mess fooding record updated successfully.', 'success')
      editModal.hide()
      fetchList(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to update mess fooding record.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // 7. Table Configuration
  const { columns, actions } = useMessFoodingTableConfig({
    can,
    onEdit: handleEdit,
    onDelete: (row) => recordActions.openDelete(row),
    onHistory: (row) => recordActions.openHistory(row),
  })

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || companyLoading}
        subName="Mess Fooding"
        title="Mess Fooding Config"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Mess Fooding Config" />

        <Row>
          <Col xl={12}>
            {/* Filters Section */}
            <MessFoodingFilters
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
              title="Mess Fooding Configurations"
              titleIcon="solar:tuning-square-2-broken"
              data={records}
              columns={columns}
              actions={actions}
              can={can}
              isNavigation={false}
              searchPlaceholder="search by location name"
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
              emptyText={!company ? 'Select a company to load records.' : 'No mess fooding records found.'}
              emptyAction={
                can.create && company
                  ? {
                      label: 'Create Mess Fooding Config',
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
        <CreateMessFoodingModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreate}
          companies={companies}
          preselectedCompany={company}
          submitting={submitting}
        />

        {/* Edit Modal */}
        <EditMessFoodingModal
          show={editModal.open}
          onHide={editModal.hide}
          onSubmit={handleUpdate}
          record={selectedRecord}
          companies={companies}
          preselectedCompany={company}
          submitting={submitting}
        />


        {/* Action Modals (Delete Confirm, Record History, Model History) */}
        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default MessFoodingPage