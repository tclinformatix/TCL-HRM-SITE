'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Badge, Button, Card, CardBody, Col, Form, Modal, Row } from 'react-bootstrap'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'
import AssetMaintainerFilters from './components/AssetMaintainerFilters'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import useOpt from '@/hooks/useOpt'
import useTimedState from '@/hooks/useTimedState'
import useUrlFilter from '@/hooks/useUrlFilter'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import { toPositiveInt } from '@/utils/query'
import { showToast } from '@/utils/toast'
import { assetMaintainerApi } from './utils/assetMaintainerApi'

const normalizeItems = (items = [], idKey = 'id', labelKey = 'name') =>
  (Array.isArray(items) ? items : []).map((item) => ({
    id: item?.[idKey] ?? item?.pk ?? item?.id,
    name: item?.[labelKey] ?? item?.name ?? item?.company_name ?? '',
  }))

const getEmployeeLabel = (employee) => {
  if (!employee) return '—'
  const name = employee.employee_full_name || employee.employee_name || 'Unnamed Employee'
  const employeeId = employee.employee_id ? ` (${employee.employee_id})` : ''
  return `${name}${employeeId}`
}

const AssetMaintainerPage = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const initialPageRef = useRef(toPositiveInt(searchParams.get('page'), 1))
  const initialPageSizeRef = useRef(toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE))

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-assignment-responsible', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const can = useMemo(
    () => ({
      create: hasPermission('create'),
      delete: hasPermission('delete'),
      auditView: hasPermission('audit-view'),
      auditViewModel: hasPermission('audit-view-model'),
    }),
    [hasPermission],
  )

  const [companies, setCompanies] = useState([])
  const [categories, setCategories] = useState([])
  const [subCategories, setSubCategories] = useState([])
  const [company, setCompany] = useState(searchParams.get('company') || searchParams.get('company_id') || '')
  const [category, setCategory] = useState(searchParams.get('category_id') || '')
  const [subCategory, setSubCategory] = useState(searchParams.get('sub_category_id') || '')
  const [searchText, setSearchText] = useState(searchParams.get('search') || '')
  const [rows, setRows] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [pageSize, setPageSize] = useState(initialPageSizeRef.current)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [createError, setCreateError] = useTimedState('')
  const [creating, setCreating] = useState(false)
  const [selected, setSelected] = useState(null)
  const [deleteError, setDeleteError] = useTimedState('')
  const [deleting, setDeleting] = useState(false)
  const [modalMode, setModalMode] = useState('create')
  const [historyError, setHistoryError] = useTimedState('')
  const [historyItem, setHistoryItem] = useState(null)
  const [historyLoading, setHistoryLoading] = useState(false)
  const [historyData, setHistoryData] = useState(null)

  const historyModal = useModal()
  const deleteModal = useModal()
  const recordHistory = useModal()

  const createFormRef = useRef({ sub_category: '', employee_id: '' })

  const companyOptions = useOpt(companies, 'id', 'name')
  const categoryOptions = useOpt(categories, 'id', 'name')
  const subCategoryOptions = useOpt(subCategories, 'id', 'name')

  const updateQuery = useCallback(
    (page, size, filters) => {
      patchUrl({
        page: String(page),
        page_size: String(size),
        company: filters.company || '',
        category_id: filters.category || '',
        sub_category_id: filters.subCategory || '',
        search: filters.search || '',
      })
    },
    [patchUrl],
  )

  const loadUtils = useCallback(async (companyId = null, categoryId = null) => {
    if (!companyId) {
      setCategories([])
      setSubCategories([])
      return
    }

    try {
      const utils = await assetMaintainerApi.getUtils(companyId, categoryId)
      setCategories(normalizeItems(utils?.categories, 'pk', 'name'))
      setSubCategories(normalizeItems(utils?.sub_categories, 'pk', 'name'))
    } catch (err) {
      setCategories([])
      setSubCategories([])
      showToast(err.message || 'Failed to load maintainer options.', 'danger')
    }
  }, [])

  const fetchRows = useCallback(
    async (companyId, page, size, filters = {}) => {
      if (!companyId) return

      setTableLoading(true)
      try {
        const data = await assetMaintainerApi.getList({
          companyId,
          categoryId: filters.category || undefined,
          subCategoryId: filters.subCategory || undefined,
          pageSize: size,
          page,
          search: filters.search || undefined,
        })

        const resolvedPage = data.current_page ?? 1
        setRows(data.results || [])
        setPagination({
          currentPage: resolvedPage,
          totalPage: data.total_pages ?? 1,
          previousPage: data.previous,
          nextPage: data.next,
          totalRecords: data.count ?? 0,
        })
        updateQuery(resolvedPage, size, { company: companyId, ...filters })
      } catch (err) {
        setRows([])
        setPagination(EMPTY_PAGINATION)
        showToast(err.message || 'Failed to fetch asset maintainers.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    [updateQuery],
  )

  useEffect(() => {
    ;(async () => {
      try {
        const utils = await assetMaintainerApi.getUtils()
        const companiesList = normalizeItems(utils?.companies, 'id', 'company_name')
        setCompanies(companiesList)

        const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
        const resolvedCompanyId =
          urlCompanyId && companiesList.some((item) => String(item.id) === String(urlCompanyId))
            ? String(urlCompanyId)
            : String(companiesList[0]?.id || '')

        if (resolvedCompanyId) {
          setCompany(resolvedCompanyId)
          await loadUtils(resolvedCompanyId)
          const initialFilters = {
            category: searchParams.get('category_id') || '',
            subCategory: searchParams.get('sub_category_id') || '',
            search: searchParams.get('search') || '',
          }
          setCategory(initialFilters.category)
          setSubCategory(initialFilters.subCategory)
          setSearchText(initialFilters.search)
          await fetchRows(resolvedCompanyId, initialPageRef.current, initialPageSizeRef.current, initialFilters)
          if (!urlCompanyId) {
            patchUrl({ company: resolvedCompanyId })
          }
        }
      } catch (err) {
        showToast(err.message || 'Failed to initialize asset maintainer page.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleCompanyChange = useCallback(
    async (value) => {
      setCompany(value)
      setCategory('')
      setSubCategory('')
      await loadUtils(value)
      await fetchRows(value, 1, pageSize, { search: searchText })
    },
    [fetchRows, loadUtils, pageSize, searchText],
  )

  const handleCategoryChange = useCallback(
    async (value) => {
      setCategory(value)
      setSubCategory('')
      await loadUtils(company, value)
      await fetchRows(company, 1, pageSize, { category: value, search: searchText })
    },
    [company, fetchRows, loadUtils, pageSize, searchText],
  )

  const handleSubCategoryChange = useCallback(
    async (value) => {
      setSubCategory(value)
      await fetchRows(company, 1, pageSize, { category, subCategory: value, search: searchText })
    },
    [category, company, fetchRows, pageSize, searchText],
  )

  const handleSearchSubmit = useCallback(
    async (value) => {
      const next = value ?? searchText
      setSearchText(next)
      await fetchRows(company, 1, pageSize, { category, subCategory, search: next })
    },
    [category, company, fetchRows, pageSize, searchText, subCategory],
  )

  const handleResetFilter = useCallback(async () => {
    setCategory('')
    setSubCategory('')
    setSearchText('')
    await loadUtils(company, category)
    await fetchRows(company, 1, pageSize, {})
  }, [category, company, fetchRows, loadUtils, pageSize])

  const canResetFilter = Boolean(String(category || '').trim() || String(subCategory || '').trim() || String(searchText || '').trim())

  const handleOpenCreate = useCallback(() => {
    setCreateError('')
    createFormRef.current = { sub_category: subCategory || '', employee_id: '' }
    setModalMode('create')
    setShowCreateModal(true)
  }, [subCategory, setCreateError])

  const handleCreate = useCallback(async () => {
    if (!String(createFormRef.current.sub_category || '').trim()) {
      setCreateError('Sub Category is required.')
      return
    }
    if (!String(createFormRef.current.employee_id || '').trim()) {
      setCreateError('Employee ID is required.')
      return
    }

    setCreating(true)
    setCreateError('')
    try {
      await assetMaintainerApi.create({
        sub_category: Number(createFormRef.current.sub_category),
        employee_id: String(createFormRef.current.employee_id).trim(),
      })
      showToast('Asset maintainer created successfully.', 'success')
      setShowCreateModal(false)
      await fetchRows(company, 1, pageSize, { category, subCategory, search: searchText })
    } catch (err) {
      setCreateError(err.message || 'Failed to create asset maintainer.')
    } finally {
      setCreating(false)
    }
  }, [category, company, fetchRows, pageSize, searchText, subCategory, setCreateError])

  const handleDeleteConfirm = useCallback(async () => {
    if (!selected?.id) return

    setDeleting(true)
    setDeleteError('')
    try {
      await assetMaintainerApi.delete(selected.id)
      deleteModal.hide()
      showToast('Asset maintainer deleted successfully.', 'success')
      await fetchRows(company, pagination.currentPage || 1, pageSize, { category, subCategory, search: searchText })
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete asset maintainer.')
    } finally {
      setDeleting(false)
    }
  }, [category, company, deleteModal, fetchRows, pagination.currentPage, pageSize, searchText, selected, setDeleteError, subCategory])

  const openHistory = useCallback(
    async (item) => {
      setHistoryError('')
      setHistoryItem(item)
      setHistoryLoading(true)
      historyModal.show()
      try {
        const data = await assetMaintainerApi.getHistory(item?.id)
        setHistoryData(data)
      } catch (err) {
        setHistoryError(err.message || 'Failed to load maintainer history.')
        setHistoryData(null)
      } finally {
        setHistoryLoading(false)
      }
    },
    [historyModal, setHistoryError],
  )

  const openModelHistory = useCallback(async () => {
    setHistoryError('')
    setHistoryItem(null)
    setHistoryLoading(true)
    recordHistory.show()
    try {
      const data = await assetMaintainerApi.getModelHistory()
      setHistoryData(data)
    } catch (err) {
      setHistoryError(err.message || 'Failed to load maintainer model history.')
      setHistoryData(null)
    } finally {
      setHistoryLoading(false)
    }
  }, [recordHistory, setHistoryError])

  const columns = useMemo(
    () => [
      { key: 'id', label: 'ID' },
      { key: 'category_name', label: 'Category', render: (value) => <span>{value || '—'}</span> },
      { key: 'sub_category_name', label: 'Sub Category', render: (value) => <span>{value || '—'}</span> },
      {
        key: 'employee',
        label: 'Employee',
        render: (value) => (
          <div>
            <div className="fw-medium text-dark">{getEmployeeLabel(value)}</div>
            <div className="text-muted small">{value?.employee_designation_title || '—'}</div>
          </div>
        ),
      },
    ],
    [],
  )

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Maintainers"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading details...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-maintainer" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Maintainers" />
        <AssetMaintainerFilters
          companyOptions={companyOptions}
          company={company}
          onCompanyChange={handleCompanyChange}
          categoryOptions={categoryOptions}
          category={category}
          onCategoryChange={handleCategoryChange}
          subCategoryOptions={subCategoryOptions}
          subCategory={subCategory}
          onSubCategoryChange={handleSubCategoryChange}
          searchText={searchText}
          onSearchTextChange={setSearchText}
          onSearch={handleSearchSubmit}
          onResetFilter={handleResetFilter}
          canResetFilter={canResetFilter}
          canCreate={can.create}
          canAuditViewModel={can.auditViewModel}
          onCreateMaintainer={handleOpenCreate}
          onOpenHistory={openModelHistory}
          disabled={tableLoading}
        />

        <Card>
          <CardBody>
            <TableView
              columns={columns}
              rows={rows}
              loading={tableLoading}
              actions={[
                {
                  key: 'view',
                  label: 'View',
                  icon: 'solar:eye-broken',
                  variant: 'soft-primary',
                  onClick: (row) =>
                    router.push(
                      `/asset-management/asset-maintainer/${row.id}?company=${company}&category_id=${category}&sub_category_id=${subCategory}`,
                    ),
                },
                {
                  key: 'history',
                  label: 'History',
                  icon: 'solar:history-broken',
                  variant: 'soft-secondary',
                  visible: can.auditView,
                  onClick: openHistory,
                },
                {
                  key: 'delete',
                  label: 'Delete',
                  icon: 'solar:trash-bin-minimalistic-broken',
                  variant: 'soft-danger',
                  visible: can.delete,
                  onClick: (row) => {
                    setSelected(row)
                    setDeleteError('')
                    deleteModal.show()
                  },
                },
              ]}
            />
            <PaginationBar
              info={pagination}
              pageSize={pageSize}
              onPageSizeChange={setPageSize}
              onPage={(nextPage) => fetchRows(company, nextPage, pageSize, { category, subCategory, search: searchText })}
            />
          </CardBody>
        </Card>

        <DeleteConfirmModal
          show={deleteModal.open}
          onHide={deleteModal.hide}
          title="Delete Asset Maintainer"
          body={`Delete ${selected?.employee?.employee_full_name || 'this maintainer'}?`}
          onConfirm={handleDeleteConfirm}
          loading={deleting}
          error={deleteError}
        />

        <HistoryViewModal show={historyModal.open} fetchData={() => historyData} onHide={historyModal.hide} />
        <RecordHistoryModal show={recordHistory.open} fetchData={() => historyData} onHide={recordHistory.hide} />
      </>
    </PageAccessGuard>
  )
}

export default AssetMaintainerPage
