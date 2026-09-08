'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row, Badge } from 'react-bootstrap'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import SmartTableSection from '@/components/table/SmartTableSection'

import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import useTimedState from '@/hooks/useTimedState'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'

import { messFoodingDisbursementApi } from './utils/messFoodingDisbursementApi'
import { useMessFoodingDisbursementTableConfig } from './hooks/useMessFoodingDisbursementTableConfig'

// Components
import MessFoodingDisbursementFilters from './components/MessFoodingDisbursementFilters'
import MessFoodingDisbursementModal from './modals/MessFoodingDisbursementModal'

function MessFoodingDisbursementPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const patchUrl = useUrlFilter()

  const [companies, setCompanies] = useState([])
  const [payPeriods, setPayPeriods] = useState([])
  const [headers, setHeaders] = useState([])
  const [headerStatus, setHeaderStatus] = useState(null)

  const [company, setCompany] = useState('')
  const [payPeriod, setPayPeriod] = useState('')
  const [header, setHeader] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  const [initLoading, setInitLoading] = useState(true)
  const [records, setRecords] = useState([])
  const [grandTotal, setGrandTotal] = useState(0)
  const [tableLoading, setTableLoading] = useState(false)
  const page = useMemo(() => Number(searchParams.get('page')) || 1, [searchParams])
  const pageSize = useMemo(() => Number(searchParams.get('page_size')) || 20, [searchParams])
  const [pagination, setPagination] = useState({ currentPage: 1, totalPage: 1, totalRecords: 0 })
  const [searchText, setSearchText] = useState('')

  const [deleteError, setDeleteError] = useTimedState('')
  const [deleting, setDeleting] = useState(false)
  const [selected, setSelected] = useState(null)
  const [modalMode, setModalMode] = useState('create')
  const [modalError, setModalError] = useTimedState('')
  const [submitting, setSubmitting] = useState(false)

  const messFoodingDisbursementModal = useModal()
  const deleteConfirmModal = useModal()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('mess-fooding-disbursement', [
    'view',
    'create',
    'update',
    'delete',
  ])

  const isLocked = useMemo(() => headerStatus === 'Finalized' || headerStatus === 'Collected', [headerStatus])
  const can = useMemo(
    () => ({
      create: hasPermission('create') && !isLocked,
      view: hasPermission('view'),
      update: hasPermission('update') && !isLocked,
      delete: hasPermission('delete') && !isLocked,
    }),
    [hasPermission, isLocked],
  )

  const companyOptions = useOpt(companies, 'id', 'name')
  const payPeriodOptions = useOpt(payPeriods, 'id', 'period_name')
  const headerOptions = useOpt(headers, 'pk', (h) => `${h.mess_fooding_location} - ${h.pay_period_name}`)

  const fetchRecords = useCallback(async (compId, pageNum, size, filters) => {
    if (!compId) return
    setTableLoading(true)
    try {
      const data = await messFoodingDisbursementApi.list(size, pageNum, {
        company_id: compId,
        ...filters,
      })
      const results = data.results || []
      setRecords(results)
      setGrandTotal(data.grand_total_credited || data.grand_total_disbursement || 0)

      // If header is selected, update headerStatus from first record if available
      if (filters.mess_fooding_header_id && results.length > 0) {
        setHeaderStatus(results[0].header_status)
      }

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

      const data = await messFoodingDisbursementApi.getUtils(params)
      if (!compId) {
        setCompanies(data.companies || [])
      } else {
        if (data.pay_periods) {
          setPayPeriods(data.pay_periods)
        }
        setHeaders(data.mess_fooding_header || [])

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

          // Auto-select current month's pay period if not in URL
          if (!urlPayPeriodId && payPeriodList.length > 0) {
            const today = new Date().toISOString().split('T')[0]
            const currentPeriod = payPeriodList.find((p) => today >= p.start_date && today <= p.end_date)
            urlPayPeriodId = currentPeriod ? currentPeriod.id.toString() : payPeriodList[0].id.toString()

            // Re-load utils to get headers for the auto-selected period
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

          const selectedPeriod = payPeriodList.find(p => String(p.id) === String(urlPayPeriodId))
          setStartDate(searchParams.get('start_date') || selectedPeriod?.start_date || '')
          setEndDate(searchParams.get('end_date') || selectedPeriod?.end_date || '')
          setSearchText(searchParams.get('search') || '')

          if (!urlCompanyId || !searchParams.get('pay_period_id') || !searchParams.get('mess_fooding_header_id')) {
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
    if (startDate) filters.start_date = startDate
    if (endDate) filters.end_date = endDate
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [payPeriod, header, startDate, endDate, searchTextFromUrl])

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
    setStartDate('')
    setEndDate('')
    patchUrl({ company: value }, ['pay_period_id', 'mess_fooding_header_id', 'start_date', 'end_date', 'page'])
    loadUtils(value)
  }

  const handlePayPeriodChange = async (v) => {
    setPayPeriod(v)

    // Find the period details to autofill dates
    const selectedPeriod = payPeriods.find(p => String(p.id) === String(v))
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
      page: '1'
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
    setStartDate('')
    setEndDate('')
    setSearchText('')
    patchUrl({}, ['pay_period_id', 'mess_fooding_header_id', 'start_date', 'end_date', 'search', 'page'])
  }

  const handleCreateRecord = () => {
    setSelected(null)
    setModalMode('create')
    setModalError('')
    messFoodingDisbursementModal.show()
  }

  const handleSaveRecord = async (payload) => {
    setSubmitting(true)
    setModalError('')
    try {
      if (modalMode === 'create') {
        await messFoodingDisbursementApi.create(payload)
        showToast('Disbursement entry created successfully.', 'success')
        messFoodingDisbursementModal.hide()
        fetchRecords(company, page, pageSize, activeFilters)
      } else {
        await messFoodingDisbursementApi.update(selected.pk, payload)
        showToast('Disbursement entry updated successfully.', 'success')
        messFoodingDisbursementModal.hide()
        fetchRecords(company, page, pageSize, activeFilters)
      }
    } catch (err) {
      setModalError(err.message || 'Failed to save record.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!selected) return
    setDeleting(true)
    setDeleteError('')
    try {
      await messFoodingDisbursementApi.delete(selected.pk)
      showToast('Disbursement entry deleted successfully.', 'success')
      deleteConfirmModal.hide()
      fetchRecords(company, page, pageSize, activeFilters)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete record.')
    } finally {
      setDeleting(false)
    }
  }

  const { columns, actions } = useMessFoodingDisbursementTableConfig({
    can,
    setSelected,
    setDeleteError,
    deleteConfirmModal,
    messFoodingDisbursementModal,
    setModalMode,
    router,
  })

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName="Mess Fooding" title="Mess Fooding Disbursement" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
  }

  return (
    <PageAccessGuard featureName="mess-fooding-disbursement" requiredAction="view">
      <>
        <PageTitle title="Mess Fooding Disbursement" />

        {!payPeriod && (
          <div className="alert alert-info">
            <p><strong>Note:</strong> To view the list of Mess fooding Disbursements, please select a <strong>Pay Period</strong>.</p>
          </div>
        )}

        <Row>
          <Col xl={12}>
            <MessFoodingDisbursementFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              payPeriodOptions={payPeriodOptions}
              payPeriod={payPeriod}
              onPayPeriodChange={handlePayPeriodChange}
              headerOptions={headerOptions}
              header={header}
              onHeaderChange={handleHeaderChange}
              startDate={startDate}
              onStartDateChange={handleStartDateChange}
              endDate={endDate}
              onEndDateChange={handleEndDateChange}
              onResetFilter={handleResetFilter}
              canResetFilter={Boolean(payPeriod || header || startDate || endDate || searchTextFromUrl)}
              canCreate={hasPermission('create')}
              onCreateRecord={handleCreateRecord}
              headerStatus={headerStatus}
              isLocked={isLocked}
            />



            <MessFoodingDisbursementModal
              show={messFoodingDisbursementModal.open}
              onHide={messFoodingDisbursementModal.hide}
              onSave={handleSaveRecord}
              submitting={submitting}
              error={modalError}
              companyOptions={companies}
              mode={modalMode}
              initialData={selected}
              defaultCompany={company}
              defaultPayPeriod={payPeriod}
              defaultHeader={header}
            />

            <SmartTableSection
              title="Mess Fooding Disbursement"
              titleIcon="solar:card-send-broken"
              titleBadge={
                company && payPeriod && !tableLoading && grandTotal > 0 ? (
                  <Badge
                    bg="primary-subtle"
                    className="text-primary border border-primary-subtle fs-12 px-2.5 py-1 rounded-pill fw-semibold font-monospace"
                  >
                    Total: {Number(grandTotal).toLocaleString(undefined, { minimumFractionDigits: 2 })}
                  </Badge>
                ) : null
              }
              company={company}
              data={records}
              columns={columns}
              actions={actions}
              can={can}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by location, period, or amount..."
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl('page', String(p))}
              onRowClick={(row) => {
                const params = new URLSearchParams(searchParams.toString())
                router.push(`/mess-fooding/mess-fooding-disbursement/${row.pk}?${params.toString()}`)
              }}
              rowClassName="entity-list-row cursor-pointer"
              emptyText={
                !company
                  ? 'Select a company to load records.'
                  : !payPeriod
                  ? 'Please select a Pay Period to view disbursement records.'
                  : 'No disbursement records found for this period.'
              }
              emptyAction={
                can.create
                  ? {
                      label: 'Add Disbursement',
                      icon: 'solar:add-circle-broken',
                      variant: 'primary',
                      onClick: handleCreateRecord,
                    }
                  : null
              }
            />
          </Col>
        </Row>

        <DeleteConfirmModal
          show={deleteConfirmModal.open}
          onHide={deleteConfirmModal.hide}
          onConfirm={handleDeleteConfirm}
          title="Delete Disbursement Entry"
          message="Are you sure you want to delete this disbursement entry?"
          itemName={`${selected?.mess_fooding_location} - ${selected?.amount}`}
          submitting={deleting}
          error={deleteError}
        />
      </>
    </PageAccessGuard>
  )
}

export default MessFoodingDisbursementPage
