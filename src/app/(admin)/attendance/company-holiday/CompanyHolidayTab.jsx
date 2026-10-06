'use client'

import { useEffect, useState, useMemo, useCallback } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'
import useFetchList from '@/hooks/useFetchList'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import useRecordActions, { ModuleActionModals } from '@/hooks/useRecordActions'
import SmartTableSection from '@/components/table/SmartTableSection'

import { companyHolidayApi } from './utils/companyHolidayApi'
import { useCompanyHolidayTableConfig } from './hooks/useCompanyHolidayTableConfig'
import CompanyHolidayFilters from './components/CompanyHolidayFilters'

import CreateCompanyHolidayModal from './modals/CreateCompanyHolidayModal'
import EditCompanyHolidayModal from './modals/EditCompanyHolidayModal'
import ViewCompanyHolidayModal from './modals/ViewCompanyHolidayModal'

export const CompanyHolidayTab = ({ isTab = true }) => {
  const searchParams = useSearchParams()
  const [submitting, setSubmitting] = useState(false)

  // 1. Permission checks
  const { loading: permissionsLoading, can } = useModulePermissions('company-holiday', [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  // 2. Global Company Filter
  const {
    companies,
    companyId: company,
    loading: initLoading,
    handleCompanyChange,
  } = useCompanyFilter(() => companyHolidayApi.getUtils({ static: 'true' }).then(r => r.companies || []))

  // 3. Cascading Dropdown Schema
  const dropdownFields = useMemo(() => ({
    location_id: {
      dependsOn: 'company',
      apiKey: 'location',
      queryParamKey: 'location_id',
      responseKey: 'locations',
      label: 'Location',
      valueKey: 'id',
      labelKey: 'name',
    },
  }), [])

  // 4. Cascading Dropdowns & URL sync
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
    handlePageChange,
    handlePageSizeChange,
  } = useDependencyDropdowns(
    companyHolidayApi.getUtils,
    {
      company: { value: company, queryParamKey: 'company_id' },
      location_id: dropdownFields.location_id,
    },
    { defaultPageSize: 20 }
  )

  // 5. Fetch list hook
  const {
    dataList: holidays,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchHolidays,
  } = useFetchList(companyHolidayApi.list, {
    errorMessage: 'Failed to fetch company holidays.',
    companyId: company,
    page: pageNo,
    pageSize: pageSize,
    filters: activeFilters,
    passAsObject: true,
    autoFetch: !initLoading,
  })

  // 6. Record Actions (delete, history)
  const recordActions = useRecordActions({
    modelName: 'Company Holiday',
    selectedCompany: company,
    deleteApiFn: companyHolidayApi.delete,
    historyApiFn: companyHolidayApi.getHistory,
    modelHistoryApiFn: companyHolidayApi.getModelHistory,
    recordLabel: (row) => row?.name || `#${row?.id}`,
    onDeleteSuccess: () => {
      fetchHolidays()
    },
  })

  // Dynamic Location Options for Modals
  const [locations, setLocations] = useState([])

  const fetchLocations = async (companyId) => {
    try {
      const data = await companyHolidayApi.getUtils({ location: 'true', company_id: companyId })
      const list = Array.isArray(data.locations) ? data.locations : (data.locations?.results || [])
      setLocations(list)
    } catch (error) {
      console.error('Error fetching locations:', error)
    }
  }

  useEffect(() => {
    if (company) {
      fetchLocations(company)
    } else {
      setLocations([])
    }
  }, [company])

  // Modals state
  const createModal = useModal()
  const editModal = useModal()
  const viewModal = useModal()

  const [selectedHoliday, setSelectedHoliday] = useState(null)
  const [selectedHolidayDetails, setSelectedHolidayDetails] = useState(null)
  const [detailsLoading, setDetailsLoading] = useState(false)

  const handleOpenView = async (record) => {
    setSelectedHoliday(record)
    viewModal.show()
    setDetailsLoading(true)
    try {
      const data = await companyHolidayApi.details(record.id)
      setSelectedHolidayDetails(data)
    } catch (error) {
      showToast('Failed to fetch holiday details', 'danger')
    } finally {
      setDetailsLoading(false)
    }
  }

  const handleOpenEdit = async (record) => {
    setSelectedHoliday(record)
    editModal.show()
    // Trigger location list load for target company
    const compId = record.company?.id || record.company || company
    if (compId) {
      fetchLocations(compId)
    }
    // Fetch full details (so description and other detailed fields are autofilled)
    try {
      const details = await companyHolidayApi.details(record.id)
      if (details) {
        setSelectedHoliday(details)
      }
    } catch (error) {
      console.error('Failed to fetch holiday details for edit:', error)
    }
  }

  const handleOpenCreate = async () => {
    if (company) {
      await fetchLocations(company)
    }
    createModal.show()
  }

  const handleCreate = async (data) => {
    setSubmitting(true)
    try {
      await companyHolidayApi.create(data)
      createModal.hide()
      handlePageChange(1)
      fetchHolidays()
      showToast('Holiday created successfully!', 'success')
    } catch (error) {
      showToast(error.message, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpdate = async (data) => {
    setSubmitting(true)
    try {
      await companyHolidayApi.update(selectedHoliday.id, data)
      editModal.hide()
      fetchHolidays()
      showToast('Holiday updated successfully!', 'success')
    } catch (error) {
      showToast(error.message, 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Table Config
  const { columns, actions, searchPlaceholder } = useCompanyHolidayTableConfig({
    onView: handleOpenView,
    onEdit: handleOpenEdit,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  })

  return (
    <PageAccessGuard featureName="company-holiday" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Attendance"
        title="Company Holiday"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        {!isTab && <PageTitle title="Company Holiday" />}

        <Row>
          <Col xl={12}>
            <CompanyHolidayFilters
              companies={companies}
              company={company}
              onCompanyChange={handleCompanyChange}
              fields={fields}
              onFilterChange={handleFilterChange}
              onResetFilters={handleClearFilters}
              isResetDisabled={activeFilterCount === 0}
              canCreate={can.create}
              onCreateClick={handleOpenCreate}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
              activeFilterCount={activeFilterCount}
              appliedFilters={appliedFilters}
            />

            <SmartTableSection
              guideId="holiday.company.list"
              title="Company Holidays List"
              columns={columns}
              data={holidays}
              actions={actions}
              can={can}
              company={company}
              tableLoading={tableLoading}
              pagination={pagination}
              onPageChange={handlePageChange}
              onPageSizeChange={handlePageSizeChange}
              onRowClick={handleOpenView}
              searchPlaceholder={searchPlaceholder}
              searchValue={searchText}
              onSearchChange={setSearchText}
              showSerial={true}
              striped={false}
              bordered={true}
            />
          </Col>
        </Row>

        {/* Add Modal */}
        <CreateCompanyHolidayModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreate}
          companies={companies}
          preselectedCompany={company}
          locations={locations}
          submitting={submitting}
        />

        {/* Edit Modal */}
        <EditCompanyHolidayModal
          show={editModal.open}
          onHide={editModal.hide}
          onSubmit={handleUpdate}
          record={selectedHoliday}
          companies={companies}
          locations={locations}
          submitting={submitting}
        />

        {/* View Modal */}
        <ViewCompanyHolidayModal
          show={viewModal.open}
          onHide={viewModal.hide}
          record={selectedHolidayDetails}
          loading={detailsLoading}
        />

        {/* Global Action Modals */}
        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default CompanyHolidayTab
