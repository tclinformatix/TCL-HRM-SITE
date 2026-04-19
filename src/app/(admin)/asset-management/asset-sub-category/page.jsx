'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Badge, Col, Row } from 'react-bootstrap'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'

import AssetSubCategoryFilters from './components/AssetSubCategoryFilters'
import AssetSubCategoryTableSection from './components/AssetSubCategoryTableSection'
import AssetSubCategoryFieldRequirementsModal from './modals/AssetSubCategoryFieldRequirementsModal'
import AssetSubCategoryModal from './modals/AssetSubCategoryModal'
import { assetSubCategoryApi } from './utils/assetSubCategoryApi'

const SEARCH_KEYS = ['name', 'code_prefix']
const DEFAULT_PAGE_SIZE = 20
const EMPTY_PAGINATION = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 }

const toOpt = (arr, valFn, labelFn) => arr.map((item) => ({ value: valFn(item), label: labelFn(item) }))

const AssetSubCategoryPage = () => {
  const [company, setCompany] = useState('')

  const [searchText, setSearchText] = useState('')
  const searchTimerRef = useRef(null)
  const activeBackendSearch = useRef('')
  const rowsRef = useRef([])

  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const pageSizeRef = useRef(DEFAULT_PAGE_SIZE)

  const [rows, setRows] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)

  const [selected, setSelected] = useState(null)
  const [modalMode, setModalMode] = useState('view')
  const [modalError, setModalError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const subCategoryModal = useModal()
  const deleteModal = useModal()
  const historyModal = useModal()
  const recordHistory = useModal()
  const fieldRequirementsModal = useModal()

  const [fieldChoices, setFieldChoices] = useState({})
  const [requirementLevels, setRequirementLevels] = useState({})
  const [requirementsSubCategory, setRequirementsSubCategory] = useState(null)
  const [requirementsFields, setRequirementsFields] = useState([])
  const [requirementsList, setRequirementsList] = useState([])
  const [inheritedRequirements, setInheritedRequirements] = useState([])
  const [requirementsLoading, setRequirementsLoading] = useState(false)
  const [requirementsError, setRequirementsError] = useState('')

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-sub-category', [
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
      update: hasPermission('update'),
      delete: hasPermission('delete'),
      auditView: hasPermission('audit-view'),
      auditViewModel: hasPermission('audit-view-model'),
    }),
    [hasPermission],
  )

  const [alert, setAlert] = useState({ show: false, message: '', type: '' })
  const showAlert = useCallback((message, type) => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setAlert({ show: true, message, type })
    setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 5000)
  }, [])

  const [companies, setCompanies] = useState([])
  const [categories, setCategories] = useState([])
  const categoryMap = useMemo(() => {
    const map = {}
    categories.forEach((c) => {
      map[c.id] = c.name
    })
    return map
  }, [categories])

  const parentCategoryForRequirements = useMemo(() => {
    const categoryId = requirementsSubCategory?.category
    if (!categoryId) return null

    return {
      id: categoryId,
      name: categoryMap[categoryId] || `#${categoryId}`,
    }
  }, [requirementsSubCategory?.category, categoryMap])

  useEffect(() => {
    rowsRef.current = rows
  }, [rows])

  const displayRows = useMemo(() => {
    if (!searchText) return rows
    const q = searchText.toLowerCase()
    const filtered = rows.filter((row) =>
      SEARCH_KEYS.some((key) =>
        String(row[key] ?? '')
          .toLowerCase()
          .includes(q),
      ),
    )
    return filtered.length > 0 ? filtered : rows
  }, [rows, searchText])

  const companyName = useMemo(() => companies.find((c) => c.id === company)?.company_name ?? '', [companies, company])
  useEffect(() => {
    document.title = companyName ? `Asset Sub Categories - ${companyName} - NEXORA` : 'Asset Sub Categories - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  const fetchSubCategories = useCallback(
    async (companyId, page, size, search) => {
      if (!companyId) return
      setTableLoading(true)
      try {
        const data = await assetSubCategoryApi.get(companyId, size, page, search || undefined)
        setRows(data.results || [])
        setPagination({
          currentPage: data.current_page ?? 1,
          totalPage: data.total_pages ?? 1,
          previousPage: data.previous,
          nextPage: data.next,
          totalRecords: data.count ?? 0,
        })
      } catch (err) {
        showAlert(err.message || 'Failed to fetch asset sub-categories.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    [showAlert],
  )

  const loadCategories = useCallback(
    async (companyId) => {
      if (!companyId) {
        setCategories([])
        return
      }
      try {
        const data = await assetSubCategoryApi.getUtils(companyId)
        setCategories(data.categories || [])
        setFieldChoices(data.asset_field_choices || {})
        setRequirementLevels(data.asset_field_requirement_level || {})
      } catch (err) {
        setCategories([])
        setFieldChoices({})
        setRequirementLevels({})
        showAlert(err.message || 'Failed to load asset categories.', 'danger')
      }
    },
    [showAlert],
  )

  const openRequirementsModal = useCallback(
    async (subCategory) => {
      setRequirementsSubCategory(subCategory)
      setRequirementsLoading(true)
      setRequirementsError('')

      try {
        let currentFieldChoices = fieldChoices
        let currentRequirementLevels = requirementLevels

        if (Object.keys(currentFieldChoices).length === 0) {
          const utilsData = await assetSubCategoryApi.getUtils(company)
          currentFieldChoices = utilsData.asset_field_choices || {}
          currentRequirementLevels = utilsData.asset_field_requirement_level || {}
          setFieldChoices(currentFieldChoices)
          setRequirementLevels(currentRequirementLevels)
          if (utilsData.categories) {
            setCategories(utilsData.categories)
          }
        }

        const details = await assetSubCategoryApi.getById(subCategory.id)
        setInheritedRequirements(Array.isArray(details?.inherited_field_requirements) ? details.inherited_field_requirements : [])
        setRequirementsList(Array.isArray(details?.asset_sub_category_field_requirements) ? details.asset_sub_category_field_requirements : [])

        const fieldsArray = Object.entries(currentFieldChoices || {}).map(([key, label]) => ({
          value: key,
          label,
        }))
        setRequirementsFields(fieldsArray)
      } catch (err) {
        setRequirementsError(err.message || 'Failed to load field requirements.')
        setInheritedRequirements([])
        setRequirementsList([])
      } finally {
        setRequirementsLoading(false)
      }

      fieldRequirementsModal.show()
    },
    [company, fieldChoices, requirementLevels, fieldRequirementsModal],
  )

  const handleAddFieldRequirement = useCallback(
    async (data) => {
      const payload = {
        field_name: data.field_name,
        requirement: data.requirement,
        company_id: company,
      }

      const result = await assetSubCategoryApi.setFieldRequirement(requirementsSubCategory.id, payload)
      setRequirementsList((prev) => {
        const existingIndex = prev.findIndex((item) => item.id === result.id)
        if (existingIndex >= 0) {
          const updated = [...prev]
          updated[existingIndex] = result
          return updated
        }
        return [...prev, result]
      })
      return result
    },
    [company, requirementsSubCategory],
  )

  const handleUpdateFieldRequirement = useCallback(
    async (requirementId, data) => {
      const updated = await assetSubCategoryApi.updateFieldRequirement(requirementsSubCategory.id, requirementId, {
        requirement: data.requirement,
      })

      setRequirementsList((prev) => prev.map((item) => (item.id === requirementId ? { ...item, ...updated } : item)))
      return updated
    },
    [requirementsSubCategory],
  )

  useEffect(() => {
    ;(async () => {
      try {
        const data = await assetSubCategoryApi.getUtils(null)
        const companyList = data.companies || []
        setCompanies(companyList)

        if (companyList.length > 0) {
          const firstCompanyId = companyList[0].id
          setCompany(firstCompanyId)
          await Promise.all([loadCategories(firstCompanyId), fetchSubCategories(firstCompanyId, 1, DEFAULT_PAGE_SIZE, '')])
        }
      } catch (err) {
        showAlert(err.message || 'Failed to load companies.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    clearTimeout(searchTimerRef.current)

    if (!searchText) {
      if (activeBackendSearch.current !== '') {
        activeBackendSearch.current = ''
        fetchSubCategories(company, 1, pageSizeRef.current, '')
      }
      return
    }

    const q = searchText.toLowerCase()
    const clientHasMatch = rowsRef.current.some((row) =>
      SEARCH_KEYS.some((key) =>
        String(row[key] ?? '')
          .toLowerCase()
          .includes(q),
      ),
    )

    if (clientHasMatch) return

    searchTimerRef.current = setTimeout(() => {
      activeBackendSearch.current = searchText
      fetchSubCategories(company, 1, pageSizeRef.current, searchText)
    }, 500)

    return () => clearTimeout(searchTimerRef.current)
  }, [searchText, fetchSubCategories, company])

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setSearchText('')
      setRows([])
      setPagination(EMPTY_PAGINATION)
      activeBackendSearch.current = ''
      await Promise.all([loadCategories(id), fetchSubCategories(id, 1, pageSizeRef.current, '')])
    },
    [fetchSubCategories, loadCategories],
  )

  const handlePageSizeChange = useCallback(
    (size) => {
      setPageSize(size)
      pageSizeRef.current = size
      activeBackendSearch.current = ''
      setSearchText('')
      fetchSubCategories(company, 1, size, '')
    },
    [company, fetchSubCategories],
  )

  const handleSave = useCallback(
    async (payload) => {
      setSubmitting(true)
      setModalError('')

      try {
        if (modalMode === 'create') {
          await assetSubCategoryApi.create({
            ...payload,
            company_id: company,
          })
          showAlert('Asset sub-category created successfully.', 'success')
        } else {
          if (Object.keys(payload).length === 0) {
            subCategoryModal.hide()
            return
          }
          await assetSubCategoryApi.update(selected.id, payload)
          showAlert('Asset sub-category updated successfully.', 'success')
        }

        subCategoryModal.hide()
        setSelected(null)
        fetchSubCategories(company, pagination.currentPage, pageSizeRef.current, activeBackendSearch.current)
      } catch (err) {
        setModalError(err.message || 'Failed to save asset sub-category.')
      } finally {
        setSubmitting(false)
      }
    },
    [modalMode, selected, company, pagination.currentPage, fetchSubCategories, showAlert, subCategoryModal],
  )

  const handleDeleteConfirm = useCallback(async () => {
    setDeleting(true)
    setDeleteError('')

    try {
      await assetSubCategoryApi.delete(selected.id)
      showAlert('Asset sub-category deleted successfully.', 'success')
      deleteModal.hide()
      setSelected(null)
      fetchSubCategories(company, pagination.currentPage, pageSizeRef.current, activeBackendSearch.current)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete asset sub-category.')
    } finally {
      setDeleting(false)
    }
  }, [selected, company, pagination.currentPage, deleteModal, fetchSubCategories, showAlert])

  const openModal = useCallback(
    (mode, item = null) => {
      setModalMode(mode)
      setSelected(item)
      setModalError('')
      subCategoryModal.show()
    },
    [subCategoryModal],
  )

  const companyOptions = useMemo(
    () =>
      toOpt(
        companies,
        (c) => c.id,
        (c) => c.company_name,
      ),
    [companies],
  )

  const columns = useMemo(
    () => [
      {
        key: 'code_prefix',
        label: 'Code',
        render: (val) => (
          <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">
            {val ?? '-'}
          </Badge>
        ),
      },
      { key: 'name', label: 'Name' },
      {
        key: 'category',
        label: 'Category',
        render: (value) => <span>{categoryMap[value] ?? `#${value}`}</span>,
      },
    ],
    [categoryMap],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-info',
        visible: true,
        onClick: (item) => openModal('view', item),
      },
      {
        key: 'requirements',
        label: 'Field Requirements',
        icon: 'solar:settings-minimalistic-broken',
        variant: 'soft-primary',
        visible: can.update,
        onClick: (item) => openRequirementsModal(item),
      },
      {
        key: 'edit',
        label: 'Edit Sub Category',
        icon: 'solar:pen-2-broken',
        variant: 'soft-warning',
        visible: can.update,
        onClick: (item) => openModal('edit', item),
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: can.delete,
        onClick: (item) => {
          setSelected(item)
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
        onClick: (item) => {
          setSelected(item)
          recordHistory.show()
        },
      },
    ],
    [can, deleteModal, openModal, openRequirementsModal, recordHistory],
  )

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Sub Categories"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-sub-category" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Sub Categories" />

        {alert.show && (
          <Row>
            <Col xl={12}>
              <Alert variant={alert.type} dismissible onClose={() => setAlert((prev) => ({ ...prev, show: false }))}>
                {alert.message}
              </Alert>
            </Col>
          </Row>
        )}

        <Row>
          <Col xl={12}>
            <AssetSubCategoryFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateSubCategory={() => openModal('create')}
              onOpenHistory={historyModal.show}
            />

            <AssetSubCategoryTableSection
              data={displayRows}
              columns={columns}
              actions={actions}
              pagination={pagination}
              tableLoading={tableLoading}
              searchText={searchText}
              onSearchChange={setSearchText}
              onClearSearch={() => setSearchText('')}
              pageSize={pageSize}
              onPageSizeChange={handlePageSizeChange}
              onPageChange={(page) => fetchSubCategories(company, page, pageSizeRef.current, activeBackendSearch.current)}
              company={company}
              onRowClick={(row) => openModal('view', row)}
            />
          </Col>
        </Row>

        <AssetSubCategoryModal
          show={subCategoryModal.open}
          mode={modalMode}
          item={selected}
          categories={categories}
          onHide={() => {
            subCategoryModal.hide()
            setSelected(null)
            setModalError('')
          }}
          onSave={handleSave}
          submitting={submitting}
          error={modalError}
        />

        <AssetSubCategoryFieldRequirementsModal
          show={fieldRequirementsModal.open}
          subCategory={requirementsSubCategory}
          parentCategory={parentCategoryForRequirements}
          onHide={() => {
            fieldRequirementsModal.hide()
            setRequirementsSubCategory(null)
            setRequirementsError('')
          }}
          onAddRequirement={handleAddFieldRequirement}
          onUpdateRequirement={handleUpdateFieldRequirement}
          fields={requirementsFields}
          requirementLevels={requirementLevels}
          inheritedRequirements={inheritedRequirements}
          requirements={requirementsList}
          loading={requirementsLoading}
          error={requirementsError}
        />

        <DeleteConfirmModal
          show={deleteModal.open}
          onHide={() => {
            deleteModal.hide()
            setSelected(null)
            setDeleteError('')
          }}
          onConfirm={handleDeleteConfirm}
          title="Delete Asset Sub Category"
          message="Are you sure you want to delete this asset sub-category?"
          itemName={selected?.name}
          submitting={deleting}
          error={deleteError}
        />

        <HistoryViewModal show={historyModal.open} fetchData={assetSubCategoryApi.getHistory} onHide={historyModal.hide} />

        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => assetSubCategoryApi.getHistory(selected?.id)}
          onHide={() => {
            recordHistory.hide()
            setSelected(null)
          }}
          modelName="Asset Sub Category"
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetSubCategoryPage
