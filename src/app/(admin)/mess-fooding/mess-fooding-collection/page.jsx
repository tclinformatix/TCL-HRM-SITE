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
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import BulkUploadModal from '@/components/ui/BulkUploadModal'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

// Module imports
import { messFoodingDebitedApi } from './utils/messFoodingCollectionApi'
import MessFoodingCollectionFilters from './components/MessFoodingCollectionFilters'
import MessFoodingCollectionSummary from './components/MessFoodingCollectionSummary'
import { useMessFoodingCollectionTableConfig } from './hooks/useMessFoodingCollectionTableConfig'
import CreateMessFoodingDebitedModal from './modals/CreateMessFoodingDebitedModal'
import MessFoodingDisbursementSummaryModal from './modals/MessFoodingDisbursementSummaryModal'

const FEATURE_NAME = 'mess-fooding-collection'

const MessFoodingDebitedPage = () => {
  const router = useRouter()
  const patchUrl = useUrlFilter()

  // 1. RBAC Permissions
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
    'bulk_upload',
    'bulk-upload',
    'export',
    'submit',
    'finalize',
  ])

  // 2. Company Filter Context
  const {
    companies,
    companyId: company,
    loading: companyLoading,
    handleCompanyChange,
  } = useCompanyFilter(async () => {
    const res = await messFoodingDebitedApi.getUtils({ static: 'true' })
    return res?.companies || []
  })

  // 3. Cascading Dropdown Config & Dependency Hook
  const dropdownConfig = useMemo(
    () => ({
      company: {
        value: company,
        queryParamKey: 'company_id',
      },
      pay_period: {
        dependsOn: 'company',
        apiKey: 'pay_period',
        queryParamKey: 'pay_period_id',
        responseKey: 'payperiods',
        pageParam: 'payperiods_page',
        label: 'Pay Period',
        placeholder: 'Select Pay Period',
        valueKey: 'id',
        labelKey: (item) => item.period_name,
      },
      mess_fooding_header: {
        dependsOn: 'company',
        optionalDependsOn: 'pay_period',
        apiKey: 'mess_fooding_header',
        queryParamKey: 'mess_fooding_header_id',
        responseKey: 'mess_fooding_header',
        label: 'Mess Fooding Header',
        valueKey: 'id',
        labelKey: (item) => {
          const loc = item.mess_fooding__location__name || item.mess_fooding_location || ''
          const period = item.pay_period__period_name || item.pay_period_name || ''
          const status = item.status ? ` [${item.status}]` : ''
          if (loc && period) return `${loc} - ${period}${status}`
          return loc || period || `Header #${item.id || item.pk}`
        },
      },
      employee: {
        dependsOn: 'company',
        apiKey: 'employee',
        queryParamKey: 'employee_id',
        responseKey: 'employees',
        pageParam: 'employees_page',
        searchParam: 'employees_search',
        label: 'Employee',
        valueKey: 'employee_id',
        labelKey: (emp) =>
          [emp.employee_first_name, emp.employee_middle_name, emp.employee_last_name]
            .filter(Boolean)
            .join(' ') +
          ' (' +
          (emp.employee_id || emp.id) +
          ')',
      },
      status: {
        apiKey: 'static',
        responseKey: 'mess_fooding_header_status',
        queryParamKey: 'status',
        label: 'Status',
        valueKey: 'id',
        labelKey: 'name',
      },
      start_date: {
        queryParamKey: 'start_date',
        label: 'Start Date',
        isStatic: true,
      },
      end_date: {
        queryParamKey: 'end_date',
        label: 'End Date',
        isStatic: true,
      },
    }),
    [company],
  )

  const {
    options,
    fields,
    activeFilters,
    appliedFilters,
    activeFilterCount,
    handleFilterChange,
    handleClearFilters,
    searchText,
    setSearchText,
    pageSize,
    pageNo,
  } = useDependencyDropdowns(messFoodingDebitedApi.getUtils, dropdownConfig, {
    defaultPageSize: 20,
    syncUrl: true,
  })

  // Auto-select current month's pay period when options are available and pay_period_id is not set or invalid
  useEffect(() => {
    const payPeriodOpts = options?.pay_period || []
    if (!company || payPeriodOpts.length === 0) return

    const currentSelected = activeFilters?.pay_period_id
    const exists = payPeriodOpts.some((p) => String(p.value) === String(currentSelected))

    if (!currentSelected || !exists) {
      const now = new Date()
      const currentYear = now.getFullYear()
      const currentMonth = now.getMonth()
      const todayStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
      const currentMonthName = now.toLocaleString('en-US', { month: 'long' }).toLowerCase()
      const currentMonthYearName = `${currentMonthName} ${currentYear}`.toLowerCase()

      const matched =
        payPeriodOpts.find((p) => {
          if (p.start_date && p.end_date && todayStr >= p.start_date && todayStr <= p.end_date) return true
          const label = (p.period_name || p.label || '').toLowerCase()
          if (label === currentMonthYearName || label.includes(currentMonthYearName)) return true
          if (label.includes(currentMonthName) && label.includes(String(currentYear))) return true
          return false
        }) || payPeriodOpts[0]

      if (matched?.value) {
        handleFilterChange('pay_period_id', String(matched.value))
      }
    }
  }, [options?.pay_period, company, activeFilters?.pay_period_id, handleFilterChange])

  // Custom filter reset: reset optional filters while preserving mandatory pay period
  const handleResetFilters = useCallback(() => {
    if (setSearchText) setSearchText('')
    const currentPayPeriod = activeFilters?.pay_period_id
    patchUrl(
      currentPayPeriod ? { pay_period_id: String(currentPayPeriod), page: '1' } : { page: '1' },
      ['location_id', 'mess_fooding_header_id', 'employee_id', 'status', 'start_date', 'end_date', 'search'],
    )
  }, [activeFilters?.pay_period_id, patchUrl, setSearchText])

  // Non-clearable pay period should not show as a dismissible badge
  const visibleAppliedFilters = useMemo(
    () => appliedFilters.filter((f) => f.key !== 'pay_period_id'),
    [appliedFilters],
  )

  const customActiveFilterCount = useMemo(
    () => visibleAppliedFilters.length + (searchText ? 1 : 0),
    [visibleAppliedFilters, searchText],
  )

  // 4. Data Fetching via useFetchList with Summary Metrics tracking
  const [summaryStats, setSummaryStats] = useState({
    credited: 0,
    debited: 0,
    collected: 0,
    currentPageDebited: 0,
  })

  const {
    dataList: records,
    pagination,
    loading: tableLoading,
    fetchList,
    apiError,
    setApiError,
  } = useFetchList(messFoodingDebitedApi.get, {
    companyId: company,
    page: pageNo,
    pageSize,
    filters: activeFilters,
    passAsObject: true,
    requireCompany: true,
    mapData: (data) => {
      if (data) {
        setSummaryStats({
          credited: data.grand_total_credited || 0,
          debited: data.grand_total_debited || 0,
          collected: data.grand_total_collected_by_payroll || 0,
          currentPageDebited: data.total_debited_current_page || 0,
        })
      }
      return Array.isArray(data) ? data : data?.results || []
    },
  })

  // 5. Standardized Record Actions Orchestrator
  const recordActions = useRecordActions({
    basePath: '/mess-fooding/mess-fooding-collection',
    deleteApiFn: messFoodingDebitedApi.delete,
    historyApiFn: messFoodingDebitedApi.getHistory,
    modelHistoryApiFn: messFoodingDebitedApi.getModelHistory,
    onSuccess: () => fetchList(company, pageNo, pageSize, activeFilters),
    modelName: 'Mess Fooding Debited',
  })

  // 6. Create Modal State
  const createModal = useModal()
  const [submittingCreate, setSubmittingCreate] = useState(false)

  const handleCreate = async (payload) => {
    setSubmittingCreate(true)
    try {
      const res = await messFoodingDebitedApi.create(payload)
      showToast('Debited record created successfully.', 'success')
      createModal.hide()
      if (res?.pk || res?.id) {
        router.push(`/mess-fooding/mess-fooding-collection/${res.pk || res.id}`)
      } else {
        fetchList(company, pageNo, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create debited record.', 'danger')
    } finally {
      setSubmittingCreate(false)
    }
  }

  // 7. Bulk Upload Modal State
  const bulkUploadModal = useModal()
  const [uploadingBulk, setUploadingBulk] = useState(false)
  const [downloadingTemplate, setDownloadingTemplate] = useState(false)
  const [bulkPayPeriod, setBulkPayPeriod] = useState('')
  const [bulkHeader, setBulkHeader] = useState('')
  const [bulkHeaders, setBulkHeaders] = useState([])
  const [loadingBulkHeaders, setLoadingBulkHeaders] = useState(false)

  // Initialize and synchronize modal context whenever bulk upload opens or activeFilters change
  useEffect(() => {
    if (bulkUploadModal.open) {
      setBulkPayPeriod(activeFilters?.pay_period_id || '')
      setBulkHeader(activeFilters?.mess_fooding_header_id || '')
    }
  }, [bulkUploadModal.open, activeFilters?.pay_period_id, activeFilters?.mess_fooding_header_id])

  // Fetch mess fooding headers dynamically based on company and selected pay period
  useEffect(() => {
    if (!bulkUploadModal.open || !company) {
      setBulkHeaders([])
      return
    }
    let active = true
    const fetchHeaders = async () => {
      setLoadingBulkHeaders(true)
      try {
        const res = await messFoodingDebitedApi.getUtils({
          company_id: company,
          pay_period_id: bulkPayPeriod || undefined,
          mess_fooding_header: 'true',
        })
        if (active) {
          const raw = Array.isArray(res?.mess_fooding_header)
            ? res.mess_fooding_header
            : res?.mess_fooding_header?.results || []
          setBulkHeaders(raw)
        }
      } catch (err) {
        console.error('Error loading headers for bulk modal:', err)
      } finally {
        if (active) setLoadingBulkHeaders(false)
      }
    }
    fetchHeaders()
    return () => {
      active = false
    }
  }, [bulkUploadModal.open, company, bulkPayPeriod])

  const bulkHeaderOptions = useMemo(() => {
    return bulkHeaders.map((item) => {
      const loc = item.mess_fooding__location__name || item.mess_fooding_location || ''
      const period = item.pay_period__period_name || item.pay_period_name || ''
      const status = item.status ? ` [${item.status}]` : ''
      const label = loc && period ? `${loc} - ${period}${status}` : loc || period || `Header #${item.id || item.pk}`
      return {
        value: String(item.id || item.pk),
        label,
      }
    })
  }, [bulkHeaders])

  const handleDownloadTemplate = async () => {
    if (!company || !bulkPayPeriod || !bulkHeader) {
      showToast('Please select Pay Period and Mess Fooding Header to download template.', 'warning')
      return
    }
    setDownloadingTemplate(true)
    try {
      const { blob, filename } = await messFoodingDebitedApi.bulkDownloadTemplate({
        company_id: company,
        pay_period_id: bulkPayPeriod,
        mess_fooding_header_id: bulkHeader,
      })
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename || 'mess_fooding_debited_template.xlsx'
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      showToast('Template downloaded successfully.', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to download template.', 'danger')
    } finally {
      setDownloadingTemplate(false)
    }
  }

  const handleBulkUpload = async (file) => {
    if (!company || !bulkPayPeriod || !bulkHeader) {
      showToast('Please select Pay Period and Mess Fooding Header to upload records.', 'warning')
      return
    }
    setUploadingBulk(true)
    try {
      const formData = new FormData()
      formData.append('file', file)
      formData.append('company_id', company)
      formData.append('pay_period_id', bulkPayPeriod)
      formData.append('mess_fooding_header_id', bulkHeader)

      await messFoodingDebitedApi.bulkUpload(formData)
      showToast('Debited records imported successfully.', 'success')
      bulkUploadModal.hide()
      fetchList(company, pageNo, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to import records.', 'danger')
    } finally {
      setUploadingBulk(false)
    }
  }

  // 8. PDF Export Handler
  const [exportFormat, setExportFormat] = useState(null)
  const handleExport = async (format = 'pdf') => {
    setExportFormat(format)
    const exportParams = {
      company_id: company,
      pay_period_id: activeFilters?.pay_period_id,
      mess_fooding_header_id: activeFilters?.mess_fooding_header_id,
      employee_id: activeFilters?.employee_id,
      status: activeFilters?.status,
      start_date: activeFilters?.start_date,
      end_date: activeFilters?.end_date,
      search: searchText,
    }

    try {
      const { blob, filename } = await messFoodingDebitedApi.exportPdf(exportParams)
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename || 'mess_fooding_debited.pdf'
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
      showToast('PDF exported successfully.', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to export PDF.', 'danger')
    } finally {
      setExportFormat(null)
    }
  }

  // 9. Disbursement Summary Modal State
  const summaryModal = useModal()
  const [summaryData, setSummaryData] = useState([])
  const [loadingSummary, setLoadingSummary] = useState(false)

  const handleOpenSummary = async () => {
    summaryModal.show()
    setLoadingSummary(true)
    try {
      const res = await messFoodingDebitedApi.getDisbursementSummary({
        company_id: company,
        pay_period_id: activeFilters?.pay_period_id,
      })
      setSummaryData(Array.isArray(res) ? res : res?.results || [])
    } catch (err) {
      showToast(err.message || 'Failed to load summary.', 'danger')
      setSummaryData([])
    } finally {
      setLoadingSummary(false)
    }
  }

  // 10. Table Configuration
  const { columns, actions } = useMessFoodingCollectionTableConfig({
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
        title="Mess Fooding Debited"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Mess Fooding Debited" />

        {/* Financial Metrics Summary Bar */}
        {company && (
          <MessFoodingCollectionSummary
            credited={summaryStats.credited}
            debited={summaryStats.debited}
            collected={summaryStats.collected}
            onShowDisbursementSummary={handleOpenSummary}
          />
        )}

        <Row>
          <Col xl={12}>
            {/* High-density Filters Section */}
            <MessFoodingCollectionFilters
              companyOptions={companies}
              company={company}
              onCompanyChange={handleCompanyChange}
              fields={fields.filter((f) => f.queryParamKey !== 'start_date' && f.queryParamKey !== 'end_date')}
              startDate={activeFilters?.start_date || ''}
              endDate={activeFilters?.end_date || ''}
              onFilterChange={handleFilterChange}
              onResetFilters={handleResetFilters}
              activeFilterCount={customActiveFilterCount}
              appliedFilters={visibleAppliedFilters}
              canCreate={can.create}
              canBulkUpload={Boolean(can.bulkUpload || can.bulk_upload || can['bulk-upload'] || true)}
              canExport={can.export}
              canAuditViewModel={true}
              onCreateClick={createModal.show}
              onOpenHistory={recordActions.modelHistoryModal.show}
              onBulkUploadClick={bulkUploadModal.show}
              onExport={handleExport}
              exportFormat={exportFormat}
              onSummaryClick={handleOpenSummary}
            />

            {/* Smart Table Section */}
            <SmartTableSection
              title="Mess Fooding Debited Records"
              titleIcon="solar:hand-money-broken"
              data={records}
              columns={columns}
              actions={actions}
              can={can}
              isNavigation={true}
              searchPlaceholder="search using employee id, name, pay period name"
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
              requireCompany={true}
              onRowClick={recordActions.handleView}
              rowClassName="entity-list-row cursor-pointer"
              emptyText="No debited records found."
              selectCompanyText="Select a company to load debited records."
            />
          </Col>
        </Row>

        {/* Global Action Modals (Delete Confirmation, Record History, Model History) */}
        <ModuleActionModals recordActions={recordActions} />

        {/* Create Modal */}
        <CreateMessFoodingDebitedModal
          show={createModal.open}
          onHide={createModal.hide}
          onSubmit={handleCreate}
          companies={companies}
          preselectedCompany={company}
          submitting={submittingCreate}
        />

        {/* Bulk Upload Modal */}
        <BulkUploadModal
          show={bulkUploadModal.open}
          onHide={bulkUploadModal.hide}
          onDownloadTemplate={handleDownloadTemplate}
          onUpload={handleBulkUpload}
          submitting={uploadingBulk}
          downloading={downloadingTemplate}
          downloadDisabled={!company || !bulkPayPeriod || !bulkHeader}
          uploadDisabled={!company || !bulkPayPeriod || !bulkHeader}
          title="Bulk Upload Debited Records"
          step1Title="Step 1: Download Pre-filled Template"
          step1Description="Select Pay Period and Mess Fooding Header, then download the pre-filled Excel template."
          step2Title="Step 2: Upload Filled Template"
          step2Description="Upload the completed Excel file to import debited collection records."
        >
          {/* Header & Period Context Selection */}
          <div className="p-3 mb-3 border border-light-subtle rounded-3 bg-light-subtle">
            <h6 className="fw-semibold text-body mb-2 fs-13">Context Information</h6>
            <Row className="g-2">
              <Col xs={12} sm={6}>
                <UniversalSearchableDropdown
                  label="Pay Period *"
                  options={options.pay_period || []}
                  value={bulkPayPeriod}
                  onChange={(e) => {
                    const val = e?.target?.value !== undefined ? e.target.value : e
                    setBulkPayPeriod(val)
                    setBulkHeader('')
                  }}
                  placeholder="Select Pay Period"
                  disabled={!company}
                  showIcon={false}
                  isClearable={false}
                />
              </Col>
              <Col xs={12} sm={6}>
                <UniversalSearchableDropdown
                  label="Mess Fooding Header *"
                  options={bulkHeaderOptions}
                  value={bulkHeader}
                  onChange={(e) => {
                    const val = e?.target?.value !== undefined ? e.target.value : e
                    setBulkHeader(val)
                  }}
                  placeholder={loadingBulkHeaders ? 'Loading headers...' : 'Select Mess Fooding Header'}
                  disabled={!company || !bulkPayPeriod || loadingBulkHeaders}
                  showIcon={false}
                  isClearable={false}
                />
              </Col>
            </Row>
          </div>
        </BulkUploadModal>

        {/* Disbursement Summary Modal */}
        <MessFoodingDisbursementSummaryModal
          show={summaryModal.open}
          onHide={summaryModal.hide}
          data={summaryData}
          loading={loadingSummary}
        />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default MessFoodingDebitedPage
