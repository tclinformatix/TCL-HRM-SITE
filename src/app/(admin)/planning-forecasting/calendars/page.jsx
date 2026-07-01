'use client'

import { useEffect, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModal } from '@/hooks/useModalView'
import { calendarApi } from './utils/calendarApi'
import { planningCommonApi } from '../_shared/planningApi'
import CalendarFilters from './components/CalendarFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useCalendarTableConfig } from './hooks/useCalendarTableConfig'
import useOpt from '@/hooks/useOpt'
import CreateCalendarModal from './components/CreateCalendarModal'
import useFetchList from '@/hooks/useFetchList'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useModulePermissions from '@/hooks/useModulePermissions'

const PAGE_SIZE = 10

const CalendarsPage = () => {
  const router = useRouter()
  const [company, setCompany] = useState('')

  const { loading: permissionsLoading, can } = useModulePermissions('planning-calendar')

  // 1. Fetch Lookups (Utils)
  const {
    initLoading,
    refetch: refetchUtils,
    companies = [],
    calender_type = {},
  } = useModuleUtils(
    planningCommonApi.getUtils,
    {
      companies: [],
      calender_type: {},
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company_id',
    }
  )

  // 2. Data List, Pagination, Loading & Fetch using global hook
  const {
    dataList: calendars,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchCalendars,
  } = useFetchList(
    (companyId, size, pageNum, activeFilters) => {
      return calendarApi.list(companyId, {
        page: pageNum,
        page_size: size,
        calendar_type: activeFilters.calendar_type,
        search: activeFilters.search,
      })
    },
    {
      errorMessage: 'Failed to fetch calendars.',
    }
  )

  // 3. Filters and URL state using global hook
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    handleFilterChange,
    handleClearFilters: handleResetFilter,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: ['calendar_type'],
    urlCompanyKey: 'company_id',
    defaultPageSize: PAGE_SIZE,
  })

  // 4. Fetch list when parameters change
  useEffect(() => {
    if (company && !initLoading) {
      fetchCalendars(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchCalendars, initLoading])

  const createModal = useModal()

  // 5. Row/Model Actions using global hook
  const recordActions = useRecordActions({
    modelName: 'Calendar',
    basePath: '/planning-forecasting/calendars',
    selectedCompany: company,
    urlCompanyKey: 'company_id',
    deleteApiFn: calendarApi.remove,
    historyApiFn: calendarApi.history,
    modelHistoryApiFn: calendarApi.modelHistory,
    onDeleteSuccess: () => {
      refetchUtils()
      fetchCalendars(company, pageNo, pageSize, activeFilters)
    },
  })

  // Format dropdown options using useOpt
  const companyOptions = useOpt(companies, 'id', 'company_name')
  
  const typeOptions = useOpt(calender_type)

  // Config for TableColumns and RowActions
  const { columns, actions, searchPlaceholder } = useCalendarTableConfig({
    can,
    onConfigure: recordActions.handleView,
    onEdit: (row) => {
      recordActions.setSelectedRecord(row)
      createModal.show()
    },
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  })

  return (
    <PageAccessGuard featureName="planning-calendar" requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || initLoading}
        subName="Planning & Forecasting"
        title="Calendars"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Calendars" />
        <Row>
          <Col xl={12}>
            <CalendarFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              calendarTypeOptions={typeOptions}
              filters={activeFilters}
              onFilterChange={handleFilterChange}
              onClearFilters={handleResetFilter}
              canCreate={can.create}
              onCreateClick={() => {
                recordActions.setSelectedRecord(null)
                createModal.show()
              }}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            <SmartTableSection
              data={calendars}
              columns={columns}
              actions={actions}
              searchPlaceholder={searchPlaceholder}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              company={company}
              onRowClick={recordActions.handleView}
              emptyText="No Calendars Found."
              selectCompanyText="Select A Company To Load Calendars."
            />
          </Col>
        </Row>

        <CreateCalendarModal
          show={createModal.open}
          onHide={() => {
            createModal.hide()
            recordActions.setSelectedRecord(null)
          }}
          companyId={company}
          record={recordActions.selectedRecord}
          onSuccess={(res) => {
            if (!recordActions.selectedRecord && res && res.id) {
              router.push(`/planning-forecasting/calendars/${res.id}?company_id=${company}`)
            } else {
              refetchUtils()
              fetchCalendars(company, pageNo, pageSize, activeFilters)
            }
          }}
        />

        {/* Standard Action Modals */}
        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default CalendarsPage
