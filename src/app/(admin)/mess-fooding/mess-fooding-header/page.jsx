'use client'

import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'

import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import useTimedState from '@/hooks/useTimedState'
import useUrlFilter from '@/hooks/useUrlFilter'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'

import { messFoodingHeaderApi } from './utils/messFoodingHeaderApi'
import { useMessFoodingHeaderTableConfig } from './hooks/useMessFoodingHeaderTableConfig'

// Components
import MessFoodingHeaderFilters from './components/MessFoodingHeaderFilters'
import MessFoodingHeaderTableSection from './components/MessFoodingHeaderTableSection'
import MessFoodingHeaderModal from './modals/MessFoodingHeaderModal'

function MessFoodingHeaderPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const patchUrl = useUrlFilter()

  const [companies, setCompanies] = useState([])
  const [messFoodingSetups, setMessFoodingSetups] = useState([])
  const [payPeriods, setPayPeriods] = useState([])

  const [company, setCompany] = useState('')
  const [messFooding, setMessFooding] = useState('')
  const [payPeriod, setPayPeriod] = useState('')

  const [initLoading, setInitLoading] = useState(true)
  const [records, setRecords] = useState([])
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

  const messFoodingHeaderModal = useModal()
  const deleteConfirmModal = useModal()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('mess-fooding-header', [
    'view',
    'create',
    'update',
    'delete',
  ])

  const can = useMemo(
    () => ({
      create: hasPermission('create'),
      view: hasPermission('view'),
      update: hasPermission('update'),
      delete: hasPermission('delete'),
    }),
    [hasPermission],
  )

  const companyOptions = useOpt(companies, 'id', 'name')
  const messFoodingOptions = useOpt(messFoodingSetups, 'pk', (m) => m.location_name)
  const payPeriodOptions = useOpt(payPeriods, 'id', 'period_name')

  const fetchRecords = useCallback(async (compId, pageNum, size, filters) => {
    if (!compId) return
    setTableLoading(true)
    try {
      const data = await messFoodingHeaderApi.get(size, pageNum, {
        company_id: compId,
        ...filters,
      })
      setRecords(data.results || [])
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

  const loadUtils = useCallback(async (compId = null) => {
    try {
      const data = await messFoodingHeaderApi.getUtils(compId ? { company_id: compId } : {})
      if (!compId) {
        setCompanies(data.companies || [])
      } else {
        setMessFoodingSetups(data.mess_fooding || [])
        setPayPeriods(data.pay_periods || [])
      }
      return data
    } catch (err) {
      showToast(err.message || 'Failed to load metadata.', 'danger')
      return {}
    }
  }, [])

  useEffect(() => {
    ;(async () => {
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
          setMessFooding(searchParams.get('mess_fooding_id') || '')
          
          let urlPayPeriodId = searchParams.get('pay_period_id') || ''
          const utilsData = await loadUtils(targetCompanyId)
          const payPeriodList = utilsData.pay_periods || []

          // Auto-select current month's pay period if not in URL
          if (!urlPayPeriodId && payPeriodList.length > 0) {
            const today = new Date().toISOString().split('T')[0]
            const currentPeriod = payPeriodList.find((p) => today >= p.start_date && today <= p.end_date)
            urlPayPeriodId = currentPeriod ? currentPeriod.id.toString() : payPeriodList[0].id.toString()
          }

          setPayPeriod(urlPayPeriodId)
          setSearchText(searchParams.get('search') || '')

          if (!urlCompanyId || !searchParams.get('pay_period_id')) {
            const params = new URLSearchParams(searchParams.toString())
            params.set('company', targetCompanyId)
            params.set('pay_period_id', urlPayPeriodId)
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
    if (messFooding) filters.mess_fooding_id = messFooding
    if (payPeriod) filters.pay_period_id = payPeriod
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [messFooding, payPeriod, searchTextFromUrl])

  useEffect(() => {
    if (!company || initLoading) return
    const debounce = setTimeout(() => {
      fetchRecords(company, page, pageSize, activeFilters)
    }, 350)
    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchRecords, initLoading])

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
    setMessFooding('')
    setPayPeriod('')
    patchUrl({ company: value }, ['mess_fooding_id', 'pay_period_id', 'page'])
    loadUtils(value)
  }

  const handleMessFoodingChange = (v) => patchUrl('mess_fooding_id', v, setMessFooding)
  const handlePayPeriodChange = (v) => patchUrl('pay_period_id', v, setPayPeriod)

  const handleResetFilter = () => {
    setMessFooding('')
    setPayPeriod('')
    setSearchText('')
    patchUrl({}, ['mess_fooding_id', 'pay_period_id', 'search', 'page'])
  }

  const handleCreateRecord = () => {
    setSelected(null)
    setModalMode('create')
    setModalError('')
    messFoodingHeaderModal.show()
  }

  const handleSaveRecord = async (payload) => {
    setSubmitting(true)
    setModalError('')
    try {
      if (modalMode === 'create') {
        const res = await messFoodingHeaderApi.create(payload)
        showToast('Mess Fooding Header created successfully.', 'success')
        messFoodingHeaderModal.hide()
        router.push(`/mess-fooding/mess-fooding-header/${res.pk}`)
      } else {
        await messFoodingHeaderApi.update(selected.pk, payload)
        showToast('Mess Fooding Header updated successfully.', 'success')
        messFoodingHeaderModal.hide()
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
      await messFoodingHeaderApi.delete(selected.pk)
      showToast('Mess Fooding Header deleted successfully.', 'success')
      deleteConfirmModal.hide()
      fetchRecords(company, page, pageSize, activeFilters)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete record.')
    } finally {
      setDeleting(false)
    }
  }

  const { columns, actions } = useMessFoodingHeaderTableConfig({
    can,
    setSelected,
    setDeleteError,
    deleteConfirmModal,
    messFoodingHeaderModal,
    setModalMode,
    router,
  })

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName="Mess Fooding" title="Mess Fooding Header" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
  }

  return (
    <PageAccessGuard featureName="mess-fooding-header" requiredAction="view">
      <>
        <PageTitle subName="Mess Fooding" title="Mess Fooding Header" />

        <Row>
          <Col xl={12}>
            <MessFoodingHeaderFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              messFoodingOptions={messFoodingOptions}
              messFooding={messFooding}
              onMessFoodingChange={handleMessFoodingChange}
              payPeriodOptions={payPeriodOptions}
              payPeriod={payPeriod}
              onPayPeriodChange={handlePayPeriodChange}
              onResetFilter={handleResetFilter}
              canResetFilter={Boolean(messFooding || payPeriod || searchTextFromUrl)}
              canCreate={can.create}
              onCreateRecord={handleCreateRecord}
            />

            <MessFoodingHeaderModal
              show={messFoodingHeaderModal.open}
              onHide={messFoodingHeaderModal.hide}
              onSave={handleSaveRecord}
              submitting={submitting}
              error={modalError}
              companyOptions={companies}
              mode={modalMode}
              initialData={selected}
              defaultCompany={company}
              defaultPayPeriod={payPeriod}
              defaultMessFooding={messFooding}
            />

            <MessFoodingHeaderTableSection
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
              onRowClick={(row) => {
                const params = new URLSearchParams(searchParams.toString())
                router.push(`/mess-fooding/mess-fooding-header/${row.pk}?${params.toString()}`)
              }}
              rowClassName="cursor-pointer"
              emptyAction={
                can.create
                  ? {
                      label: 'Create Header',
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
          title="Delete Mess Fooding Header"
          message="Are you sure you want to delete this header?"
          itemName={selected?.pay_period_name}
          submitting={deleting}
          error={deleteError}
        />
      </>
    </PageAccessGuard>
  )
}

export default MessFoodingHeaderPage
