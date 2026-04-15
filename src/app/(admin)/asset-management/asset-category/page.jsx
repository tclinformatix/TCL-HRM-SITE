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

import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import AssetCategoryModal from './components/AssetCategoryModal'
import AssetCategoryFieldPermissionsModal from './components/AssetCategoryFieldPermissionsModal'

import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { assetCategoryApi } from '@/utils/assetManagementApi'
import { toast } from 'react-toastify'

// ─── Helpers ──────────────────────────────────────────────────────────────────
const toOpt = (arr, valFn, labelFn) => arr.map((i) => ({ value: valFn(i), label: labelFn(i) }))
const getCategoryId = (item) => item?.id || item?.asset_category_id || item?.pk || null

const SEARCH_KEYS = ['name', 'code_prefix']
const DEFAULT_PAGE_SIZE = 20
const EMPTY_PAGINATION = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 }

// ─────────────────────────────────────────────────────────────────────────────
const AssetCategoryPage = () => {
  // ── Permissions ───────────────────────────────────────────────────────────
  const {
    loading: permissionsLoading,
    hasPermission,
    isSuperUser,
  } = usePagePermissions('asset-category', ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'])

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

  const showToast = useCallback((message, type = 'info') => {
    const options = { position: 'top-right', autoClose: 3000 }
    if (type === 'success') {
      toast.success(message, options)
      return
    }
    if (type === 'danger' || type === 'error') {
      toast.error(message, options)
      return
    }
    if (type === 'warning') {
      toast.warning(message, options)
      return
    }
    toast.info(message, options)
  }, [])

  // ── Utils data ────────────────────────────────────────────────────────────
  const [companies, setCompanies] = useState([])
  const [depreciationMethods, setDepreciationMethods] = useState({})
  const [depreciationUtilsData, setDepreciationUtilsData] = useState({})

  // ── Company (mandatory selector) ──────────────────────────────────────────
  const [company, setCompany] = useState('')

  // ── Search ────────────────────────────────────────────────────────────────
  const [searchText, setSearchText] = useState('')
  const searchTimerRef = useRef(null)
  const activeBackendSearch = useRef('')
  const categoriesRef = useRef([])

  // ── Pagination ────────────────────────────────────────────────────────────
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const pageSizeRef = useRef(DEFAULT_PAGE_SIZE)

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

  // ── Loading flags ─────────────────────────────────────────────────────────
  const [initLoading, setInitLoading] = useState(true)

  // ── Modals ────────────────────────────────────────────────────────────────
  const [selected, setSelected] = useState(null)
  const [lastCreatedCategory, setLastCreatedCategory] = useState(null)
  const [modalMode, setModalMode] = useState('view')
  const [modalError, setModalError] = useState('')
  const [fieldPermissionsError, setFieldPermissionsError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const categoryModal = useModal()
  const deleteModal = useModal()
  const historyModal = useModal()
  const recordHistory = useModal()
  const fieldRequirementsModal = useModal()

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
        setCategories(data.results || [])
        setPagination({
          currentPage: data.current_page ?? 1,
          totalPage: data.total_pages ?? 1,
          previousPage: data.previous,
          nextPage: data.next,
          totalRecords: data.count ?? 0,
        })
      } catch (err) {
        showAlert(err.message || 'Failed to fetch asset categories.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    [showAlert],
  )

  // ── Load depreciation methods for a company ───────────────────────────────
  const loadDepreciationMethods = useCallback(async (companyId) => {
    try {
      const data = await assetCategoryApi.getUtils(companyId)
      setDepreciationUtilsData(data || {})
      setDepreciationMethods(data.asset_depreciation_method || {})
    } catch {
      // non-fatal — fallback map used in modal
      setDepreciationUtilsData({})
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
          setCompany(list[0].id)
          await loadDepreciationMethods(list[0].id)
          await fetchCategories(list[0].id, 1, DEFAULT_PAGE_SIZE, '')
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
      showToast('Asset category deleted successfully.', 'success')
      deleteModal.hide()
      setSelected(null)
      fetchCategories(company, pagination.currentPage, pageSizeRef.current, activeBackendSearch.current)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete asset category.')
      showToast(err.message || 'Failed to delete asset category.', 'danger')
    } finally {
      setDeleting(false)
    }
  }, [selected, company, pagination.currentPage, deleteModal, fetchCategories, showAlert, showToast])

  const handleSave = useCallback(
    async (data) => {
      setSubmitting(true)
      setModalError('')
      try {
        if (modalMode === 'create') {
          const createdCategory = await assetCategoryApi.create(data)
          showAlert('Asset category created successfully.', 'success')
          showToast('Asset category created successfully.', 'success')

          setLastCreatedCategory(createdCategory)
          setSelected(createdCategory)
          setFieldPermissionsError('')

          // Reset active search so newly created row is visible in table.
          activeBackendSearch.current = ''
          setSearchText('')
          await fetchCategories(company, 1, pageSizeRef.current, '')

          categoryModal.hide()
          fieldRequirementsModal.show()
          return
        } else {
          await assetCategoryApi.update(selected.id, data)
          showAlert('Asset category updated successfully.', 'success')
          showToast('Asset category updated successfully.', 'success')
        }
        categoryModal.hide()
        setSelected(null)
        fetchCategories(company, pagination.currentPage, pageSizeRef.current, activeBackendSearch.current)
      } catch (err) {
        setModalError(err.message || 'Failed to save asset category.')
        showToast(err.message || 'Failed to save asset category.', 'danger')
      } finally {
        setSubmitting(false)
      }
    },
    [modalMode, selected, company, pagination.currentPage, categoryModal, fetchCategories, showAlert, fieldRequirementsModal, showToast],
  )

  const openFieldRequirementsModal = useCallback(
    async (item = null) => {
      const source = item || selected || lastCreatedCategory
      const categoryId = getCategoryId(source)
      if (!categoryId) {
        showAlert('Create or select a category first.', 'warning')
        return
      }

      try {
        const details = await assetCategoryApi.getById(categoryId)
        setSelected(details)
        setFieldPermissionsError('')
        fieldRequirementsModal.show()
      } catch (err) {
        showAlert(err.message || 'Failed to load category details for field requirements.', 'danger')
      }
    },
    [selected, lastCreatedCategory, fieldRequirementsModal, showAlert],
  )

  const handleSaveFieldRequirements = useCallback(
    async (requirements) => {
      const categoryId = getCategoryId(selected)
      if (!categoryId) return false

      try {
        setSubmitting(true)
        setFieldPermissionsError('')
        const hadRequirementsBefore = Array.isArray(selected?.asset_field_requirements) && selected.asset_field_requirements.length > 0

        const details = await assetCategoryApi.getById(categoryId)

        const companyId = details.company || company
        await Promise.all(
          requirements.map((entry) =>
            assetCategoryApi.setFieldRequirement(categoryId, {
              company_id: companyId,
              sub_category_id: null,
              field_name: entry.field,
              requirement: entry.requirement_level || 'OPTIONAL',
            }),
          ),
        )

        const updatedDetails = await assetCategoryApi.getById(categoryId)

        if (
          requirements.length > 0 &&
          (!Array.isArray(updatedDetails?.asset_field_requirements) || updatedDetails.asset_field_requirements.length === 0)
        ) {
          throw new Error('Field requirements were not saved by backend through set API. Please verify backend field-requirement/set handler.')
        }

        setSelected(updatedDetails)
        setLastCreatedCategory(updatedDetails)

        if (hadRequirementsBefore) {
          showAlert('Field requirements saved successfully.', 'success')
          showToast('Field requirements saved successfully.', 'success')
        } else {
          showAlert('Asset field added successfully. Requirement level is now enabled.', 'success')
          showToast('Asset field added successfully.', 'success')
        }

        await fetchCategories(company, pagination.currentPage, pageSizeRef.current, activeBackendSearch.current)
        return true
      } catch (err) {
        setFieldPermissionsError(err.message || 'Failed to save field requirements.')
        showToast(err.message || 'Failed to save field requirements.', 'danger')
        return false
      } finally {
        setSubmitting(false)
      }
    },
    [selected, company, pagination.currentPage, fetchCategories, showAlert, showToast],
  )

  const handleUpdateFieldRequirement = useCallback(
    async (entry) => {
      const categoryId = getCategoryId(selected)
      if (!categoryId || !entry?.id) return false

      try {
        setSubmitting(true)
        setFieldPermissionsError('')

        await assetCategoryApi.updateFieldRequirement(categoryId, entry.id, {
          field_name: entry.field,
          requirement: entry.requirement_level || 'OPTIONAL',
        })

        const updatedDetails = await assetCategoryApi.getById(categoryId)
        setSelected(updatedDetails)
        setLastCreatedCategory(updatedDetails)

        showToast('Requirement level updated successfully.', 'success')

        await fetchCategories(company, pagination.currentPage, pageSizeRef.current, activeBackendSearch.current)
        return true
      } catch (err) {
        const message = err.message || 'Failed to update requirement level.'
        setFieldPermissionsError(message)
        showToast(message, 'danger')
        return false
      } finally {
        setSubmitting(false)
      }
    },
    [selected, company, pagination.currentPage, fetchCategories, showToast],
  )

  const handleDeleteFieldRequirement = useCallback(
    async (fieldRequirementId) => {
      const categoryId = getCategoryId(selected)
      if (!categoryId || !fieldRequirementId) return false

      try {
        setSubmitting(true)
        setFieldPermissionsError('')

        const result = await assetCategoryApi.deleteFieldRequirement(categoryId, fieldRequirementId)
        const updatedDetails = await assetCategoryApi.getById(categoryId)

        setSelected(updatedDetails)
        setLastCreatedCategory(updatedDetails)

        const successMessage = result?.message || 'Field requirement removed successfully.'
        showAlert(successMessage, 'success')
        showToast(successMessage, 'success')

        await fetchCategories(company, pagination.currentPage, pageSizeRef.current, activeBackendSearch.current)
        return true
      } catch (err) {
        const message = err.message || 'Failed to remove field requirement.'
        setFieldPermissionsError(message)
        showToast(message, 'danger')
        return false
      } finally {
        setSubmitting(false)
      }
    },
    [selected, company, pagination.currentPage, fetchCategories, showAlert, showToast],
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
      { key: 'name', label: 'Name' },
      {
        key: 'depreciation_method',
        label: 'Depreciation Method',
        render: (val) => <span>{depreciationMethods[val] ?? val ?? '—'}</span>,
      },
    ],
    [depreciationMethods],
  )

  // ── Actions ───────────────────────────────────────────────────────────────
  const actions = useMemo(
    () => [
      { key: 'view', label: 'View', icon: 'solar:eye-broken', variant: 'soft-info', visible: true, onClick: (c) => openModal('view', c) },
      { key: 'edit', label: 'Edit', icon: 'solar:pen-2-broken', variant: 'soft-warning', visible: can.update, onClick: (c) => openModal('edit', c) },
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
      {
        key: 'field-requirements',
        label: 'Set Field Requirements',
        icon: 'solar:settings-broken',
        variant: 'soft-primary',
        visible: can.create || can.update,
        onClick: (c) => openFieldRequirementsModal(c),
      },
    ],
    [can, deleteModal, recordHistory, openFieldRequirementsModal, openModal],
  )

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
            {/* ── Company selector ────────────────────────── */}
            <Card className="mb-3">
              <CardBody className="py-2">
                <Row className="align-items-end g-2">
                  <Col xs={12} sm={6} md={4}>
                    <UniversalSearchableDropdown
                      className="w-100"
                      label="Company"
                      required
                      options={companyOptions}
                      value={company}
                      onChange={(e) => handleCompanyChange(e.target.value)}
                      placeholder="Select company…"
                      showIcon={false}
                    />
                  </Col>
                  <Col className="d-flex justify-content-end gap-2 pb-1">
                    {can.create && (
                      <Button variant="primary" size="sm" onClick={() => openModal('create')} disabled={!company}>
                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Create Category
                      </Button>
                    )}
                    {can.auditViewModel && (
                      <Button variant="secondary" size="sm" onClick={historyModal.show}>
                        <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
                      </Button>
                    )}
                  </Col>
                </Row>
              </CardBody>
            </Card>

            {/* ── Table ───────────────────────────────────── */}
            <Card>
              <CardHeader className="py-2 border-bottom">
                <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                  <small className="text-muted">
                    {company && !tableLoading && (
                      <>
                        Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                        <span className="fw-semibold text-dark">{pagination.totalPage}</span> —{' '}
                        <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record
                        {pagination.totalRecords !== 1 ? 's' : ''}
                      </>
                    )}
                  </small>
                  <div style={{ maxWidth: 280, width: '100%' }}>
                    <InputGroup>
                      <InputGroup.Text className="bg-light border-end-0">
                        <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                      </InputGroup.Text>
                      <Form.Control
                        className="border-start-0 bg-light"
                        placeholder="Name, code…"
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                        disabled={!company}
                      />
                      {searchText && (
                        <Button variant="outline-secondary" onClick={() => setSearchText('')}>
                          <IconifyIcon icon="solar:close-circle-broken" />
                        </Button>
                      )}
                    </InputGroup>
                  </div>
                </div>
              </CardHeader>
              <CardBody className="p-3">
                <TableView
                  data={displayCategories}
                  columns={columns}
                  actions={actions}
                  loading={tableLoading}
                  emptyText={!company ? 'Select a company to load asset categories.' : 'No asset categories found. Create the first one.'}
                  srStartsFrom={(pagination.currentPage - 1) * pageSize}
                  onRowClick={(row) => openModal('view', row)}
                />

                {company && !tableLoading && (
                  <div className="mt-3">
                    <PaginationBar
                      info={pagination}
                      onPage={(page) => fetchCategories(company, page, pageSizeRef.current, activeBackendSearch.current)}
                      pageSize={pageSize}
                      onPageSizeChange={handlePageSizeChange}
                    />
                  </div>
                )}
              </CardBody>
            </Card>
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

        <AssetCategoryFieldPermissionsModal
          show={fieldRequirementsModal.open}
          onHide={() => {
            fieldRequirementsModal.hide()
            setFieldPermissionsError('')
          }}
          onSave={handleSaveFieldRequirements}
          onDelete={handleDeleteFieldRequirement}
          onUpdateRequirement={handleUpdateFieldRequirement}
          submitting={submitting}
          error={fieldPermissionsError}
          category={selected || lastCreatedCategory}
          fieldChoices={depreciationUtilsData?.asset_field_choices || {}}
          requirementLevels={depreciationUtilsData?.asset_field_requirement_level || {}}
          initialRequirements={(selected || lastCreatedCategory)?.asset_field_requirements || []}
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetCategoryPage
