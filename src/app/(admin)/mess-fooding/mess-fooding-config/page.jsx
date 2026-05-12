'use client'

import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import { usePagePermissions } from '@/hooks/usePermissions'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { messFoodingApi } from './utils/messFoodingApi'
import LoadingComponent from '@/components/LoadingComponent'
import { useModal } from '@/hooks/useModalView'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import useUrlFilter from '@/hooks/useUrlFilter'
import useTimedState from '@/hooks/useTimedState'
import { useMessFoodingTableConfig } from './hooks/useMessFoodingTableConfig'

// Components
import MessFoodingFilters from './components/MessFoodingFilters'
import MessFoodingTableSection from './components/MessFoodingTableSection'
import MessFoodingModal from './modals/MessFoodingModal'

function MessFoodingPage() {


  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const patchUrl = useUrlFilter()

  
  const [companies, setCompanies] = useState([])
  const [locations, setLocations] = useState([])
  
  const [company, setCompany] = useState('')
  const [location, setLocation] = useState('')
  const [initLoading, setInitLoading] = useState(true)
  const [records, setRecords] = useState([])
  const [tableLoading, setTableLoading] = useState(false)
  const page = useMemo(() => Number(searchParams.get('page')) || 1, [searchParams])
  const pageSize = useMemo(() => Number(searchParams.get('page_size')) || 20, [searchParams])
  const [pagination, setPagination] = useState({ currentPage: 1, totalPage: 1, totalRecords: 0 })
  const [searchText, setSearchText] = useState('')
  const [deleteError, setDeleteError] = useTimedState('')
  const [deleting, setDeleting] = useState(false)


  const handleCompanyChange = (value) => {
    setCompany(value)
    setLocation('')
    patchUrl({ company: value }, ['location'])
    loadUtils(value)
  }

  const handleLocationChange = (v) => patchUrl('location', v, setLocation)

  const handleCreateRecord = () => {
    setSelected(null)
    setModalMode('create')
    setModalError('')
    messFoodingModal.show()
  }

  const handleSaveRecord = async (payload) => {
    setSubmitting(true)
    setModalError('')

    try {
      if (modalMode === 'create') {
        const res = await messFoodingApi.create(payload)
        showToast('Mess Fooding record created successfully.', 'success')
        messFoodingModal.hide()
        router.push(`/mess-fooding/mess-fooding-config/${res.pk}`)
      } else {
        await messFoodingApi.update(selected.pk, payload)
        showToast('Mess Fooding record updated successfully.', 'success')
        messFoodingModal.hide()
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
      await messFoodingApi.delete(selected.pk)
      showToast('Mess Fooding record deleted successfully.', 'success')
      deleteConfirmModal.hide()
      fetchRecords(company, page, pageSize, activeFilters)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete record.')
    } finally {
      setDeleting(false)
    }
  }

  const handleResetFilter = () => {
    setLocation('')
    setSearchText('')
    patchUrl({}, ['location', 'search'])
  }

  const fetchRecords = useCallback(async (compId, page, size, filters) => {
    if (!compId) return
    setTableLoading(true)
    try {
      const data = await messFoodingApi.get(size, page, {
        company_id: compId,
        ...filters
      })
      setRecords(data.results || [])
      setPagination({
        currentPage: data.current_page || 1,
        totalPage: data.total_pages || 1,
        totalRecords: data.count || 0,
        next: data.next,
        previous: data.previous,
      })
    } catch (err) {
      showToast(err.message || 'Failed to fetch records.', 'danger')
    } finally {
      setTableLoading(false)
    }
  }, [])

  useEffect(() => {
    ;(async () => {
      try {
        const data = await messFoodingApi.getUtils(null)
        const companyList = data.companies || []
        setCompanies(companyList)

        if (companyList.length > 0) {
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          let targetCompanyId = urlCompanyId

          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)
          setLocation(searchParams.get('location') || '')
          
          await loadUtils(targetCompanyId)

          setSearchText(searchParams.get('search') || '')

          if (!urlCompanyId) {
            const params = new URLSearchParams(searchParams.toString())
            params.set('company', targetCompanyId)
            router.replace(`${pathname}?${params.toString()}`)
          }
        }
      } catch (err) {
        showToast(err.message || 'Failed to load metadata.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const searchTextFromUrl = searchParams.get('search') || ''

  const activeFilters = useMemo(() => {
    const filters = {}
    if (location) filters.location_id = location
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [location, searchTextFromUrl])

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

  const loadUtils = useCallback(async (companyId) => {
    if (!companyId) {
      setLocations([])
      return
    }
    try {
      const data = await messFoodingApi.getUtils(companyId)
      setLocations(data.locations || [])
    } catch (err) {
      setLocations([])
      showToast(err.message || 'Failed to load locations.', 'danger')
    }
  }, [])

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('mess-fooding-config', [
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

  const [modalMode, setModalMode] = useState('create')
  const [modalError, setModalError] = useTimedState('')
  const [submitting, setSubmitting] = useState(false)
  const [selected, setSelected] = useState(null)

  const messFoodingModal = useModal()
  const deleteConfirmModal = useModal()

  const companyOptions = useOpt(companies, 'id', 'name')
  const locationOptions = useOpt(locations, 'id', 'name')

  const { columns, actions } = useMessFoodingTableConfig({
    can,
    setSelected,
    setDeleteError,
    deleteConfirmModal,
    messFoodingModal,
    setModalMode,
    router,
  })

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName="Mess Fooding" title="Mess Fooding Config" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
  }

  return (
    <PageAccessGuard featureName="mess-fooding-config" requiredAction="view">
      <>
        <PageTitle subName="Mess Fooding" title="Mess Fooding Config" />

        <Row>
          <Col xl={12}>
            <MessFoodingFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              locationOptions={locationOptions}
              location={location}
              onLocationChange={handleLocationChange}
              onResetFilter={handleResetFilter}
              canResetFilter={Boolean(location || searchTextFromUrl)}
              canCreate={can.create}
              onCreateRecord={handleCreateRecord}
            />

            <MessFoodingModal
              show={messFoodingModal.open}
              onHide={messFoodingModal.hide}
              onSave={handleSaveRecord}
              submitting={submitting}
              error={modalError}
              companyOptions={companies}
              mode={modalMode}
              initialData={selected}
              defaultCompany={company}
            />

            <MessFoodingTableSection
              data={records}
              columns={columns}
              actions={actions}
              loading={tableLoading}
              pagination={pagination}
              onPageChange={(p) => {
                patchUrl('page', String(p))
              }}
              pageSize={pageSize}
              onPageSizeChange={(size) => {
                patchUrl({ page_size: String(size), page: '1' })
              }}
              searchText={searchText}
              onSearchChange={setSearchText}
              onClearSearch={() => setSearchText('')}
              company={company}
              onRowClick={(row) => {
                const params = new URLSearchParams(searchParams.toString())
                router.push(`/mess-fooding/mess-fooding-config/${row.pk}?${params.toString()}`)
              }}
              rowClassName={() => 'entity-list-row'}
              emptyAction={
                can.create
                  ? {
                      label: 'Create Mess Fooding',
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
          title="Delete Mess Fooding Record"
          message="Are you sure you want to delete this mess fooding record?"
          itemName={selected?.location_name}
          submitting={deleting}
          error={deleteError}
        />
      </>
    </PageAccessGuard>
  )
}

export default MessFoodingPage