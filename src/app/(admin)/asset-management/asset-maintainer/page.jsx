'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Badge, Button, Card, CardBody, Col, Form, Modal, Row } from 'react-bootstrap'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import AssetMaintainerFilters from './components/AssetMaintainerFilters'
import AssetMaintainerTable from './components/AssetMaintainerTable'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import useOpt from '@/hooks/useOpt'
import useTimedState from '@/hooks/useTimedState'
import useUrlFilter from '@/hooks/useUrlFilter'
import { DEFAULT_PAGE_SIZE, EMPTY_PAGINATION } from '@/utils/pagination'
import { toPositiveInt } from '@/utils/query'
import { showToast } from '@/utils/toast'
import { assetMaintainerApi } from './utils/assetMaintainerApi'
import AssignMaintainerModal from './modals/AssignMaintainerModal'

const normalizeItems = (items = [], idKey = 'id', labelKey = 'name') =>
  (Array.isArray(items) ? items : []).map((item) => {
    const idValue = typeof idKey === 'function' ? idKey(item) : item?.[idKey]
    const labelValue = typeof labelKey === 'function' ? labelKey(item) : item?.[labelKey]

    return {
      id: idValue ?? item?.pk ?? item?.id,
      name: labelValue ?? item?.name ?? item?.company_name ?? '',
    }
  })

const formatEmployeeLabel = (employee) => {
  if (!employee) return ''

  const name = String(employee.employee_full_name || '').trim()
  const employeeId = String(employee.employee_id || '').trim()

  return `${name} - (${employeeId})`
}

