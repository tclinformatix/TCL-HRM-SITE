'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'

import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import useTimedState from '@/hooks/useTimedState'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'

import { messFoodingCollectionApi } from './utils/messFoodingCollectionApi'
import { useMessFoodingCollectionTableConfig } from './hooks/useMessFoodingCollectionTableConfig'

// Components
import MessFoodingCollectionFilters from './components/MessFoodingCollectionFilters'
import MessFoodingCollectionSummary from './components/MessFoodingCollectionSummary'
import MessFoodingCollectionTableSection from './components/MessFoodingCollectionTableSection'
import MessFoodingCollectionModal from './modals/MessFoodingCollectionModal'
import BulkUploadModal from '@/components/ui/BulkUploadModal'
import MessFoodingDisbursementSummaryModal from './modals/MessFoodingDisbursementSummaryModal'

function MessFoodingCollectionPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const patchUrl = useUrlFilter()

  const [companies, setCompanies] = useState([])
  const [payPeriods, setPayPeriods] = useState([])
  const [headers, setHeaders] = useState([])
  const [employees, setEmployees] = useState([])
  const [headerStatus, setHeaderStatus] = useState(null)

  const [company, setCompany] = useState('')
  const [payPeriod, setPayPeriod] = useState('')
  const [header, setHeader] = useState('')
  const [employee, setEmployee] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const [initLoading, setInitLoading] = useState(true)
  const [records, setRecords] = useState([])
  const [grandTotalDebited, setGrandTotalDebited] = useState(0)
  const [grandTotalCredited, setGrandTotalCredited] = useState(0)
  // What payroll actually withheld, as opposed to what the sheet charged. See the summary.
  const [grandTotalCollected, setGrandTotalCollected] = useState(0)
  const [tableLoading, setTableLoading] = useState(false)

  const page = useMemo(() => Number(searchParams.get('page')) || 1, [searchParams])
  const pageSize = useMemo(() => Number(searchParams.get('page_size')) || 20, [searchParams])
  const [pagination, setPagination] = useState({ currentPage: 1, totalPage: 1, totalRecords: 0 })
  const [searchText, setSearchText] = useState('')

  const [deleteError, setDeleteError] = useTimedState('')
  const [deleting, setDeleting] = useState(false)
  const [selected, setSelected] = useState(null)
  const [modalMode, setModalMode] = useState('create')
  const [submittingQuickAdd, setSubmittingQuickAdd] = useState(false)
  const [submittingModal, setSubmittingModal] = useState(false)
  const [submittingBulk, setSubmittingBulk] = useState(false)
  const [submittingStatus, setSubmittingStatus] = useState(false)
  const [modalError, setModalError] = useTimedState('')

  // Summary Modal State
  const [disbursementSummaryData, setDisbursementSummaryData] = useState([])
  const [loadingSummary, setLoadingSummary] = useState(false)

  // Inline edit state
  const [editingId, setEditingId] = useState(null)
  const [editingAmount, setEditingAmount] = useState('')
  const [submittingInline, setSubmittingInline] = useState(false)

  const messFoodingCollectionModal = useModal()
  const deleteConfirmModal = useModal()
  const bulkUploadModal = useModal()
  const summaryModal = useModal()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('mess-fooding-collection', [
    'view',
    'create',
    'update',
    'delete',
    'bulk_upload',
    'export',
    'submit',
    'finalize',
  ])



  const isLocked = useMemo(() => headerStatus === 'Finalized' || headerStatus === 'Collected', [headerStatus])
  const can = useMemo(
    () => ({
      create: hasPermission('create') && !isLocked,
      view: hasPermission('view'),
      update: hasPermission('update') && !isLocked,
      delete: hasPermission('delete') && !isLocked,
      bulkUpload: hasPermission('bulk_upload') && !isLocked,
      export: hasPermission('export'),
      submitHeader: hasPermission('submit'),
      finalizeHeader: hasPermission('finalize'),
    }),
    [hasPermission, isLocked],
  )

  const companyOptions = useOpt(companies, 'id', 'name')
  const payPeriodOptions = useOpt(payPeriods, 'id', 'period_name')
  const headerOptions = useOpt(headers, 'pk', (h) => `${h.mess_fooding_location} - ${h.pay_period_name}`)
  const employeeOptions = useOpt(employees, 'employee_id', (e) => `${e.employee_full_name} (${e.employee_id})`)

  const selectedPeriodDetails = useMemo(() => {
    if (!payPeriod) return null
    return payPeriods.find(p => String(p.id) === String(payPeriod)) || null
  }, [payPeriod, payPeriods])

  const fetchRecords = useCallback(async (compId, pageNum, size, filters) => {
    if (!compId || !filters.pay_period_id) {
      setRecords([])
      setGrandTotalDebited(0)
      setGrandTotalCredited(0)
      setPagination({ currentPage: 1, totalPage: 1, totalRecords: 0 })
      return
    }
    setTableLoading(true)
    try {
      const data = await messFoodingCollectionApi.list(size, pageNum, {
        company_id: compId,
        ...filters,
      })
      setRecords(data.results || [])
      setGrandTotalDebited(data.grand_total_debited || 0)
      setGrandTotalCredited(data.grand_total_credited || 0)
      setGrandTotalCollected(data.grand_total_collected_by_payroll || 0)
      setPagination({
        currentPage: data.current_page || 1,
        totalPage: data.total_pages || 1,
        totalRecords: data.count || 0,
      })
    } catch (err) {
      showToast(err.message || 'Failed to fetch records.', 'danger')
    } finally {
      setTableLoading(false)
    }
  }, [])

  const loadUtils = useCallback(async (compId = null, payPeriodId = null, headerId = null) => {
    try {
      const params = {}
      if (compId) params.company_id = compId
      if (payPeriodId) params.pay_period_id = payPeriodId
      if (headerId) params.mess_fooding_header_id = headerId

      const data = await messFoodingCollectionApi.getUtils(params)
      if (!compId) {
        setCompanies(data.companies || [])
      } else {
        if (data.pay_periods) {
          setPayPeriods(data.pay_periods)
        }
        setHeaders(data.mess_fooding_header || [])
        setEmployees(data.employees || [])

        const filteredHeader = data.mess_fooding_header_filtered?.[0]
        if (filteredHeader) {
          setHeaderStatus(filteredHeader.status)
        } else {
          setHeaderStatus(null)
        }
      }
      return data
    } catch (err) {
      showToast(err.message || 'Failed to load metadata.', 'danger')
      return {}
    }
  }, [])

  useEffect(() => {
    ; (async () => {
      try {
        const data = await loadUtils()
        const companyList = data.companies || []

        if (companyList.length > 0) {
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          let targetCompanyId = urlCompanyId

          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)
          let urlPayPeriodId = searchParams.get('pay_period_id') || ''
          let urlHeaderId = searchParams.get('mess_fooding_header_id') || ''

          const utilsData = await loadUtils(targetCompanyId, urlPayPeriodId, urlHeaderId)
          const payPeriodList = utilsData.pay_periods || []
          let headerList = utilsData.mess_fooding_header || []

          if (!urlPayPeriodId && payPeriodList.length > 0) {
            const today = new Date().toISOString().split('T')[0]
            const currentPeriod = payPeriodList.find((p) => today >= p.start_date && today <= p.end_date)
            urlPayPeriodId = currentPeriod ? currentPeriod.id.toString() : payPeriodList[0].id.toString()

            const periodUtils = await loadUtils(targetCompanyId, urlPayPeriodId, urlHeaderId)
            headerList = periodUtils.mess_fooding_header || []
          }

          if (!urlHeaderId && headerList.length > 0) {
            urlHeaderId = headerList[0].pk.toString()
            // Fetch status for auto-selected header
            await loadUtils(targetCompanyId, urlPayPeriodId, urlHeaderId)
          }

          setPayPeriod(urlPayPeriodId)
          setHeader(urlHeaderId)
          setEmployee(searchParams.get('employee_id') || '')

          const selectedPeriod = payPeriodList.find((p) => String(p.id) === String(urlPayPeriodId))
          setStartDate(searchParams.get('start_date') || selectedPeriod?.start_date || '')
          setEndDate(searchParams.get('end_date') || selectedPeriod?.end_date || '')
          setSearchText(searchParams.get('search') || '')

          if (!searchParams.get('company') || !searchParams.get('pay_period_id') || !searchParams.get('mess_fooding_header_id')) {
            const params = new URLSearchParams(searchParams.toString())
            params.set('company', targetCompanyId)
            params.set('pay_period_id', urlPayPeriodId)
            params.set('mess_fooding_header_id', urlHeaderId)
            if (!searchParams.get('start_date')) params.set('start_date', selectedPeriod?.start_date || '')
            if (!searchParams.get('end_date')) params.set('end_date', selectedPeriod?.end_date || '')
            router.replace(`${pathname}?${params.toString()}`)
          }
        }
      } catch (err) {
        showToast(err.message || 'Failed to initialize page.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const searchTextFromUrl = searchParams.get('search') || ''

  const activeFilters = useMemo(() => {
    const filters = {}
    if (payPeriod) filters.pay_period_id = payPeriod
    if (header) filters.mess_fooding_header_id = header
    if (employee) filters.employee_id = employee
    if (startDate) filters.start_date = startDate
    if (endDate) filters.end_date = endDate
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [payPeriod, header, employee, startDate, endDate, searchTextFromUrl])

  useEffect(() => {
    if (!company || !payPeriod || initLoading) {
      setRecords([])
      setPagination({ currentPage: 1, totalPage: 1, totalRecords: 0 })
      return
    }
    const debounce = setTimeout(() => {
      fetchRecords(company, page, pageSize, activeFilters)
    }, 350)
    return () => clearTimeout(debounce)
  }, [company, payPeriod, page, pageSize, activeFilters, fetchRecords, initLoading])

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  const handleCompanyChange = (value) => {
    setCompany(value)
    setPayPeriod('')
    setHeader('')
    setEmployee('')
    setStartDate('')
    setEndDate('')
    patchUrl({ company: value }, ['pay_period_id', 'mess_fooding_header_id', 'employee_id', 'start_date', 'end_date', 'page'])
    loadUtils(value)
  }

  const handlePayPeriodChange = async (v) => {
    setPayPeriod(v)

    const selectedPeriod = payPeriods.find((p) => String(p.id) === String(v))
    const sDate = selectedPeriod?.start_date || ''
    const eDate = selectedPeriod?.end_date || ''

    setStartDate(sDate)
    setEndDate(eDate)

    const utilsData = await loadUtils(company, v)
    const headerList = utilsData.mess_fooding_header || []
    const firstHeaderId = headerList[0]?.pk?.toString() || ''
    setHeader(firstHeaderId)
    if (firstHeaderId) {
      await loadUtils(company, v, firstHeaderId)
    } else {
      setHeaderStatus(null)
    }

    patchUrl({
      pay_period_id: v,
      mess_fooding_header_id: firstHeaderId,
      start_date: sDate,
      end_date: eDate,
      page: '1',
    })
  }

  const handleHeaderChange = async (v) => {
    patchUrl('mess_fooding_header_id', v, setHeader)
    if (v) {
      await loadUtils(company, payPeriod, v)
    } else {
      setHeaderStatus(null)
    }
  }
  const handleEmployeeChange = (v) => patchUrl('employee_id', v, setEmployee)
  const handleStartDateChange = (v) => patchUrl('start_date', v, setStartDate)
  const handleEndDateChange = (v) => {
    if (startDate && v && v < startDate) {
      showToast('End date cannot be before start date.', 'warning')
      return
    }
    patchUrl('end_date', v, setEndDate)
  }

  const handleResetFilter = () => {
    setPayPeriod('')
    setHeader('')
    setHeaderStatus(null)
    setEmployee('')
    setStartDate('')
    setEndDate('')
    setSearchText('')
    patchUrl({}, ['pay_period_id', 'mess_fooding_header_id', 'employee_id', 'start_date', 'end_date', 'search', 'page'])
  }



  const handleOpenDetails = useCallback(async (item, mode = 'view') => {
    try {
      const data = await messFoodingCollectionApi.getDetail(item.pk)
      setSelected(data)
      setModalMode(mode)
      messFoodingCollectionModal.show()
    } catch (err) {
      showToast(err.message || 'Failed to fetch details.', 'danger')
    }
  }, [messFoodingCollectionModal])

  const handleSaveQuickAdd = async (data) => {
    if (!header) {
      showToast('Please select a Mess Fooding Header first.', 'warning')
      return false
    }
    setSubmittingQuickAdd(true)
    try {
      await messFoodingCollectionApi.create({
        mess_fooding_header: header,
        employee: data.employee,
        date: data.date,
        amount: data.amount,
      })
      showToast('Collection entry added successfully.', 'success')
      fetchRecords(company, page, pageSize, activeFilters)
      return true
    } catch (err) {
      showToast(err.message || 'Failed to add collection entry.', 'danger')
      return false
    } finally {
      setSubmittingQuickAdd(false)
    }
  }

  const handleDownloadTemplate = async () => {
    if (!company || !payPeriod) {
      showToast('Please select Company and Pay Period to download template.', 'warning')
      return
    }

    try {
      const { blob, filename } = await messFoodingCollectionApi.bulkDownloadTemplate({
        company_id: company,
        pay_period_id: payPeriod,
        mess_fooding_header_id: header || '',
      })

      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (err) {
      showToast(err.message || 'Failed to download template.', 'danger')
    }
  }

  const handleExport = async () => {
    if (!payPeriod) {
      showToast('Please select a Pay Period to export PDF.', 'warning')
      return
    }

    try {
      const { blob, filename } = await messFoodingCollectionApi.exportPdf({
        pay_period_id: payPeriod,
        mess_fooding_header_id: header || '',
      })

      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      window.URL.revokeObjectURL(url)
      document.body.removeChild(a)
    } catch (err) {
      showToast(err.message || 'Failed to export PDF.', 'danger')
    }
  }

  const handleBulkUpload = async (file) => {
    if (!file) return

    if (!company || !payPeriod || !header) {
      showToast('Please select Company, Pay Period and Header before uploading.', 'warning')
      return
    }

    const formData = new FormData()
    formData.append('file', file)
    formData.append('company_id', company)
    formData.append('pay_period_id', payPeriod)
    formData.append('mess_fooding_header_id', header)

    setSubmittingBulk(true)
    try {
      const res = await messFoodingCollectionApi.bulkUpload(formData)
      showToast(res.message || 'Bulk upload completed successfully.', 'success')
      fetchRecords(company, page, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to perform bulk upload.', 'danger')
    } finally {
      setSubmittingBulk(false)
      bulkUploadModal.hide()
    }
  }

  const handleSaveInline = useCallback(async (id) => {
    if (!editingAmount || isNaN(editingAmount)) {
      showToast('Please enter a valid amount.', 'warning')
      return
    }
    setSubmittingInline(true)
    try {
      await messFoodingCollectionApi.update(id, { amount: editingAmount })
      showToast('Amount updated successfully.', 'success')
      setEditingId(null)
      fetchRecords(company, page, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to update amount.', 'danger')
    } finally {
      setSubmittingInline(false)
    }
  }, [editingAmount, company, page, pageSize, activeFilters, fetchRecords])

  const handleHeaderSubmit = async () => {
    if (!header) return
    setSubmittingStatus(true)
    try {
      await messFoodingCollectionApi.submitMessFoodingHeader(header)
      showToast('Header submitted successfully.', 'success')
      await loadUtils(company, payPeriod, header)
    } catch (err) {
      showToast(err.message || 'Failed to submit header.', 'danger')
    } finally {
      setSubmittingStatus(false)
    }
  }

  const handleHeaderFinalize = async () => {
    if (!header) return
    setSubmittingStatus(true)
    try {
      await messFoodingCollectionApi.finalizeMessFoodingHeader(header)
      showToast('Header finalized successfully.', 'success')
      await loadUtils(company, payPeriod, header)
    } catch (err) {
      showToast(err.message || 'Failed to finalize header.', 'danger')
    } finally {
      setSubmittingStatus(false)
    }
  }

  const handleSaveModal = async (data) => {
    setSubmittingModal(true)
    setModalError('')
    try {
      if (modalMode === 'edit') {
        await messFoodingCollectionApi.update(selected.pk, data)
        showToast('Collection entry updated successfully.', 'success')
      } else {
        await messFoodingCollectionApi.create(data)
        showToast('Collection entry created successfully.', 'success')
      }
      messFoodingCollectionModal.hide()
      fetchRecords(company, page, pageSize, activeFilters)
    } catch (err) {
      setModalError(err.message || 'Failed to save record.')
    } finally {
      setSubmittingModal(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!selected) return
    setDeleting(true)
    setDeleteError('')
    try {
      await messFoodingCollectionApi.delete(selected.pk)
      showToast('Collection entry deleted successfully.', 'success')
      deleteConfirmModal.hide()
      fetchRecords(company, page, pageSize, activeFilters)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete record.')
    } finally {
      setDeleting(false)
    }
  }

  const handleShowDisbursementSummary = async () => {
    if (!payPeriod) {
      showToast('Please select a Pay Period first.', 'warning')
      return
    }
    summaryModal.show()
    setLoadingSummary(true)
    try {
      const params = {
        company_id: company,
        pay_period_id: payPeriod,
      }
      if (header) params.mess_fooding_header_id = header
      const data = await messFoodingCollectionApi.getDisbursementSummary(params)
      setDisbursementSummaryData(data || [])
    } catch (err) {
      showToast(err.message || 'Failed to fetch summary.', 'danger')
    } finally {
      setLoadingSummary(false)
    }
  }

  const handleRowClick = useCallback((row) => {
    // If not editing, show modal with details
    if (editingId !== row.pk) {
      handleOpenDetails(row, 'view')
    }
  }, [editingId, handleOpenDetails])

  const { columns, actions } = useMessFoodingCollectionTableConfig({
    can,
    setSelected,
    setDeleteError,
    deleteConfirmModal,
    messFoodingCollectionModal,
    setModalMode,
    router,
    editingId,
    setEditingId,
    editingAmount,
    setEditingAmount,
    onSaveInline: handleSaveInline,
    submittingInline,
    onOpenDetails: handleOpenDetails,
  })

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName="Mess Fooding" title="Mess Fooding Collection" message={(permissionsLoading) ? 'Checking Permissions...' : 'Loading...'} />
  }

  return (
    <PageAccessGuard featureName="mess-fooding-collection" requiredAction="view">
      <>
        <PageTitle title="Mess Fooding Collection" />



        <Row>
          <Col xl={12}>
            <MessFoodingCollectionFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              payPeriodOptions={payPeriodOptions}
              payPeriod={payPeriod}
              onPayPeriodChange={handlePayPeriodChange}
              headerOptions={headerOptions}
              header={header}
              onHeaderChange={handleHeaderChange}
              headerStatus={headerStatus}
              employeeOptions={employeeOptions}
              employee={employee}
              onEmployeeChange={handleEmployeeChange}
              startDate={startDate}
              onStartDateChange={handleStartDateChange}
              endDate={endDate}
              onEndDateChange={handleEndDateChange}
              onResetFilter={handleResetFilter}
              canResetFilter={Boolean(payPeriod || header || employee || startDate || endDate || searchTextFromUrl)}

              canBulkUpload={can.bulkUpload}
              onBulkUpload={bulkUploadModal.show}
              onDownloadTemplate={handleDownloadTemplate}
              onExport={handleExport}
              canExport={can.export}
              isBulkSubmitting={submittingBulk}
              isFiltersSelected={Boolean(company && payPeriod)}
              canSubmitHeader={can.submitHeader}
              canFinalizeHeader={can.finalizeHeader}
              onSubmitHeader={handleHeaderSubmit}
              onFinalizeHeader={handleHeaderFinalize}
              isStatusSubmitting={submittingStatus}
            />



            {payPeriod && (
              <MessFoodingCollectionSummary
                debited={grandTotalDebited}
                credited={grandTotalCredited}
                collected={grandTotalCollected}
                onShowDisbursementSummary={handleShowDisbursementSummary}
              />
            )}

            <MessFoodingCollectionTableSection
              data={records}
              columns={columns}
              actions={actions}
              loading={tableLoading}
              pagination={pagination}
              onPageChange={(p) => patchUrl('page', String(p))}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              searchText={searchText}
              onSearchChange={setSearchText}
              onClearSearch={() => setSearchText('')}
              company={company}
              payPeriod={payPeriod}
              header={header}
              selectedPeriodDetails={selectedPeriodDetails}
              grandTotalCollection={grandTotalDebited}
              onRowClick={handleRowClick}
              rowClassName={(row) => `cursor-pointer ${editingId === row.pk ? 'bg-soft-primary' : ''}`}
              emptyAction={null}
              employeeOptions={employeeOptions}
              onSaveQuickAdd={handleSaveQuickAdd}
              submittingQuickAdd={submittingQuickAdd}
              isLocked={isLocked}
              canCreate={can.create}
            />
          </Col>
        </Row>

        <MessFoodingCollectionModal
          show={messFoodingCollectionModal.open}
          onHide={messFoodingCollectionModal.hide}
          mode={modalMode}
          initialData={selected}
          onSave={handleSaveModal}
          submitting={submittingModal}
          error={modalError}
          companyOptions={companies}
          defaultCompany={company}
          defaultPayPeriod={payPeriod}
          defaultHeader={header}
        />

        <DeleteConfirmModal
          show={deleteConfirmModal.open}
          onHide={deleteConfirmModal.hide}
          onConfirm={handleDeleteConfirm}
          title="Delete Collection Entry"
          message="Are you sure you want to delete this debit entry?"
          itemName={`${selected?.employee_name || selected?.employee_information?.employee_full_name} - ${selected?.amount}`}
          submitting={deleting}
          error={deleteError}
        />
        <BulkUploadModal
          show={bulkUploadModal.open}
          onHide={bulkUploadModal.hide}
          title="Bulk Upload Collection"
          step1Description="Download the Excel template, fill in the employee collection data, and then upload it here."
          onDownloadTemplate={handleDownloadTemplate}
          onUpload={handleBulkUpload}
          submitting={submittingBulk}
          error={modalError}
        />

        <MessFoodingDisbursementSummaryModal
          show={summaryModal.open}
          onHide={summaryModal.hide}
          data={disbursementSummaryData}
          loading={loadingSummary}
        />
      </>
    </PageAccessGuard>
  )
}

export default MessFoodingCollectionPage
