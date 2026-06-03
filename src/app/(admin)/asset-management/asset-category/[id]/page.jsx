'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Badge, Button, Card, CardBody, CardHeader, Col, Form, Row, Spinner, Table } from 'react-bootstrap'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import AssetSubCategoryTableSection from '../../asset-sub-category/components/AssetSubCategoryTableSection'
import { assetSubCategoryApi } from '../../asset-sub-category/utils/assetSubCategoryApi'
import AssetTableSection from '../../asset/components/AssetTableSection'
import { assetApi } from '../../asset/utils/assetApi'
import { usePagePermissions } from '@/hooks/usePermissions'
import { assetCategoryApi } from '../utils/assetCategoryApi'
import { showToast } from '@/utils/toast'
import useUrlFilter from '@/hooks/useUrlFilter'
import useTimedState from '@/hooks/useTimedState'
import { usePathname } from 'next/navigation'

const EMPTY_EDIT_FORM = {
  name: '',
  description: '',
  default_is_depreciable: true,
  default_depreciation_method: 'STRAIGHT_LINE',
  default_useful_life_months: '',
  default_residual_percent: '',
  default_depreciation_rate: '',
  default_convention: 'FULL_MONTH',
}

const DEFAULT_LEVELS = {
  OPTIONAL: 'Optional',
  REQUIRED: 'Required',
  HIDDEN: 'Hidden',
}