const AssetMaintainerPage = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const initialPageRef = useRef(toPositiveInt(searchParams.get('page'), 1))
  const initialPageSizeRef = useRef(toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE))

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-maintainer', [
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
  const [company, setCompany] = useState(searchParams.get('company') || '')
  const [category, setCategory] = useState(searchParams.get('category_id') || '')
  const [subCategory, setSubCategory] = useState(searchParams.get('sub_category_id') || '')
  const [rows, setRows] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [pageSize, setPageSize] = useState(initialPageSizeRef.current)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)
  const [selected, setSelected] = useState(null)
  const [deleteError, setDeleteError] = useTimedState('')
  const [deleting, setDeleting] = useState(false)
  const [historyData, setHistoryData] = useState(null)
  const [searchText, setSearchText] = useState(searchParams.get('search') || '')
  const [historyError, setHistoryError] = useTimedState('')
  const [historyItem, setHistoryItem] = useState(null)
  const [historyLoading, setHistoryLoading] = useState(false)

  const historyModal = useModal()
  const deleteModal = useModal()
  const recordHistory = useModal()
  const assignModal = useModal()

  const [assignModalCategories, setAssignModalCategories] = useState([])
  const [assignModalSubCategories, setAssignModalSubCategories] = useState([])
  const [employees, setEmployees] = useState([])
  const [assigning, setAssigning] = useState(false)
  const [assignError, setAssignError] = useTimedState('')

  const companyOptions = useOpt(companies, 'id', 'name')
  const categoryOptions = useOpt(categories, 'id', 'name')
  const subCategoryOptions = useOpt(subCategories, 'id', 'name')
  const employeeOptions = useOpt(employees, 'id', 'name')
  const modalCategoryOptions = useOpt(assignModalCategories, 'id', 'name')
  const modalSubCategoryOptions = useOpt(assignModalSubCategories, 'id', 'name')

  const companyName = useMemo(() => companies.find((item) => String(item.id) === String(company))?.name ?? '', [companies, company])

  const updateQuery = useCallback(
    (page, size, filters) => {
      patchUrl({
        page: String(page),
        page_size: String(size),
        company: filters.company || '',
        category_id: filters.category || '',
        sub_category_id: filters.subCategory || '',
      })
    },
    [patchUrl],
  )

  const loadUtils = useCallback(async (companyId = null, categoryId = null) => {
    if (!companyId) {
      setCategories([])
      setSubCategories([])
      setEmployees([])
      return
    }

    try {
      const utils = await assetMaintainerApi.getUtils(companyId, categoryId)
      setCategories(normalizeItems(utils?.categories, 'pk', 'name'))
      setSubCategories(normalizeItems(utils?.sub_categories, 'pk', 'name'))
      setEmployees(normalizeItems(utils?.employees, 'employee_id', formatEmployeeLabel))
    } catch (err) {
      setCategories([])
      setSubCategories([])
      setEmployees([])
      showToast(err.message || 'Failed to load maintainer options.', 'danger')
    }
  }, [])

  const fetchRows = useCallback(
    async (companyId, page, size, filters = {}) => {
      if (!companyId || !filters.category || !filters.subCategory) {
        setRows([])
        setPagination(EMPTY_PAGINATION)
        setTableLoading(false)
        return
      }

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
          const initialFilters = {
            category: searchParams.get('category_id') || '',
            subCategory: searchParams.get('sub_category_id') || '',
            search: searchParams.get('search') || '',
          }
          await loadUtils(resolvedCompanyId, initialFilters.category)
          setCategory(initialFilters.category)
          setSubCategory(initialFilters.subCategory)
          setSearchText(initialFilters.search)

          if (resolvedCompanyId && initialFilters.category && initialFilters.subCategory) {
            await fetchRows(resolvedCompanyId, initialPageRef.current, initialPageSizeRef.current, initialFilters)
          }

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
      await fetchRows(value, 1, pageSize, {})
    },
    [fetchRows, loadUtils, pageSize],
  )

  const handleCategoryChange = useCallback(
    async (value) => {
      setCategory(value)
      setSubCategory('')
      await loadUtils(company, value)
      await fetchRows(company, 1, pageSize, { category: value })
    },
    [company, fetchRows, loadUtils, pageSize],
  )

  const handleSubCategoryChange = useCallback(
    async (value) => {
      setSubCategory(value)
      await fetchRows(company, 1, pageSize, { category, subCategory: value })
    },
    [category, company, fetchRows, pageSize],
  )

  const handleResetFilter = useCallback(async () => {
    setCategory('')
    setSubCategory('')
    setSearchText('')
    await loadUtils(company, '')
    await fetchRows(company, 1, pageSize, {})
  }, [company, fetchRows, loadUtils, pageSize])

  const handleSearchClear = useCallback(() => {
    setSearchText('')
    fetchRows(company, 1, pageSize, { category, subCategory, search: '' })
  }, [category, company, fetchRows, pageSize, subCategory])

  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        fetchRows(company, 1, pageSize, { category, subCategory, search: searchText })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, company, category, subCategory, pageSize, fetchRows, searchParams])

  const canResetFilter = Boolean(String(category || '').trim() || String(subCategory || '').trim())

  const handleDeleteConfirm = useCallback(async () => {
    if (!selected?.id) return

    setDeleting(true)
    setDeleteError('')
    try {
      await assetMaintainerApi.delete(selected.id)
      deleteModal.hide()
      showToast('Asset maintainer deleted successfully.', 'success')
      await fetchRows(company, pagination.currentPage || 1, pageSize, { category, subCategory })
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete asset maintainer.')
    } finally {
      setDeleting(false)
    }
  }, [category, company, deleteModal, fetchRows, pagination.currentPage, pageSize, selected, setDeleteError, subCategory])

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

  const handleAssignModalCompanyChange = useCallback(async (value) => {
    setAssignModalSubCategories([])
    try {
      const utils = await assetMaintainerApi.getUtils(value)
      setAssignModalCategories(normalizeItems(utils?.categories, 'pk', 'name'))
      setEmployees(normalizeItems(utils?.employees, 'employee_id', formatEmployeeLabel))
    } catch (err) {
      setAssignModalCategories([])
      setEmployees([])
      showToast(err.message || 'Failed to load categories.', 'danger')
    }
  }, [])

  const handleAssignModalCategoryChange = useCallback(async (companyId, categoryId) => {
    try {
      const utils = await assetMaintainerApi.getUtils(companyId, categoryId)
      setAssignModalSubCategories(normalizeItems(utils?.sub_categories, 'pk', 'name'))
      setEmployees(normalizeItems(utils?.employees, 'employee_id', formatEmployeeLabel))
    } catch (err) {
      setAssignModalSubCategories([])
      setEmployees([])
      showToast(err.message || 'Failed to load sub-categories and employees.', 'danger')
    }
  }, [])

  const handleOpenAssignModal = useCallback(() => {
    setAssignModalCategories([])
    setAssignModalSubCategories([])
    setEmployees([])
    setAssignError('')
    assignModal.show()
    if (company) {
      handleAssignModalCompanyChange(company)
      if (category) {
        handleAssignModalCategoryChange(company, category)
      }
    }
  }, [assignModal, company, category, handleAssignModalCompanyChange, handleAssignModalCategoryChange, setAssignError])

  const handleAssignMaintainer = useCallback(
    async (data) => {
      setAssigning(true)
      setAssignError('')
      try {
        const result = await assetMaintainerApi.create({
          sub_category: data.sub_category,
          employee_id: data.employee_id,
        })
        const createdId = result?.id
        assignModal.hide()
        
        if (createdId) {
          router.push(`/asset-management/asset-maintainer/${createdId}?company=${company}&category_id=${category}&sub_category_id=${subCategory}`)
          return
        }

        showToast('Asset maintainer assigned successfully.', 'success')
        await fetchRows(company, pagination.currentPage || 1, pageSize, { category, subCategory })
      } catch (err) {
        setAssignError(err.message || 'Failed to assign maintainer.')
      } finally {
        setAssigning(false)
      }
    },
    [assignModal, category, company, fetchRows, pageSize, pagination.currentPage, router, setAssignError, subCategory],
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
        {!(company && category && subCategory) && (
          <div className="alert alert-info">
            <p><strong>Note:</strong> To view the list of maintainers, please select a <strong>Company</strong>, <strong>Category</strong>, and <strong>Sub Category</strong>.</p>
          </div>
        )}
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
          onResetFilter={handleResetFilter}
          canResetFilter={canResetFilter}
          canCreate={can.create}
          canAuditViewModel={can.auditViewModel}
          onAssignMaintainer={handleOpenAssignModal}
          onOpenHistory={openModelHistory}
          disabled={tableLoading}
        />

        <AssetMaintainerTable
          rows={rows}
          loading={tableLoading}
          pagination={pagination}
          pageSize={pageSize}
          company={company}
          category={category}
          subCategory={subCategory}
          permissions={can}
          onView={(row) =>
            router.push(`/asset-management/asset-maintainer/${row.id}?company=${company}&category_id=${category}&sub_category_id=${subCategory}`)
          }
          onHistory={openHistory}
          onDelete={(row) => {
            setSelected(row)
            setDeleteError('')
            deleteModal.show()
          }}
          onPageChange={(nextPage) => fetchRows(company, nextPage, pageSize, { category, subCategory, search: searchText })}
          onPageSizeChange={setPageSize}
          searchText={searchText}
          onSearchChange={setSearchText}
          onClearSearch={handleSearchClear}
          companyName={companyName}
          deleteModalShow={deleteModal.open}
          deleteModalHide={deleteModal.hide}
          deleteLoading={deleting}
          deleteError={deleteError}
          onDeleteConfirm={handleDeleteConfirm}
          selectedItem={selected}
          historyModalShow={historyModal.open}
          historyModalHide={historyModal.hide}
          historyData={historyData}
          recordHistoryShow={recordHistory.open}
          recordHistoryHide={recordHistory.hide}
        />

        <AssignMaintainerModal
          show={assignModal.open}
          onHide={assignModal.hide}
          title="Assign Maintainer to Sub Category"
          company={company}
          initialCategory={category}
          initialSubCategory={subCategory}
          companyOptions={companyOptions}
          companyName={companyName}
          categoryOptions={modalCategoryOptions}
          subCategoryOptions={modalSubCategoryOptions}
          employeeOptions={employeeOptions}
          loading={assigning}
          error={assignError}
          onCompanyChange={handleAssignModalCompanyChange}
          onCategoryChange={handleAssignModalCategoryChange}
          onSubCategoryChange={() => {}}
          onAssign={handleAssignMaintainer}
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetMaintainerPage
