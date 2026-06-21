'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams } from 'next/navigation'
import { toPositiveInt } from '@/utils/query'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { useBulkPagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { termsAndConditionsApi } from './utils/termsAndConditionsApi'
import TermsAndConditionsFilters from './components/TermsAndConditionsFilters'
import TermsAndConditionsTableSection from './components/TermsAndConditionsTableSection'
import { useTermsAndConditionsTableConfig } from './hooks/useTermsAndConditionsTableConfig'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import CreateTermsAndConditionsModal from './modals/CreateTermsAndConditionsModal'

const TermsAndConditionsPage = () => {
  const router = useRouter()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = useBulkPagePermissions({
    'terms-and-conditions': ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'],
  })

  const can = useMemo(
    () => ({
      view: hasPermission('terms-and-conditions', 'view'),
      create: hasPermission('terms-and-conditions', 'create'),
      update: hasPermission('terms-and-conditions', 'update'),
      delete: hasPermission('terms-and-conditions', 'delete'),
      auditView: hasPermission('terms-and-conditions', 'audit-view'),
      auditViewModel: hasPermission('terms-and-conditions', 'audit-view-model'),
    }),
    [hasPermission],
  )

  const page = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''
  const isActiveFromUrl = searchParams.get('is_active') || ''

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [itemsList, setItemsList] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)

  const [searchText, setSearchText] = useState(searchTextFromUrl)

  const [selectedItem, setSelectedItem] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const createModal = useModal()
  const deleteConfirmModal = useModal()
  const modelHistoryModal = useModal()
  const recordHistoryModal = useModal()

  const fetchItems = useCallback(async (companyId, pageNum, size, filters = {}) => {
    if (!companyId) return
    setTableLoading(true)
    try {
      const data = await termsAndConditionsApi.list(companyId, size, pageNum, filters)
      setItemsList(data.results || [])
      setPagination({
        currentPage: data.current_page ?? 1,
        totalPage: data.total_pages ?? 1,
        previousPage: data.previous,
        nextPage: data.next,
        totalRecords: data.count ?? 0,
      })
    } catch (err) {
      showToast(err.message || 'Failed to fetch Terms & Conditions.', 'danger')
    } finally {
      setTableLoading(false)
    }
  }, [])

  // Load companies and initial state
  useEffect(() => {
    ;(async () => {
      try {
        const data = await termsAndConditionsApi.getUtils()
        const rawCompanies = data.companies || []
        const companyList = (rawCompanies.length > 0 && Array.isArray(rawCompanies[0]))
          ? rawCompanies[0]
          : rawCompanies
        setCompanies(companyList)

        if (companyList.length > 0) {
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          let targetCompanyId = urlCompanyId

          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)

          if (!urlCompanyId) {
            patchUrl('company', targetCompanyId)
          }
        }
      } catch (err) {
        showToast(err.message || 'Failed to load companies.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, [])

  const activeFilters = useMemo(() => {
    const filters = {}
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    if (isActiveFromUrl !== '') filters.is_active = isActiveFromUrl
    return filters
  }, [searchTextFromUrl, isActiveFromUrl])

  // Fetch list with debouncing when parameters change
  useEffect(() => {
    if (!company || initLoading) return

    const debounce = setTimeout(() => {
      fetchItems(company, page, pageSize, activeFilters)
    }, 350)

    return () => clearTimeout(debounce)
  }, [company, page, pageSize, activeFilters, fetchItems, initLoading])

  // Sync Search state with URL with debounce
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setItemsList([])
      setPagination(EMPTY_PAGINATION)
      setSearchText('')
      patchUrl({ company: id }, ['search', 'is_active', 'page'])
    },
    [patchUrl],
  )

  const handleFilterChange = useCallback(
    (key, value) => {
      patchUrl({ [key]: value, page: '1' })
    },
    [patchUrl],
  )

  const handleResetFilter = useCallback(async () => {
    setSearchText('')
    patchUrl({}, ['search', 'is_active', 'page'])
  }, [patchUrl])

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
        fetchItems(company, page, pageSize, activeFilters)
      }
    } catch (err) {
      showToast(err.message || 'Failed to create Terms & Conditions.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  // Delete confirmation
  const handleDelete = async () => {
    if (!selectedItem?.id) return
    setSubmitting(true)
    try {
      await termsAndConditionsApi.delete(selectedItem.id)
      showToast('Terms & Conditions deleted successfully.', 'success')
      deleteConfirmModal.hide()
      setSelectedItem(null)
      fetchItems(company, page, pageSize, activeFilters)
    } catch (err) {
      showToast(err.message || 'Failed to delete Terms & Conditions.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const companyOptions = useOpt(companies, 'id', 'company_name')

  const { columns, actions } = useTermsAndConditionsTableConfig({
    can,
    onView: (row) => {
      router.push(`/procurement-management/terms-and-conditions/${row.id}?company=${company}`)
    },
    onHistory: (row) => {
      setSelectedItem(row)
      recordHistoryModal.show()
    },
    onDelete: (row) => {
      setSelectedItem(row)
      deleteConfirmModal.show()
    },
  })

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Procurement Management"
        title="Terms & Conditions"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="terms-and-conditions" requiredAction="view">
      <PageTitle subName="Procurement Management" title="Terms & Conditions" />
      <Row>
        <Col xl={12}>
          <TermsAndConditionsFilters
            companyOptions={companyOptions}
            company={company}
            onCompanyChange={handleCompanyChange}
            filters={activeFilters}
            onFilterChange={handleFilterChange}
            onClearFilters={handleResetFilter}
            canCreate={can.create}
            onCreateClick={createModal.show}
            canAuditViewModel={can.auditViewModel}
            onOpenHistory={modelHistoryModal.show}
          />

          <TermsAndConditionsTableSection
            data={itemsList}
            columns={columns}
            actions={actions}
            pagination={pagination}
            tableLoading={tableLoading}
            searchText={searchText}
            onSearchChange={setSearchText}
            pageSize={pageSize}
            onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
            onPageChange={(p) => patchUrl({ page: String(p) })}
            company={company}
            onRowClick={(row) => router.push(`/procurement-management/terms-and-conditions/${row.id}?company=${company}`)}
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

      <ActionConfirmModal
        show={deleteConfirmModal.open}
        onHide={() => {
          deleteConfirmModal.hide()
          setSelectedItem(null)
        }}
        onConfirm={handleDelete}
        actionName="Delete"
        variant="danger"
        icon="solar:trash-bin-trash-broken"
        message="Are you sure you want to delete this terms & conditions template?"
        itemName={selectedItem?.title}
        submitting={submitting}
      />

      <RecordHistoryModal
        show={modelHistoryModal.open}
        onHide={modelHistoryModal.hide}
        fetchData={termsAndConditionsApi.getModelHistory}
        modelName="Terms & Conditions Templates"
      />

      <RecordHistoryModal
        show={recordHistoryModal.open}
        onHide={() => {
          recordHistoryModal.hide()
          setSelectedItem(null)
        }}
        fetchData={() => termsAndConditionsApi.getHistory(selectedItem?.id)}
        modelName={`Terms & Conditions: ${selectedItem?.title}`}
      />
    </PageAccessGuard>
  )
}

export default TermsAndConditionsPage