const AssetCategoryDetailsPage = () => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const categoryId = params?.id
  const patchUrl = useUrlFilter()
  const pathname = usePathname()
  const parentCompanyId = searchParams?.get('company_id') || searchParams?.get('companyId')

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-category', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const { loading: fieldReqPermissionsLoading, hasPermission: hasFieldReqPermission } = usePagePermissions('asset-field-requirement', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
  ])

  const can = useMemo(
    () => ({
      update: hasPermission('update'),
      auditView: hasPermission('audit-view'),
    }),
    [hasPermission],
  )

  const fieldReqCan = useMemo(
    () => ({
      view: hasFieldReqPermission('view'),
      create: hasFieldReqPermission('create'),
      update: hasFieldReqPermission('update'),
      delete: hasFieldReqPermission('delete'),
      auditView: hasFieldReqPermission('audit-view'),
    }),
    [hasFieldReqPermission],
  )

  const [category, setCategory] = useState(null)
  const [depreciationMethods, setDepreciationMethods] = useState({})
  const [conventionChoices, setConventionChoices] = useState({})
  const [requirementLevels, setRequirementLevels] = useState({})
  const [requirementsFields, setRequirementsFields] = useState([])
  const [requirementsList, setRequirementsList] = useState([])

  const [pageLoading, setPageLoading] = useState(true)
  const [savingEdit, setSavingEdit] = useState(false)
  const [savingRequirementId, setSavingRequirementId] = useState(null)
  const [addingRequirement, setAddingRequirement] = useState(false)
  const [deletingRequirementId, setDeletingRequirementId] = useState(null)
  const [editMode, setEditMode] = useState(false)
  const [editForm, setEditForm] = useState(EMPTY_EDIT_FORM)
  const [newRequirement, setNewRequirement] = useState({ field_name: '', requirement: 'OPTIONAL' })
  const [error, setError] = useTimedState('')
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [itemToDelete, setItemToDelete] = useState(null)
  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [historyItem, setHistoryItem] = useState(null)

  const isRateRequired = editForm.default_depreciation_method === 'REDUCING_BALANCE' || editForm.default_depreciation_method === 'FIXED_PERCENTAGE'

  const [subCategoriesRows, setSubCategoriesRows] = useState([])
  const [subCategoriesPagination, setSubCategoriesPagination] = useState({
    currentPage: 1,
    totalPage: 1,
    previousPage: null,
    nextPage: null,
    totalRecords: 0,
  })
  const [subCategoriesTableLoading, setSubCategoriesTableLoading] = useState(false)
  const [subCategoriesSearchText, setSubCategoriesSearchText] = useState('')
  const [subCategoriesPageSize, setSubCategoriesPageSize] = useState(20)
  const subCategoriesSearchTimerRef = useRef(null)
  const activeSubCategoriesSearch = useRef('')
  const hasFetchedSubCategories = useRef(false)

  const fetchSubCategories = useCallback(
    async (page, size, search) => {
      const companyId = parentCompanyId || category?.company_id || category?.company?.id || category?.company || null
      if (!companyId || !categoryId) return
      setSubCategoriesTableLoading(true)
      try {
        const data = await assetCategoryApi.getSubCategoriesByCategory(companyId, categoryId, { pageSize: size, page: page, filters: { search } })
        const resolvedPage = data.current_page ?? 1
        setSubCategoriesRows(data.results || [])
        setSubCategoriesPagination({
          currentPage: resolvedPage,
          totalPage: data.total_pages ?? 1,
          previousPage: data.previous,
          nextPage: data.next,
          totalRecords: data.count ?? 0,
        })
      } catch (err) {
        showToast(err.message || 'Failed to fetch asset sub-categories.', 'danger')
      } finally {
        setSubCategoriesTableLoading(false)
      }
    },
    [categoryId, parentCompanyId, category],
  )

  useEffect(() => {
    const companyId = parentCompanyId || category?.company_id || category?.company?.id || category?.company || null
    if (category && companyId && !hasFetchedSubCategories.current) {
      hasFetchedSubCategories.current = true
      fetchSubCategories(1, subCategoriesPageSize, '')
    }
  }, [category, parentCompanyId, subCategoriesPageSize, fetchSubCategories])

  useEffect(() => {
    clearTimeout(subCategoriesSearchTimerRef.current)

    if (!category) return

    if (!subCategoriesSearchText) {
      if (activeSubCategoriesSearch.current !== '') {
        activeSubCategoriesSearch.current = ''
        fetchSubCategories(1, subCategoriesPageSize, '')
      }
      return
    }

    subCategoriesSearchTimerRef.current = setTimeout(() => {
      activeSubCategoriesSearch.current = subCategoriesSearchText
      fetchSubCategories(1, subCategoriesPageSize, subCategoriesSearchText)
    }, 500)

    return () => clearTimeout(subCategoriesSearchTimerRef.current)
  }, [subCategoriesSearchText, fetchSubCategories, subCategoriesPageSize, category])

  const [assetsRows, setAssetsRows] = useState([])
  const [assetsPagination, setAssetsPagination] = useState({ currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 })
  const [assetsTableLoading, setAssetsTableLoading] = useState(false)
  const [assetsPageSize, setAssetsPageSize] = useState(20)
  const [assetsSearchText, setAssetsSearchText] = useState('')
  const assetsSearchTimerRef = useRef(null)
  const activeAssetsSearch = useRef('')
  const hasFetchedAssets = useRef(false)

  const fetchAssets = useCallback(
    async (page, size, search) => {
      const companyId = parentCompanyId || category?.company_id || category?.company?.id || category?.company || null
      if (!companyId || !categoryId) return
      setAssetsTableLoading(true)
      try {
        const data = await assetCategoryApi.getAssetsByCategory(companyId, categoryId, { pageSize: size, page: page, filters: { search } })
        const resolvedPage = data.current_page ?? 1
        setAssetsRows(data.results || [])
        setAssetsPagination({
          currentPage: resolvedPage,
          totalPage: data.total_pages ?? 1,
          previousPage: data.previous,
          nextPage: data.next,
          totalRecords: data.count ?? 0,
        })
      } catch (err) {
        showToast(err.message || 'Failed to fetch assets.', 'danger')
      } finally {
        setAssetsTableLoading(false)
      }
    },
    [categoryId, parentCompanyId, category],
  )

  useEffect(() => {
    const companyId = parentCompanyId || category?.company_id || category?.company?.id || category?.company || null
    if (category && companyId && !hasFetchedAssets.current) {
      hasFetchedAssets.current = true
      fetchAssets(1, assetsPageSize, '')
    }
  }, [category, parentCompanyId, assetsPageSize, fetchAssets])

  useEffect(() => {
    clearTimeout(assetsSearchTimerRef.current)

    if (!category) return

    if (!assetsSearchText) {
      if (activeAssetsSearch.current !== '') {
        activeAssetsSearch.current = ''
        fetchAssets(1, assetsPageSize, '')
      }
      return
    }

    assetsSearchTimerRef.current = setTimeout(() => {
      activeAssetsSearch.current = assetsSearchText
      fetchAssets(1, assetsPageSize, assetsSearchText)
    }, 500)

    return () => clearTimeout(assetsSearchTimerRef.current)
  }, [assetsSearchText, fetchAssets, assetsPageSize, category])

  const subCategoryColumns = useMemo(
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
      {
        key: 'name',
        label: 'Name',
        render: (value) => <span className="entity-name-link fw-medium text-dark">{value ?? '—'}</span>,
      },
      {
        key: 'category_name',
        label: 'Category',
        render: () => <span>{category?.name || '-'}</span>,
      },
    ],
    [category],
  )

  const assetColumns = useMemo(
    () => [
      {
        key: 'asset_code',
        label: 'Code',
        render: (value) => (
          <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">
            {value ?? '—'}
          </Badge>
        ),
      },
      {
        key: 'name',
        label: 'Name',
        render: (value) => <span className="asset-name-link fw-medium text-dark">{value ?? '—'}</span>,
      },
      { key: 'category_name', label: 'Category' },
      { key: 'sub_category_name', label: 'Sub Category' },
      {
        key: 'status',
        label: 'Status',
        render: (value) => {
          if (!value) return '—'
          return String(value)
            .replace(/_/g, ' ')
            .toLowerCase()
            .replace(/\b\w/g, (char) => char.toUpperCase())
        },
      },
    ],
    [],
  )

  const loadCategory = useCallback(async () => {
    if (!categoryId) return
    setPageLoading(true)
    setError('')
    try {
      const details = await assetCategoryApi.getById(categoryId)
      setCategory(details)
      setEditForm({
        name: details?.name ?? '',
        description: details?.description ?? '',
        default_is_depreciable: details?.default_is_depreciable ?? true,
        default_depreciation_method: details?.default_depreciation_method || 'STRAIGHT_LINE',
        default_useful_life_months: details?.default_useful_life_months ?? '',
        default_residual_percent: details?.default_residual_percent ?? '',
        default_depreciation_rate: details?.default_depreciation_rate ?? '',
        default_convention: details?.default_convention || 'FULL_MONTH',
      })

      const resolvedCompanyId = details?.company
      if (resolvedCompanyId && !parentCompanyId) {
        patchUrl('company_id', resolvedCompanyId)
      }

      const companyId = parentCompanyId || resolvedCompanyId
      if (companyId) {
        const utils = await assetCategoryApi.getUtils(companyId)
        const choices = Object.entries(utils.asset_field_choices || {}).map(([value, label]) => ({ value, label }))
        setDepreciationMethods(utils.asset_depreciation_method || {})
        setConventionChoices(utils.asset_depreciation_convention || {})
        setRequirementLevels(utils.asset_field_requirement_level || {})
        setRequirementsFields(choices)
      }

      setRequirementsList(Array.isArray(details?.asset_field_requirements) ? details.asset_field_requirements : [])
    } catch (err) {
      showToast(err.message || 'Failed to load asset category details.', 'danger')
    } finally {
      setPageLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoryId, parentCompanyId])

  useEffect(() => {
    loadCategory()
  }, [loadCategory])

  useEffect(() => {
    if (Object.keys(requirementLevels).length === 0) return
    setNewRequirement((prev) => {
      if (prev.requirement) return prev
      const [firstLevel] = Object.keys(requirementLevels)
      return { ...prev, requirement: firstLevel || 'OPTIONAL' }
    })
  }, [requirementLevels])

  // ── Clear rate if method changes to one that doesn't require it ───────────
  useEffect(() => {
    if (!isRateRequired && editForm.default_depreciation_rate !== '') {
      setEditForm((prev) => ({ ...prev, default_depreciation_rate: '' }))
    }
  }, [editForm.default_depreciation_method, isRateRequired]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    setEditForm({
      name: category?.name ?? '',
      description: category?.description ?? '',
      default_is_depreciable: category?.default_is_depreciable ?? true,
      default_depreciation_method: category?.default_depreciation_method || 'STRAIGHT_LINE',
      default_useful_life_months: category?.default_useful_life_months ?? '',
      default_residual_percent: category?.default_residual_percent ?? '',
      default_depreciation_rate: category?.default_depreciation_rate ?? '',
      default_convention: category?.default_convention || 'FULL_MONTH',
    })
  }, [category])

  const handleSaveEdit = useCallback(async () => {
    if (!editForm.name.trim()) {
      showToast('Category name is required.', 'danger')
      return
    }

    setSavingEdit(true)
    setError('')
    try {
      const payload = {
        name: editForm.name.trim(),
        description: editForm.description.trim(),
        default_is_depreciable: editForm.default_is_depreciable,
        default_depreciation_method: editForm.default_depreciation_method,
        default_convention: editForm.default_convention,
      }

      if (editForm.default_useful_life_months !== '') payload.default_useful_life_months = Number(editForm.default_useful_life_months)
      if (editForm.default_residual_percent !== '') payload.default_residual_percent = Number(editForm.default_residual_percent)
      
      const isRateRequired = editForm.default_depreciation_method === 'REDUCING_BALANCE' || editForm.default_depreciation_method === 'FIXED_PERCENTAGE'
      if (isRateRequired && editForm.default_depreciation_rate !== '') {
        payload.default_depreciation_rate = Number(editForm.default_depreciation_rate)
      } else {
        payload.default_depreciation_rate = null
      }

      await assetCategoryApi.update(categoryId, payload)
      showToast('Asset category updated successfully.', 'success')
      setEditMode(false)
      await loadCategory()
    } catch (err) {
      showToast(err.message || 'Failed to update asset category.', 'danger')
    } finally {
      setSavingEdit(false)
    }
  }, [editForm, categoryId, loadCategory])

  const handleAddFieldRequirement = useCallback(
    async (data) => {
      const companyId = parentCompanyId || category?.company_id || category?.company?.id || category?.company || null
      const payload = {
        company_id: companyId,
        sub_category_id: null,
        field_name: data.field_name,
        requirement: data.requirement,
      }
      const result = await assetCategoryApi.setFieldRequirement(categoryId, payload)
      setRequirementsList((prev) => [...prev, result])
      return result
    },
    [parentCompanyId, category, categoryId],
  )

  const handleUpdateFieldRequirement = useCallback(
    async (requirementId, data) => {
      await assetCategoryApi.updateFieldRequirement(categoryId, requirementId, { requirement: data.requirement })
      setRequirementsList((prev) => prev.map((item) => (item.id === requirementId ? { ...item, ...data } : item)))
    },
    [categoryId],
  )

  const handleDeleteFieldRequirement = useCallback(
    async (requirementId) => {
      await assetCategoryApi.deleteFieldRequirement(categoryId, requirementId)
      setRequirementsList((prev) => prev.filter((item) => item.id !== requirementId))
    },
    [categoryId],
  )

  const filteredRequirementFields = useMemo(() => {
    const used = new Set(
      requirementsList
        .map((item) =>
          String(item?.field_name || item?.field || item?.asset_field || '')
            .trim()
            .toLowerCase(),
        )
        .filter(Boolean),
    )

    return requirementsFields.filter((option) => {
      const valueKey = String(option?.value || '')
        .trim()
        .toLowerCase()
      const labelKey = String(option?.label || '')
        .trim()
        .toLowerCase()
      const selectedValue = String(newRequirement.field_name || '').trim()

      if (selectedValue && String(option?.value) === selectedValue) return true
      return !used.has(valueKey) && !used.has(labelKey)
    })
  }, [requirementsFields, requirementsList, newRequirement.field_name])

  const handleAddRequirementInline = useCallback(async () => {
    if (!fieldReqCan.create) {
      showToast('You do not have permission to create field requirements.', 'danger')
      return
    }
    if (!newRequirement.field_name) {
      showToast('Select a field first.', 'danger')
      return
    }

    const duplicate = requirementsList.some((item) => String(item.field_name || item.field) === String(newRequirement.field_name))
    if (duplicate) {
      showToast('This field is already configured.', 'danger')
      return
    }

    setAddingRequirement(true)
    try {
      await handleAddFieldRequirement(newRequirement)
      const [firstLevel] = Object.keys(requirementLevels)
      setNewRequirement({ field_name: '', requirement: firstLevel || 'OPTIONAL' })
      showToast('Field requirement added.', 'success')
    } catch (err) {
      showToast(err.message || 'Failed to add field requirement.', 'danger')
    } finally {
      setAddingRequirement(false)
    }
  }, [newRequirement, requirementsList, handleAddFieldRequirement, requirementLevels, fieldReqCan.create])

  const handleUpdateRequirementInline = useCallback(
    async (requirementId, requirement) => {
      if (!fieldReqCan.update) {
        showToast('You do not have permission to update field requirements.', 'danger')
        return
      }
      setSavingRequirementId(requirementId)
      try {
        await handleUpdateFieldRequirement(requirementId, { requirement })
      } catch (err) {
        showToast(err.message || 'Failed to update field requirement.', 'danger')
      } finally {
        setSavingRequirementId(null)
      }
    },
    [handleUpdateFieldRequirement, fieldReqCan.update],
  )

  const handleDeleteRequirementInline = useCallback(async () => {
    if (!fieldReqCan.delete) {
      showToast('You do not have permission to delete field requirements.', 'danger')
      return
    }
    if (!itemToDelete) return
    setDeletingRequirementId(itemToDelete.id)
    try {
      await handleDeleteFieldRequirement(itemToDelete.id)
      showToast('Field requirement deleted.', 'success')
      setShowDeleteModal(false)
      setItemToDelete(null)
    } catch (err) {
      showToast(err.message || 'Failed to delete field requirement.', 'danger')
    } finally {
      setDeletingRequirementId(null)
    }
  }, [itemToDelete, handleDeleteFieldRequirement, fieldReqCan.delete])

  const confirmDeleteRequirement = useCallback((item) => {
    if (!fieldReqCan.delete) {
      showToast('You do not have permission to delete field requirements.', 'danger')
      return
    }
    setItemToDelete(item)
    setShowDeleteModal(true)
  }, [fieldReqCan.delete])

  const handleOpenHistory = useCallback((item) => {
    if (!fieldReqCan.auditView) {
      showToast('You do not have permission to view field requirements history.', 'danger')
      return
    }
    setHistoryItem(item)
    setShowHistoryModal(true)
  }, [fieldReqCan.auditView])

  const requirementOptions = useMemo(() => {
    const levels = Object.keys(requirementLevels).length > 0 ? requirementLevels : DEFAULT_LEVELS
    return Object.entries(levels).map(([value, label]) => ({ value, label }))
  }, [requirementLevels])

  if (permissionsLoading || pageLoading || fieldReqPermissionsLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Category Details"
        message={permissionsLoading || fieldReqPermissionsLoading ? 'Checking Permissions...' : 'Loading details...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-category" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Category Details" />

        <Row>
          <Col xl={12}>
            <Card>
              <CardHeader className="d-flex justify-content-between align-items-center gap-2 flex-wrap">
                <div className="d-flex align-items-center gap-3 flex-wrap">
                  <Button variant="outline-secondary" size="sm" onClick={() => router.push('/asset-management/asset-category')}>
                    <IconifyIcon icon="solar:arrow-left-broken" className="me-1" />
                    Back
                  </Button>
                  <div>
                    <h5 className="mb-0">{category?.name || '-'}</h5>
                    <small className="text-muted">Code: {category?.code_prefix || '-'}</small>
                  </div>
                </div>
                <div className="d-flex gap-2">
                  {can.update && !editMode && (
                    <Button variant="warning" onClick={() => setEditMode(true)}>
                      <IconifyIcon icon="solar:pen-2-broken" className="me-1" />
                      Edit Category
                    </Button>
                  )}
                  {can.update && editMode && (
                    <>
                      <Button variant="light" onClick={handleCancelEdit} disabled={savingEdit}>
                        Cancel
                      </Button>
                      <Button variant="primary" onClick={handleSaveEdit} disabled={savingEdit}>
                        {savingEdit ? (
                          <Spinner animation="border" size="sm" className="me-1" />
                        ) : (
                          <IconifyIcon icon="solar:diskette-broken" className="me-1" />
                        )}
                        Save
                      </Button>
                    </>
                  )}
                </div>
              </CardHeader>
              <CardBody>
                <Row className="g-4">
                  <Col lg={editMode ? 12 : 4}>
                    {editMode ? (
                      <Row className="g-3 mb-4 pb-3 border-bottom">
                        <Col md={6}>
                          <Form.Group>
                            <Form.Label>Name</Form.Label>
                            <Form.Control
                              value={editForm.name}
                              onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
                              disabled={savingEdit}
                            />
                          </Form.Group>
                        </Col>
                        <Col md={6}>
                          <Form.Group>
                            <Form.Label>Depreciation Method</Form.Label>
                            <Form.Select
                              value={editForm.default_depreciation_method}
                              onChange={(e) => setEditForm((prev) => ({ ...prev, default_depreciation_method: e.target.value }))}
                              disabled={savingEdit}>
                              {Object.entries(depreciationMethods).map(([key, label]) => (
                                <option key={key} value={key}>
                                  {label}
                                </option>
                              ))}
                            </Form.Select>
                          </Form.Group>
                        </Col>
                        <Col md={4}>
                          <Form.Group>
                            <Form.Label>Default Useful Life (months)</Form.Label>
                            <Form.Control
                              type="number"
                              min={1}
                              value={editForm.default_useful_life_months}
                              onChange={(e) => setEditForm((prev) => ({ ...prev, default_useful_life_months: e.target.value }))}
                              disabled={savingEdit}
                            />
                          </Form.Group>
                        </Col>
                        <Col md={4}>
                          <Form.Group>
                            <Form.Label>Default Residual Percent (%)</Form.Label>
                            <Form.Control
                              type="number"
                              min={0}
                              max={100}
                              step="0.01"
                              value={editForm.default_residual_percent}
                              onChange={(e) => setEditForm((prev) => ({ ...prev, default_residual_percent: e.target.value }))}
                              disabled={savingEdit}
                            />
                          </Form.Group>
                        </Col>
                        <Col md={4}>
                          <Form.Group>
                            <Form.Label>Depreciation Rate (%)</Form.Label>
                            <Form.Control
                              type="number"
                              min={0}
                              step="0.01"
                              value={editForm.default_depreciation_rate}
                              onChange={(e) => setEditForm((prev) => ({ ...prev, default_depreciation_rate: e.target.value }))}
                              disabled={savingEdit || !isRateRequired}
                              placeholder={isRateRequired ? 'e.g. 10' : 'N/A'}
                            />
                          </Form.Group>
                        </Col>
                        <Col md={6}>
                          <Form.Group>
                            <Form.Label>Default Convention</Form.Label>
                            <Form.Select
                              value={editForm.default_convention}
                              onChange={(e) => setEditForm((prev) => ({ ...prev, default_convention: e.target.value }))}
                              disabled={savingEdit}>
                              {Object.entries(conventionChoices).map(([key, label]) => (
                                <option key={key} value={key}>
                                  {label}
                                </option>
                              ))}
                            </Form.Select>
                          </Form.Group>
                        </Col>
                        <Col md={6} className="d-flex align-items-end pb-1">
                          <Form.Check
                            type="switch"
                            id="edit-default-is-depreciable"
                            label="Default Is Depreciable"
                            checked={editForm.default_is_depreciable}
                            onChange={(e) => setEditForm((prev) => ({ ...prev, default_is_depreciable: e.target.checked }))}
                            disabled={savingEdit}
                          />
                        </Col>
                        <Col md={12}>
                          <Form.Group>
                            <Form.Label>Description</Form.Label>
                            <Form.Control
                              as="textarea"
                              rows={3}
                              value={editForm.description}
                              onChange={(e) => setEditForm((prev) => ({ ...prev, description: e.target.value }))}
                              disabled={savingEdit}
                            />
                          </Form.Group>
                        </Col>
                      </Row>
                    ) : (
                      <div className="border-bottom pb-3 mb-4 border-md-bottom-0 pb-md-0 mb-md-0 border-lg-bottom-0 pb-lg-0 mb-lg-0">
                        <div>
                          <h3 className="fw-semibold text-dark mb-2">{category?.name || '-'}</h3>
                          {category?.description && <p className="text-muted fs-14 mb-4">{category.description}</p>}
                        </div>

                        <div className="bg-light-subtle rounded border p-3">
                          <h6 className="mb-3 text-uppercase text-muted fw-semibold" style={{ fontSize: '11px', letterSpacing: '0.5px' }}>
                            Depreciation Settings
                          </h6>
                          <Row className="g-3">
                            <Col sm={6}>
                              <span className="d-block text-muted small mb-1">Method</span>
                              <span className="text-dark fw-medium">
                                {depreciationMethods[category?.default_depreciation_method] || category?.default_depreciation_method || '-'}
                              </span>
                            </Col>
                            <Col sm={6}>
                              <span className="d-block text-muted small mb-1">Convention</span>
                              <span className="text-dark fw-medium">
                                {conventionChoices[category?.default_convention] || category?.default_convention || '-'}
                              </span>
                            </Col>
                            <Col sm={6}>
                              <span className="d-block text-muted small mb-1">Useful Life</span>
                              <span className="text-dark fw-medium">
                                {category?.default_useful_life_months ? `${category.default_useful_life_months} months` : '-'}
                              </span>
                            </Col>
                            <Col sm={6}>
                              <span className="d-block text-muted small mb-1">Residual Percent</span>
                              <span className="text-dark fw-medium">{category?.default_residual_percent ? `${category.default_residual_percent} %` : '-'}</span>
                            </Col>
                            <Col sm={6}>
                              <span className="d-block text-muted small mb-1">Depreciation Rate</span>
                              <span className="text-dark fw-medium">
                                {category?.default_depreciation_rate ? `${category.default_depreciation_rate} %` : '-'}
                              </span>
                            </Col>
                            <Col sm={6}>
                              <span className="d-block text-muted small mb-1">Is Depreciable</span>
                              <Badge bg={category?.default_is_depreciable ? 'success' : 'danger'} className="bg-opacity-10 text-capitalize" style={{ color: category?.default_is_depreciable ? 'var(--bs-success)' : 'var(--bs-danger)' }}>
                                {category?.default_is_depreciable ? 'Yes' : 'No'}
                              </Badge>
                            </Col>
                          </Row>
                        </div>
                      </div>
                    )}
                  </Col>

                  <Col lg={editMode ? 12 : 8}>
                    {!fieldReqCan.view ? (
                      <div className="h-100 d-flex align-items-center justify-content-center border rounded p-3 bg-light-subtle">
                        <div className="text-center py-4">
                          <IconifyIcon icon="solar:lock-keyhole-broken" className="text-muted mb-2" style={{ fontSize: '2rem' }} />
                          <p className="text-muted mb-0 fs-14">You do not have permission to view field requirements.</p>
                        </div>
                      </div>
                    ) : (
                      <div className={`border rounded p-3 d-flex flex-column ${!editMode ? 'h-100' : ''}`}>
                        <div className="d-flex justify-content-between align-items-center mb-3">
                          <small className="text-muted">Asset Field Requirements For: {category?.name || '-'}</small>
                        </div>

                        <div className="flex-grow-1 overflow-auto">
                          <Table responsive bordered className="align-middle mb-3">
                            <thead className="table-light">
                              <tr>
                                <th>Field Name</th>
                                <th style={{ width: 260 }}>Requirement</th>
                                {(fieldReqCan.update || fieldReqCan.delete || fieldReqCan.auditView) && <th style={{ width: 180 }}>Action</th>}
                              </tr>
                            </thead>
                            <tbody>
                              {requirementsList.map((item) => (
                                <tr key={item.id}>
                                  <td>{item.field_name || item.field || '-'}</td>
                                  <td>
                                    {fieldReqCan.update ? (
                                      <Form.Select
                                        value={(item.requirement || 'OPTIONAL').toUpperCase()}
                                        onChange={(e) => handleUpdateRequirementInline(item.id, e.target.value)}
                                        disabled={savingRequirementId === item.id || deletingRequirementId === item.id}>
                                        {requirementOptions.map((option) => (
                                          <option key={option.value} value={option.value}>
                                            {option.label}
                                          </option>
                                        ))}
                                      </Form.Select>
                                    ) : (
                                      <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
                                        {requirementLevels[String(item.requirement).toUpperCase()] || item.requirement || 'OPTIONAL'}
                                      </Badge>
                                    )}
                                  </td>
                                  {(fieldReqCan.update || fieldReqCan.delete || fieldReqCan.auditView) && (
                                    <td>
                                      <div className="d-flex align-items-center gap-1">
                                        {fieldReqCan.auditView && (
                                          <Button
                                            variant="soft-secondary"
                                            size="sm"
                                            onClick={() => handleOpenHistory(item)}
                                            disabled={deletingRequirementId === item.id || savingRequirementId === item.id}
                                            title="View requirement history">
                                            <IconifyIcon icon="solar:history-broken" />
                                          </Button>
                                        )}
                                        {fieldReqCan.delete && (
                                          <Button
                                            variant="soft-danger"
                                            size="sm"
                                            onClick={() => confirmDeleteRequirement(item)}
                                            disabled={deletingRequirementId === item.id || savingRequirementId === item.id}
                                            title="Delete requirement">
                                            {deletingRequirementId === item.id ? (
                                              <Spinner animation="border" size="sm" />
                                            ) : (
                                              <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                                            )}
                                          </Button>
                                        )}
                                      </div>
                                    </td>
                                  )}
                                </tr>
                              ))}

                              {fieldReqCan.create && (
                                <tr>
                                  <td>
                                    <UniversalSearchableDropdown
                                      options={filteredRequirementFields}
                                      value={newRequirement.field_name}
                                      onChange={(e) => setNewRequirement((prev) => ({ ...prev, field_name: e.target.value }))}
                                      placeholder="Select field..."
                                      showIcon={false}
                                      compact
                                    />
                                  </td>
                                  <td>
                                    <Form.Select
                                      value={newRequirement.requirement}
                                      onChange={(e) => setNewRequirement((prev) => ({ ...prev, requirement: e.target.value }))}
                                      disabled={addingRequirement}>
                                      {requirementOptions.map((option) => (
                                        <option key={option.value} value={option.value}>
                                          {option.label}
                                        </option>
                                      ))}
                                    </Form.Select>
                                  </td>
                                  <td>
                                    <Button
                                      variant="soft-primary"
                                      size="sm"
                                      className="w-100"
                                      onClick={handleAddRequirementInline}
                                      disabled={addingRequirement || !newRequirement.field_name}>
                                      {addingRequirement ? <Spinner animation="border" size="sm" /> : <IconifyIcon icon="solar:add-circle-broken" />}
                                    </Button>
                                  </td>
                                </tr>
                              )}
                            </tbody>
                          </Table>
                        </div>
                      </div>
                    )}
                  </Col>
                </Row>
              </CardBody>
            </Card>
          </Col>
        </Row>

        <Row className="mt-4">
          <Col xl={12}>
            <h5 className="mb-3 fw-semibold">Sub Categories Of Asset: {category?.name || '-'}</h5>
            <AssetSubCategoryTableSection
              data={subCategoriesRows}
              columns={subCategoryColumns}
              actions={[]}
              pagination={subCategoriesPagination}
              tableLoading={subCategoriesTableLoading}
              searchText={subCategoriesSearchText}
              onSearchChange={setSubCategoriesSearchText}
              onClearSearch={() => setSubCategoriesSearchText('')}
              pageSize={subCategoriesPageSize}
              onPageSizeChange={(size) => {
                setSubCategoriesPageSize(size)
                fetchSubCategories(1, size, activeSubCategoriesSearch.current)
              }}
              onPageChange={(page) => fetchSubCategories(page, subCategoriesPageSize, activeSubCategoriesSearch.current)}
              company={parentCompanyId || category?.company_id || category?.company?.id || category?.company || null}
              onRowClick={(row) => {
                const companyId = parentCompanyId || category?.company_id || category?.company?.id || category?.company || null
                router.push(`/asset-management/asset-sub-category/${row.id}?company_id=${companyId}`)
              }}
              rowClassName={() => 'entity-list-row'}
              emptyAction={{
                label: 'Create Asset Sub Category',
                icon: 'solar:add-circle-broken',
                variant: 'primary',
                onClick: () => {
                  const companyId = parentCompanyId || category?.company_id || category?.company?.id || category?.company || ''
                  const params = new URLSearchParams()
                  if (companyId) params.set('company_id', String(companyId))
                  if (categoryId) params.set('category_id', String(categoryId))
                  params.set('open_create', '1')
                  router.push(`/asset-management/asset-sub-category?${params.toString()}`)
                },
              }}
            />
          </Col>
        </Row>

        <Row className="mt-4">
          <Col xl={12}>
            <h5 className="mb-3 fw-semibold">Assets Of Category: {category?.name || '-'}</h5>
            <AssetTableSection
              data={assetsRows}
              columns={assetColumns}
              actions={[]}
              pagination={assetsPagination}
              tableLoading={assetsTableLoading}
              searchText={assetsSearchText}
              onSearchChange={setAssetsSearchText}
              onClearSearch={() => setAssetsSearchText('')}
              pageSize={assetsPageSize}
              onPageSizeChange={(size) => {
                setAssetsPageSize(size)
                fetchAssets(1, size, activeAssetsSearch.current)
              }}
              onPageChange={(page) => fetchAssets(page, assetsPageSize, activeAssetsSearch.current)}
              company={parentCompanyId || category?.company_id || category?.company?.id || category?.company || null}
              onRowClick={(row) => {
                const companyId = parentCompanyId || category?.company_id || category?.company?.id || category?.company || null
                router.push(`/asset-management/asset/${row.id}?company_id=${companyId}`)
              }}
              rowClassName={() => 'asset-list-row'}
              emptyAction={{
                label: 'Create Asset',
                icon: 'solar:add-circle-broken',
                variant: 'primary',
                onClick: () => {
                  const companyId = parentCompanyId || category?.company_id || category?.company?.id || category?.company || ''
                  const params = new URLSearchParams()
                  if (companyId) params.set('company_id', String(companyId))
                  if (categoryId) {
                    params.set('category_id', String(categoryId))
                    params.set('create_category_id', String(categoryId))
                  }
                  params.set('open_create', '1')
                  router.push(`/asset-management/asset?${params.toString()}`)
                },
              }}
            />
          </Col>
        </Row>

        <DeleteConfirmModal
          show={showDeleteModal}
          onHide={() => {
            setShowDeleteModal(false)
            setItemToDelete(null)
          }}
          onConfirm={handleDeleteRequirementInline}
          title="Delete Field Requirement"
          message="Are you sure you want to delete this field requirement?"
          itemName={itemToDelete?.field_name || itemToDelete?.field || '-'}
          submitting={deletingRequirementId === itemToDelete?.id}
          error=""
        />

        <RecordHistoryModal
          show={showHistoryModal}
          fetchData={() => assetCategoryApi.getFieldRequirementHistory(categoryId, historyItem?.id)}
          onHide={() => {
            setShowHistoryModal(false)
            setHistoryItem(null)
          }}
          modelName="Asset Category Field Requirement"
        />

        <style jsx global>{`
          .entity-list-row:hover .entity-name-link,
          .asset-list-row:hover .asset-name-link {
            text-decoration: underline;
            text-decoration-thickness: 1px;
            text-underline-offset: 2px;
          }
        `}</style>
      </>
    </PageAccessGuard>
  )
}

export default AssetCategoryDetailsPage
