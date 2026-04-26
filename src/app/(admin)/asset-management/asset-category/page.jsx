'use client'

import PageTitle from '@/components/PageTitle'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { Badge, Button, Card, CardBody, CardHeader, Col, Row, Alert, Form, InputGroup } from 'react-bootstrap'
import { useState, useEffect, useCallback, useMemo, useRef } from 'react'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'

import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import AssetCategoryModal from './modals/AssetCategoryModal'
import AssetCategoryFieldRequirementsModal from './modals/AssetCategoryFieldRequirementsModal'
import AssetCategoryFieldPermissionsModal from './modals/AssetCategoryFieldPermissionsModal'

import AssetCategoryFilters from './components/AssetCategoryFilters'
import AssetCategoryTableSection from './components/AssetCategoryTableSection'

import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { assetCategoryApi } from './utils/assetCategoryApi'

// ─── Helpers ──────────────────────────────────────────────────────────────────
const toOpt = (arr, valFn, labelFn) => arr.map((item) => ({ value: String(valFn(item)), label: String(labelFn(item)) }))

const SEARCH_KEYS = ['name', 'code_prefix']
const DEFAULT_PAGE_SIZE = 20
const EMPTY_PAGINATION = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 }
const toPositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

// ─────────────────────────────────────────────────────────────────────────────
const AssetCategoryPage = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const initialPageRef = useRef(toPositiveInt(searchParams.get('page'), 1))
  const initialPageSizeRef = useRef(toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE))
  // ── Permissions ───────────────────────────────────────────────────────────
  const {
    loading: permissionsLoading,
    hasPermission,
    isSuperUser,
  } = usePagePermissions('asset-category', ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'])

  const [requirementsCategory, setRequirementsCategory] = useState(null)

  const can = useMemo(
    () => ({
      create: hasPermission('create'),
      update: hasPermission('update'),
      delete: hasPermission('delete'),
      auditView: hasPermission('audit-view'),
      auditViewModel: hasPermission('audit-view-model'),
    }),
    [hasPermission],
  ) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Alert ─────────────────────────────────────────────────────────────────
  const [alert, setAlert] = useState({ show: false, message: '', type: '' })
  const showAlert = useCallback((message, type) => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setAlert({ show: true, message, type })
    setTimeout(() => setAlert((a) => ({ ...a, show: false })), 5000)
  }, [])

  const updateQuery = useCallback(
    (page, size, search, compId) => {
      const params = new URLSearchParams(window.location.search)
      params.set('page', String(page))
      params.set('page_size', String(size))
      if (compId) params.set('company', String(compId))
      else params.delete('company')

      if (search) params.set('search', search)
      else params.delete('search')

      router.replace(`${pathname}?${params.toString()}`, { scroll: false })
    },
    [pathname, router],
  )

  // ── Utils data ────────────────────────────────────────────────────────────
  const [companies, setCompanies] = useState([])
  const [depreciationMethods, setDepreciationMethods] = useState({})
  const [assetFieldChoices, setAssetFieldChoices] = useState({})
  const [requirementLevels, setRequirementLevels] = useState({})

  // ── Company (mandatory selector) ──────────────────────────────────────────
  const [company, setCompany] = useState('')

  // ── Search ────────────────────────────────────────────────────────────────
  const [searchText, setSearchText] = useState(searchParams.get('search') || '')
  const searchTimerRef = useRef(null)
  const activeBackendSearch = useRef('')
  const categoriesRef = useRef([])

  // ── Pagination ────────────────────────────────────────────────────────────
  const [pageSize, setPageSize] = useState(initialPageSizeRef.current)
  const pageSizeRef = useRef(initialPageSizeRef.current)

  // ── Table ─────────────────────────────────────────────────────────────────
  const [categories, setCategories] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)

  useEffect(() => {
    categoriesRef.current = categories
  }, [categories])

  const displayCategories = useMemo(() => {
    if (!searchText) return categories
    const q = searchText.toLowerCase()
    const filtered = categories.filter((row) =>
      SEARCH_KEYS.some((k) =>
        String(row[k] ?? '')
          .toLowerCase()
          .includes(q),
      ),
    )
    return filtered.length > 0 ? filtered : categories
  }, [categories, searchText])

  const handleUpdateFieldRequirement = useCallback(
    async (requirementId, data) => {
      await assetCategoryApi.updateFieldRequirement(requirementsCategory.id, requirementId, { requirement: data.requirement })
      setRequirementsList((prev) => prev.map((r) => (r.id === requirementId ? { ...r, ...data } : r)))
    },
    [requirementsCategory],
  )

  // ── Loading flags ─────────────────────────────────────────────────────────
  const [initLoading, setInitLoading] = useState(true)

  // ── Modals ────────────────────────────────────────────────────────────────
  const [selected, setSelected] = useState(null)
  const [modalMode, setModalMode] = useState('view')
  const [modalError, setModalError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const categoryModal = useModal()
  const deleteModal = useModal()
  const historyModal = useModal()
  const recordHistory = useModal()
  const fieldRequirementsModal = useModal()
  const fieldPermissionsModal = useModal()

  // ── Field Requirements State ──────────────────────────────────────────────
  const [requirementsFields, setRequirementsFields] = useState([])
  const [requirementsList, setRequirementsList] = useState([])
  const [requirementsLoading, setRequirementsLoading] = useState(false)
  const [requirementsError, setRequirementsError] = useState('')

  // ── Tab title ─────────────────────────────────────────────────────────────
  const companyName = useMemo(() => companies.find((c) => c.id === company)?.company_name ?? '', [companies, company])
  useEffect(() => {
    document.title = companyName ? `Asset Categories - ${companyName} - NEXORA` : 'Asset Categories - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  // ── Fetch categories ──────────────────────────────────────────────────────
  const fetchCategories = useCallback(
    async (companyId, page, size, search) => {
      if (!companyId) return
      setTableLoading(true)
      try {
        const data = await assetCategoryApi.get(companyId, size, page, search || undefined)
        const resolvedPage = data.current_page ?? 1
        setCategories(data.results || [])
        setPagination({
          currentPage: resolvedPage,
          totalPage: data.total_pages ?? 1,
          previousPage: data.previous,
          nextPage: data.next,
          totalRecords: data.count ?? 0,
        })
        updateQuery(resolvedPage, size, search, companyId)
      } catch (err) {
        showAlert(err.message || 'Failed to fetch asset categories.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    [showAlert, updateQuery],
  )

  // ── Load depreciation methods and field choices for a company ──────────────
  const loadDepreciationMethods = useCallback(async (companyId) => {
    try {
      const data = await assetCategoryApi.getUtils(companyId)
      setDepreciationMethods(data.asset_depreciation_method || {})
      setAssetFieldChoices(data.asset_field_choices || {})
      setRequirementLevels(data.asset_field_requirement_level || {})
    } catch {
      // non-fatal — fallback map used in modal
    }
  }, [])

  // ── Bootstrap: load companies, auto-select first ──────────────────────────
  useEffect(() => {
    ;(async () => {
      try {
        const data = await assetCategoryApi.getUtils(null)
        const list = data.companies || []
        setCompanies(list)
        if (list.length > 0) {
          // URL as source of truth
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          let targetCompanyId = urlCompanyId
          
          if (!targetCompanyId || !list.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = list[0].id.toString()
          }

          setCompany(targetCompanyId)
          await loadDepreciationMethods(targetCompanyId)

          const initialSearch = searchParams.get('search') || ''
          await fetchCategories(targetCompanyId, initialPageRef.current, initialPageSizeRef.current, initialSearch)

          // Sync URL if needed
          if (!urlCompanyId) {
            const params = new URLSearchParams(searchParams.toString())
            params.set('company', targetCompanyId)
            router.replace(`${pathname}?${params.toString()}`)
          }
        }
      } catch (err) {
        showAlert(err.message || 'Failed to load companies.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Debounced backend search fallback ─────────────────────────────────────
  useEffect(() => {
    clearTimeout(searchTimerRef.current)

    if (!searchText) {
      if (activeBackendSearch.current !== '') {
        activeBackendSearch.current = ''
        fetchCategories(company, 1, pageSizeRef.current, '')
      }
      return
    }

    const q = searchText.toLowerCase()
    const clientHasMatch = categoriesRef.current.some((row) =>
      SEARCH_KEYS.some((k) =>
        String(row[k] ?? '')
          .toLowerCase()
          .includes(q),
      ),
    )

    if (clientHasMatch) return

    searchTimerRef.current = setTimeout(() => {
      activeBackendSearch.current = searchText
      fetchCategories(company, 1, pageSizeRef.current, searchText)
    }, 500)

    return () => clearTimeout(searchTimerRef.current)
  }, [searchText, fetchCategories, company]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setSearchText('')
      setCategories([])
      setPagination(EMPTY_PAGINATION)
      activeBackendSearch.current = ''
      await loadDepreciationMethods(id)
      await fetchCategories(id, 1, pageSizeRef.current, '')
    },
    [loadDepreciationMethods, fetchCategories],
  )

  const handlePageSizeChange = useCallback(
    (size) => {
      setPageSize(size)
      pageSizeRef.current = size
      activeBackendSearch.current = ''
      setSearchText('')
      fetchCategories(company, 1, size, '')
    },
    [company, fetchCategories],
  )

  const handleDeleteConfirm = useCallback(async () => {
    setDeleting(true)
    setDeleteError('')
    try {
      await assetCategoryApi.delete(selected.id)
      showAlert('Asset category deleted successfully.', 'success')
      deleteModal.hide()
      setSelected(null)
      fetchCategories(company, pagination.currentPage, pageSizeRef.current, activeBackendSearch.current)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete asset category.')
    } finally {
      setDeleting(false)
    }
  }, [selected, company, pagination.currentPage, deleteModal, fetchCategories, showAlert])

  // ── Field Requirements Handlers ───────────────────────────────────────────
  const openRequirementsModal = useCallback(
    async (category, { loadExisting = true } = {}) => {
      setRequirementsCategory(category)
      setRequirementsLoading(true)
      setRequirementsError('')
      try {
        let fieldChoices = assetFieldChoices

        if (Object.keys(assetFieldChoices).length === 0) {
          const data = await assetCategoryApi.getUtils(company)
          fieldChoices = data.asset_field_choices || {}
          setAssetFieldChoices(fieldChoices)
          setRequirementLevels(data.asset_field_requirement_level || {})
        }

        if (loadExisting) {
          const details = await assetCategoryApi.getById(category.id)
          const requirementsList = Array.isArray(details?.asset_field_requirements) ? details.asset_field_requirements : []
          setRequirementsList(requirementsList)
        } else {
          setRequirementsList([])
        }

        // Convert assetFieldChoices dict to array for dropdown
        const fieldsArray = Object.entries(fieldChoices || {}).map(([key, label]) => ({
          value: key,
          label: label,
        }))
        setRequirementsFields(fieldsArray)
      } catch (err) {
        console.error('Error loading field requirements:', err)
        if (loadExisting) {
          setRequirementsError(err.message || 'Failed to load field requirements.')
        } else {
          setRequirementsList([])
        }
      } finally {
        setRequirementsLoading(false)
      }
      fieldRequirementsModal.show()
    },
    [fieldRequirementsModal, assetFieldChoices, company],
  )

  const handleSave = useCallback(
    async (data) => {
      setSubmitting(true)
      setModalError('')
      try {
        if (modalMode === 'create') {
          const newCategory = await assetCategoryApi.create(data)
          categoryModal.hide()
          setSelected(null)
          router.push(`/asset-management/asset-category/${newCategory.id}?company=${company}`)
          return
        } else {
          await assetCategoryApi.update(selected.id, data)
          showAlert('Asset category updated successfully.', 'success')
          categoryModal.hide()
          setSelected(null)
        }
        fetchCategories(company, pagination.currentPage, pageSizeRef.current, activeBackendSearch.current)
      } catch (err) {
        setModalError(err.message || 'Failed to save asset category.')
      } finally {
        setSubmitting(false)
      }
    },
    [modalMode, selected, company, pagination.currentPage, categoryModal, fetchCategories, showAlert, router],
  )

  const openModal = useCallback(
    (mode, item = null) => {
      setModalMode(mode)
      setSelected(item)
      setModalError('')
      categoryModal.show()
    },
    [categoryModal],
  )

  const handleAddFieldRequirement = useCallback(
    async (data) => {
      const payload = {
        company_id: company,
        sub_category_id: null,
        field_name: data.field_name,
        requirement: data.requirement,
      }
      const result = await assetCategoryApi.setFieldRequirement(requirementsCategory.id, payload)
      setRequirementsList((prev) => [...prev, result])
      return result
    },
    [company, requirementsCategory],
  )

  const handleDeleteFieldRequirement = useCallback(
    async (requirementId) => {
      await assetCategoryApi.deleteFieldRequirement(requirementsCategory.id, requirementId)
      setRequirementsList((prev) => prev.filter((r) => r.id !== requirementId))
    },
    [requirementsCategory],
  )

  const handleGetFieldRequirementHistory = useCallback(
    async (requirementId) => {
      return assetCategoryApi.getFieldRequirementHistory(requirementsCategory.id, requirementId)
    },
    [requirementsCategory],
  )

  // ── Options ───────────────────────────────────────────────────────────────
  const companyOptions = useMemo(
    () =>
      toOpt(
        companies,
        (c) => c.id,
        (c) => c.company_name,
      ),
    [companies],
  )

  // ── Columns ───────────────────────────────────────────────────────────────
  const columns = useMemo(
    () => [
      {
        key: 'code_prefix',
        label: 'Code',
        render: (val) => (
          <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">
            {val ?? '—'}
          </Badge>
        ),
      },
      {
        key: 'name',
        label: 'Name',
        render: (value) => <span className="entity-name-link fw-medium text-dark">{value ?? '—'}</span>,
      },
      {
        key: 'depreciation_method',
        label: 'Depreciation Method',
        render: (val) => <span>{depreciationMethods[val] ?? val ?? '—'}</span>,
      },
      {
        key: 'sub_category_counts',
        label: 'Sub Categories Count',
        render: (val, row) => {
          const count = Number(val ?? 0)
          const isClickable = count > 0

          return (
            <span
              className={isClickable ? 'text-primary fw-medium' : 'text-dark fw-medium'}
              style={isClickable ? { cursor: 'pointer', textDecoration: 'underline' } : { cursor: 'default' }}
              onClick={(e) => {
                if (!isClickable) return
                e.stopPropagation()
                router.push(`/asset-management/asset-sub-category?page=1&page_size=20&company=${company}&category_id=${row.id}`)
              }}>
              {count}
            </span>
          )
        },
      },
      {
        key: 'asset_count',
        label: 'Assets Count',
        render: (val, row) => {
          const count = Number(val ?? 0)
          const isClickable = count > 0

          return (
            <span
              className={isClickable ? 'text-primary fw-medium' : 'text-dark fw-medium'}
              style={isClickable ? { cursor: 'pointer', textDecoration: 'underline' } : { cursor: 'default' }}
              onClick={(e) => {
                if (!isClickable) return
                e.stopPropagation()
                router.push(`/asset-management/asset?page=1&page_size=20&company=${company}&category_id=${row.id}`)
              }}>
              {count}
            </span>
          )
        },
      },
    ],
    [depreciationMethods, company, router],
  )

  // ── Actions ───────────────────────────────────────────────────────────────
  const actions = useMemo(
    () => [
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: can.delete,
        onClick: (c) => {
          setSelected(c)
          setDeleteError('')
          deleteModal.show()
        },
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can.auditView,
        onClick: (c) => {
          setSelected(c)
          recordHistory.show()
        },
      },
    ],
    [can, deleteModal, recordHistory],
  ) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Guard ─────────────────────────────────────────────────────────────────
  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent subName="Asset Management" title="Asset Categories" message={permissionsLoading ? 'Checking Permissions…' : 'Loading…'} />
    )
  }

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <PageAccessGuard featureName="asset-category" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Categories" />

        {alert.show && (
          <Row>
            <Col xl={12}>
              <Alert variant={alert.type} dismissible onClose={() => setAlert((a) => ({ ...a, show: false }))}>
                {alert.message}
              </Alert>
            </Col>
          </Row>
        )}

        <Row>
          <Col xl={12}>
            {/* ── Filters ─────────────────────────────────────── */}
            <AssetCategoryFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateCategory={() => openModal('create')}
              onOpenHistory={historyModal.show}
            />

            {/* ── Table ───────────────────────────────────────── */}
            <AssetCategoryTableSection
              data={displayCategories}
              columns={columns}
              actions={actions}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              onClearSearch={() => setSearchText('')}
              pageSize={pageSize}
              onPageSizeChange={handlePageSizeChange}
              onPageChange={(page) => fetchCategories(company, page, pageSizeRef.current, activeBackendSearch.current)}
              company={company}
              onRowClick={(row) => router.push(`/asset-management/asset-category/${row.id}?company=${company}`)}
              rowClassName={() => 'entity-list-row'}
            />
          </Col>
        </Row>

        {/* ── Modals ──────────────────────────────────────────── */}
        <AssetCategoryModal
          show={categoryModal.open}
          mode={modalMode}
          item={selected}
          onHide={() => {
            categoryModal.hide()
            setSelected(null)
            setModalError('')
          }}
          onSave={handleSave}
          submitting={submitting}
          error={modalError}
          depreciationMethods={depreciationMethods}
          company={company}
        />

        <AssetCategoryFieldRequirementsModal
          show={fieldRequirementsModal.open}
          category={requirementsCategory}
          onHide={() => {
            fieldRequirementsModal.hide()
            setRequirementsCategory(null)
          }}
          onAddRequirement={handleAddFieldRequirement}
          onUpdateRequirement={handleUpdateFieldRequirement}
          onDeleteRequirement={handleDeleteFieldRequirement}
          onGetRequirementHistory={handleGetFieldRequirementHistory}
          fields={requirementsFields}
          requirements={requirementsList}
          requirementLevels={requirementLevels}
          loading={requirementsLoading}
          error={requirementsError}
        />

        <AssetCategoryFieldPermissionsModal
          show={fieldPermissionsModal.open}
          category={requirementsCategory}
          onHide={() => {
            fieldPermissionsModal.hide()
            setRequirementsCategory(null)
          }}
          fields={requirementsFields}
          permissions={[]}
        />

        <DeleteConfirmModal
          show={deleteModal.open}
          onHide={() => {
            deleteModal.hide()
            setSelected(null)
            setDeleteError('')
          }}
          onConfirm={handleDeleteConfirm}
          title="Delete Asset Category"
          message="Are you sure you want to delete this asset category?"
          itemName={selected?.name}
          submitting={deleting}
          error={deleteError}
        />

        <HistoryViewModal show={historyModal.open} fetchData={assetCategoryApi.getHistory} onHide={historyModal.hide} />

        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => assetCategoryApi.getHistory(selected?.id)}
          onHide={() => {
            recordHistory.hide()
            setSelected(null)
          }}
          modelName="Asset Category"
        />

        <style jsx global>{`
          .entity-list-row:hover .entity-name-link {
            text-decoration: underline;
            text-decoration-thickness: 1px;
            text-underline-offset: 2px;
          }
        `}</style>
      </>
    </PageAccessGuard>
  )
}

export default AssetCategoryPage
