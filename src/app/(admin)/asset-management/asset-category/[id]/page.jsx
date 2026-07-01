'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Badge, Card, CardBody, CardHeader, Col, Form, Row, Table, Collapse } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import SmartTableSection from '@/components/table/SmartTableSection'
import { assetSubCategoryApi } from '../../asset-sub-category/utils/assetSubCategoryApi'
import { assetApi } from '../../asset/utils/assetApi'
import { useAssetSubCategoryTableConfig } from '../../asset-sub-category/hooks/useAssetSubCategoryTableConfig'
import { useAssetTableConfig } from '../../asset/hooks/useAssetTableConfig'
import useModulePermissions from '@/hooks/useModulePermissions'
import { assetCategoryApi } from '../utils/assetCategoryApi'
import { showToast } from '@/utils/toast'
import useUrlFilter from '@/hooks/useUrlFilter'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import AssetSubCategoryModal from '../../asset-sub-category/modals/AssetSubCategoryModal'
import AssetModal from '../../asset/modals/AssetModal'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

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

  const parentCompanyId = searchParams?.get('company_id') || searchParams?.get('companyId')

  // ── Permissions ───────────────────────────────────────────────────────────
  const { loading: permissionsLoading, can: categoryCan } = useModulePermissions('asset-category', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
    'audit-view-model',
  ])

  const { loading: fieldReqPermissionsLoading, can: fieldReqCan } = useModulePermissions('asset-field-requirement', [
    'view',
    'create',
    'update',
    'delete',
    'audit-view',
  ])

  // ── States ─────────────────────────────────────────────────────────────────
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
  const [isEditing, setIsEditing] = useState(false)
  const [editForm, setEditForm] = useState(EMPTY_EDIT_FORM)
  const [newRequirement, setNewRequirement] = useState({ field_name: '', requirement: 'OPTIONAL' })
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [itemToDelete, setItemToDelete] = useState(null)
  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [historyItem, setHistoryItem] = useState(null)
  const [isFieldReqCollapsed, setIsFieldReqCollapsed] = useState(true)

  const isRateRequired = editForm.default_depreciation_method === 'REDUCING_BALANCE' || editForm.default_depreciation_method === 'FIXED_PERCENTAGE'

  // ── Related Module Permissions ─────────────────────────────────────────────
  const { can: subCategoryCan } = useModulePermissions('asset-sub-category', ['view', 'create', 'update', 'delete', 'audit-view'])
  const { can: assetCan } = useModulePermissions('asset', ['view', 'create', 'update', 'delete', 'audit-view'])

  // ── Sub-Categories states & data loading ───────────────────────────────────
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

  // Sub-category Actions states
  const [selectedSubCategory, setSelectedSubCategory] = useState(null)
  const [showSubCategoryDeleteModal, setShowSubCategoryDeleteModal] = useState(false)
  const [showSubCategoryHistoryModal, setShowSubCategoryHistoryModal] = useState(false)
  const [deletingSubCategory, setDeletingSubCategory] = useState(false)

  const fetchSubCategories = useCallback(
    async (page, size, search) => {
      const companyId = parentCompanyId || category?.company_id || category?.company?.id || category?.company || null
      if (!companyId || !categoryId) return
      setSubCategoriesTableLoading(true)
      try {
        const data = await assetSubCategoryApi.get(companyId, size, page, search || undefined, categoryId || undefined)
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

  const handleDeleteSubCategory = useCallback(async () => {
    if (!selectedSubCategory) return
    setDeletingSubCategory(true)
    try {
      await assetSubCategoryApi.delete(selectedSubCategory.id)
      showToast('Asset sub-category deleted successfully.', 'success')
      setShowSubCategoryDeleteModal(false)
      setSelectedSubCategory(null)
      fetchSubCategories(1, subCategoriesPageSize, activeSubCategoriesSearch.current)
    } catch (err) {
      showToast(err.message || 'Failed to delete sub-category.', 'danger')
    } finally {
      setDeletingSubCategory(false)
    }
  }, [selectedSubCategory, subCategoriesPageSize, fetchSubCategories])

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

  // Sub-category columns & actions configuration
  const categoryMap = useMemo(() => ({}), [])
  const { columns: subCategoryColumns, actions: subCategoryActions } = useAssetSubCategoryTableConfig({
    categoryMap,
    company: parentCompanyId || category?.company_id || category?.company?.id || category?.company || '',
    router,
    can: subCategoryCan,
    onView: (row) => router.push(`/asset-management/asset-sub-category/${row.id}?company_id=${parentCompanyId || category?.company_id || category?.company?.id || category?.company || ''}`),
    onDelete: (row) => {
      setSelectedSubCategory(row)
      setShowSubCategoryDeleteModal(true)
    },
    onHistory: (row) => {
      setSelectedSubCategory(row)
      setShowSubCategoryHistoryModal(true)
    },
  })

  // ── Assets states & data loading ───────────────────────────────────────────
  const [assetsRows, setAssetsRows] = useState([])
  const [assetsPagination, setAssetsPagination] = useState({
    currentPage: 1,
    totalPage: 1,
    previousPage: null,
    nextPage: null,
    totalRecords: 0,
  })
  const [assetsTableLoading, setAssetsTableLoading] = useState(false)
  const [assetsPageSize, setAssetsPageSize] = useState(20)
  const [assetsSearchText, setAssetsSearchText] = useState('')
  const assetsSearchTimerRef = useRef(null)
  const activeAssetsSearch = useRef('')
  const hasFetchedAssets = useRef(false)

  // Asset Actions states
  const [selectedAsset, setSelectedAsset] = useState(null)
  const [showAssetDeleteModal, setShowAssetDeleteModal] = useState(false)
  const [showAssetHistoryModal, setShowAssetHistoryModal] = useState(false)
  const [deletingAsset, setDeletingAsset] = useState(false)
  const [assetDeleteError, setAssetDeleteError] = useState('')

  const fetchAssets = useCallback(
    async (page, size, search) => {
      const companyId = parentCompanyId || category?.company_id || category?.company?.id || category?.company || null
      if (!companyId || !categoryId) return
      setAssetsTableLoading(true)
      try {
        const data = await assetApi.get(companyId, size, page, { search: search || undefined, category_id: categoryId })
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

  const handleDeleteAsset = useCallback(async () => {
    if (!selectedAsset) return
    setDeletingAsset(true)
    setAssetDeleteError('')
    try {
      await assetApi.delete(selectedAsset.id)
      showToast('Asset deleted successfully.', 'success')
      setShowAssetDeleteModal(false)
      setSelectedAsset(null)
      fetchAssets(1, assetsPageSize, activeAssetsSearch.current)
    } catch (err) {
      setAssetDeleteError(err.message || 'Failed to delete asset.')
      showToast(err.message || 'Failed to delete asset.', 'danger')
    } finally {
      setDeletingAsset(false)
    }
  }, [selectedAsset, assetsPageSize, fetchAssets])

  // ── Create Subcategory / Asset Modals States ──────────────────────────────
  const [showSubCategoryCreateModal, setShowSubCategoryCreateModal] = useState(false)
  const [submittingSubCategoryCreate, setSubmittingSubCategoryCreate] = useState(false)

  const [showAssetCreateModal, setShowAssetCreateModal] = useState(false)
  const [submittingAssetCreate, setSubmittingAssetCreate] = useState(false)

  const handleSaveSubCategoryCreate = useCallback(async (payload) => {
    const companyId = parentCompanyId || category?.company_id || category?.company?.id || category?.company || ''
    if (!companyId) return
    setSubmittingSubCategoryCreate(true)
    try {
      await assetSubCategoryApi.create({
        ...payload,
        company_id: companyId,
      })
      showToast('Asset sub-category created successfully.', 'success')
      setShowSubCategoryCreateModal(false)
      fetchSubCategories(1, subCategoriesPageSize, activeSubCategoriesSearch.current)
    } catch (err) {
      showToast(err.message || 'Failed to create asset sub-category.', 'danger')
    } finally {
      setSubmittingSubCategoryCreate(false)
    }
  }, [category, parentCompanyId, subCategoriesPageSize, fetchSubCategories])

  const handleSaveAssetCreate = useCallback(async (payload) => {
    setSubmittingAssetCreate(true)
    try {
      await assetApi.create(payload)
      showToast('Asset created successfully.', 'success')
      setShowAssetCreateModal(false)
      fetchAssets(1, assetsPageSize, activeAssetsSearch.current)
    } catch (err) {
      showToast(err.message || 'Failed to create asset.', 'danger')
    } finally {
      setSubmittingAssetCreate(false)
    }
  }, [assetsPageSize, fetchAssets])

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

  // Asset columns & actions configuration
  const { columns: assetColumns, actions: assetActions } = useAssetTableConfig({
    can: assetCan,
    setSelectedAsset,
    setDeleteError: setAssetDeleteError,
    setShowDeleteModal: setShowAssetDeleteModal,
    recordHistory: {
      show: () => setShowAssetHistoryModal(true),
    },
    router,
    company: parentCompanyId || category?.company_id || category?.company?.id || category?.company || '',
  })

  // ── Category Load logic ────────────────────────────────────────────────────
  const loadCategory = useCallback(async () => {
    if (!categoryId) return
    setPageLoading(true)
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

  // Clear rate if method changes to one that doesn't require it
  useEffect(() => {
    if (!isRateRequired && editForm.default_depreciation_rate !== '') {
      setEditForm((prev) => ({ ...prev, default_depreciation_rate: '' }))
    }
  }, [editForm.default_depreciation_method, isRateRequired]) // eslint-disable-line react-hooks/exhaustive-deps

  // ── Actions ────────────────────────────────────────────────────────────────
  const handleBack = useCallback(() => {
    const companyId = parentCompanyId || category?.company_id || category?.company?.id || category?.company || ''
    const params = new URLSearchParams()
    if (companyId) params.set('company_id', String(companyId))
    router.push(`/asset-management/asset-category?${params.toString()}`)
  }, [parentCompanyId, category, router])

  const handleDeleteSuccess = useCallback(() => {
    const companyId = parentCompanyId || category?.company_id || category?.company?.id || category?.company || ''
    const params = new URLSearchParams()
    if (companyId) params.set('company_id', String(companyId))
    router.push(`/asset-management/asset-category?${params.toString()}`)
  }, [parentCompanyId, category, router])

  const handleCancelEdit = useCallback(() => {
    setIsEditing(false)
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

  const handleSaveEdit = useCallback(async (e) => {
    if (e && typeof e.preventDefault === 'function') e.preventDefault()
    if (!editForm.name.trim()) {
      showToast('Category name is required.', 'danger')
      return
    }

    setSavingEdit(true)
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
      setIsEditing(false)
      await loadCategory()
    } catch (err) {
      showToast(err.message || 'Failed to update asset category.', 'danger')
    } finally {
      setSavingEdit(false)
    }
  }, [editForm, categoryId, loadCategory])

  // ── Requirements handlers ──────────────────────────────────────────────────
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

  // ── Render loading state ───────────────────────────────────────────────────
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
      <PageTitle title={isEditing ? 'Edit Asset Category' : 'Asset Category Details'} />

      <DetailsPageHeader
        record={{
          ...category,
          name: category?.name,
        }}
        can={categoryCan}
        api={assetCategoryApi}
        modelName="Asset Category"
        isEditing={isEditing}
        setIsEditing={setIsEditing}
        onSubmitEdit={handleSaveEdit}
        onCancelEdit={handleCancelEdit}
        onBack={handleBack}
        showDelete={categoryCan?.delete}
        onDeleteSuccess={handleDeleteSuccess}
        historyFetchData={() => assetCategoryApi.getHistory(categoryId)}
        submitting={savingEdit}
        saveDisabled={!editForm.name.trim()}
      />

      <Row className="g-3">
        <Col lg={12}>
          <DetailsCard
            title="Category Specifications"
            isEditing={isEditing}
            editContent={
              <Form onSubmit={handleSaveEdit}>
                <Row className="g-3">
                  <DetailsFormField
                    label="Category Name"
                    required
                    type="text"
                    value={editForm.name}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
                    disabled={savingEdit}
                    xl={isEditing ? 6 : 12}
                    lg={isEditing ? 6 : 12}
                    sm={12}
                  />

                  <DetailsFormField label="Depreciation Method" xl={isEditing ? 6 : 12} lg={isEditing ? 6 : 12} sm={12}>
                    <Form.Select
                      value={editForm.default_depreciation_method}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, default_depreciation_method: e.target.value }))}
                      disabled={savingEdit}
                      size="sm">
                      {Object.entries(depreciationMethods).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </Form.Select>
                  </DetailsFormField>

                  <DetailsFormField
                    label="Default Useful Life (months)"
                    type="number"
                    min={1}
                    value={editForm.default_useful_life_months}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, default_useful_life_months: e.target.value }))}
                    disabled={savingEdit}
                    xl={isEditing ? 4 : 12}
                    lg={isEditing ? 4 : 12}
                    sm={6}
                    size="sm"
                  />

                  <DetailsFormField
                    label="Default Residual Percent (%)"
                    type="number"
                    min={0}
                    max={100}
                    step="0.01"
                    value={editForm.default_residual_percent}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, default_residual_percent: e.target.value }))}
                    disabled={savingEdit}
                    xl={isEditing ? 4 : 12}
                    lg={isEditing ? 4 : 12}
                    sm={6}
                    size="sm"
                  />

                  <DetailsFormField
                    label="Depreciation Rate (%)"
                    type="number"
                    min={0}
                    step="0.01"
                    value={editForm.default_depreciation_rate}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, default_depreciation_rate: e.target.value }))}
                    disabled={savingEdit || !isRateRequired}
                    placeholder={isRateRequired ? 'e.g. 10' : 'N/A'}
                    xl={isEditing ? 4 : 12}
                    lg={isEditing ? 4 : 12}
                    sm={6}
                    size="sm"
                  />

                  <DetailsFormField label="Default Convention" xl={isEditing ? 6 : 12} lg={isEditing ? 6 : 12} sm={12}>
                    <Form.Select
                      value={editForm.default_convention}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, default_convention: e.target.value }))}
                      disabled={savingEdit}
                      size="sm">
                      {Object.entries(conventionChoices).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </Form.Select>
                  </DetailsFormField>

                  <Col xl={isEditing ? 6 : 12} lg={isEditing ? 6 : 12} sm={12} className="d-flex align-items-end pb-1">
                    <Form.Check
                      type="switch"
                      id="edit-default-is-depreciable"
                      label="Default Is Depreciable"
                      checked={editForm.default_is_depreciable}
                      onChange={(e) => setEditForm((prev) => ({ ...prev, default_is_depreciable: e.target.checked }))}
                      disabled={savingEdit}
                    />
                  </Col>

                  <Col xs={12}>
                    <Form.Group>
                      <Form.Label className="text-muted fs-12 mb-1 select-none">Description</Form.Label>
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
              </Form>
            }
          >
            <DetailsField label="Method" value={depreciationMethods[category?.default_depreciation_method] || category?.default_depreciation_method || '—'} xl={3} lg={3} sm={6} xs={6} />
            <DetailsField label="Convention" value={conventionChoices[category?.default_convention] || category?.default_convention || '—'} xl={3} lg={3} sm={6} xs={6} />
            <DetailsField label="Useful Life" value={category?.default_useful_life_months ? `${category.default_useful_life_months} months` : '—'} fontMonospace xl={3} lg={3} sm={6} xs={6} />
            <DetailsField label="Residual Percent" value={category?.default_residual_percent ? `${category.default_residual_percent}%` : '—'} fontMonospace xl={3} lg={3} sm={6} xs={6} />
            <DetailsField label="Depreciation Rate" value={category?.default_depreciation_rate ? `${category.default_depreciation_rate}%` : '—'} fontMonospace xl={3} lg={3} sm={6} xs={6} />
            <DetailsField label="Is Depreciable" xl={3} lg={3} sm={6} xs={6}>
              <Badge bg={category?.default_is_depreciable ? 'success' : 'danger'} className="bg-opacity-10 text-capitalize" style={{ color: category?.default_is_depreciable ? 'var(--bs-success)' : 'var(--bs-danger)' }}>
                {category?.default_is_depreciable ? 'Yes' : 'No'}
              </Badge>
            </DetailsField>
            {category?.description && (
              <DetailsField label="Description" value={category.description} xl={12} lg={12} sm={12} xs={12} />
            )}
          </DetailsCard>
        </Col>
      </Row>

      <Row className="mt-3">
        <Col lg={12}>
          <Card>
            <CardHeader
              className="py-2 border-bottom cursor-pointer select-none"
              onClick={() => setIsFieldReqCollapsed(!isFieldReqCollapsed)}
            >
              <div className="d-flex align-items-center justify-content-between">
                <h6 className="mb-0">Asset Field Requirements</h6>
                <AppButton
                  variant="soft-secondary"
                  size="sm"
                  className="p-1 border-0 shadow-none d-flex align-items-center justify-content-center"
                  onClick={(e) => {
                    e.stopPropagation()
                    setIsFieldReqCollapsed(!isFieldReqCollapsed)
                  }}
                  style={{ width: 24, height: 24 }}
                >
                  <IconifyIcon
                    icon={isFieldReqCollapsed ? 'solar:alt-arrow-down-linear' : 'solar:alt-arrow-up-linear'}
                    className="fs-16"
                  />
                </AppButton>
              </div>
            </CardHeader>
            <Collapse in={!isFieldReqCollapsed}>
              <div>
                <CardBody className="p-3">
                {!fieldReqCan.view ? (
                  <AccessDeniedView featureName="asset-field-requirement" />
                ) : (
                  <div className="table-responsive">
                    <Table hover size="sm" className="mb-0 align-middle">
                      <thead className="bg-light">
                        <tr>
                          <th className="text-muted ps-2 py-2">Field Name</th>
                          <th style={{ width: 260 }} className="text-muted py-2">Requirement</th>
                          {(fieldReqCan.update || fieldReqCan.delete || fieldReqCan.auditView) && <th style={{ width: 180 }} className="text-muted pe-2 py-2">Action</th>}
                        </tr>
                      </thead>
                    <tbody>
                      {requirementsList.map((item) => (
                        <tr key={item.id}>
                          <td className="ps-2 py-2 text-dark fw-medium">{item.field_name || item.field || '-'}</td>
                          <td className="py-2">
                            {fieldReqCan.update ? (
                              <Form.Select
                                value={(item.requirement || 'OPTIONAL').toUpperCase()}
                                onChange={(e) => handleUpdateRequirementInline(item.id, e.target.value)}
                                disabled={savingRequirementId === item.id || deletingRequirementId === item.id}
                                size="sm">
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
                            <td className="pe-2 py-2">
                              <div className="d-flex align-items-center gap-1">
                                {fieldReqCan.auditView && (
                                  <AppButton
                                    variant="soft-secondary"
                                    size="sm"
                                    icon="solar:history-broken"
                                    onClick={() => handleOpenHistory(item)}
                                    disabled={deletingRequirementId === item.id || savingRequirementId === item.id}
                                    title="View requirement history">
                                    
                                  </AppButton>
                                )}
                                {fieldReqCan.delete && (
                                  <AppButton
                                    variant="soft-danger"
                                    size="sm"
                                    icon="solar:trash-bin-minimalistic-broken"
                                    loading={deletingRequirementId === item.id}
                                    onClick={() => confirmDeleteRequirement(item)}
                                    disabled={deletingRequirementId === item.id || savingRequirementId === item.id}
                                    title="Delete requirement">
                                  </AppButton>
                                )}
                              </div>
                            </td>
                          )}
                        </tr>
                      ))}

                      {fieldReqCan.create && (
                        <tr>
                          <td className="ps-2 py-2">
                            <UniversalSearchableDropdown
                              options={filteredRequirementFields}
                              value={newRequirement.field_name}
                              onChange={(e) => setNewRequirement((prev) => ({ ...prev, field_name: e.target.value }))}
                              placeholder="Select field..."
                              showIcon={false}
                              compact
                            />
                          </td>
                          <td className="py-2">
                            <Form.Select
                              value={newRequirement.requirement}
                              onChange={(e) => setNewRequirement((prev) => ({ ...prev, requirement: e.target.value }))}
                              disabled={addingRequirement}
                              size="sm">
                              {requirementOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </Form.Select>
                          </td>
                          <td className="pe-2 py-2">
                            <div className="d-flex align-items-center gap-1">
                              <AppButton
                                variant="soft-primary"
                                size="sm"
                                icon="solar:add-circle-broken"
                                loading={addingRequirement}
                                onClick={handleAddRequirementInline}
                                disabled={addingRequirement || !newRequirement.field_name}
                              />
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </Table>
                  </div>
                )}
                </CardBody>
              </div>
            </Collapse>
          </Card>
        </Col>
      </Row>

      {!isEditing && (
        <>
          <Row className="mt-3">
            <Col xl={12}>
              <SmartTableSection
                title="Asset Sub-categories"
                titleIcon="solar:clipboard-list-broken"
                titleBadge={subCategoriesPagination.totalRecords}
                collapsible
                company={parentCompanyId || category?.company_id || category?.company?.id || category?.company || null}
                data={subCategoriesRows}
                columns={subCategoryColumns}
                actions={subCategoryActions}
                pagination={subCategoriesPagination}
                tableLoading={subCategoriesTableLoading}
                searchText={subCategoriesSearchText}
                onSearchChange={setSubCategoriesSearchText}
                pageSize={subCategoriesPageSize}
                onPageSizeChange={(size) => {
                  setSubCategoriesPageSize(size)
                  fetchSubCategories(1, size, activeSubCategoriesSearch.current)
                }}
                onPageChange={(p) => fetchSubCategories(p, subCategoriesPageSize, activeSubCategoriesSearch.current)}
                onRowClick={(row) => router.push(`/asset-management/asset-sub-category/${row.id}?company_id=${parentCompanyId || category?.company_id || category?.company?.id || category?.company || ''}&from=asset-category&source_id=${categoryId}`)}
                searchActions={
                  subCategoryCan.create && (
                    <AppButton
                      variant="soft-primary"
                      size="sm"
                      icon="solar:add-circle-broken"
                      onClick={() => setShowSubCategoryCreateModal(true)}
                    >
                      Create Subcategory
                    </AppButton>
                  )
                }
                emptyText="No Asset Sub Categories Found."
                selectCompanyText="Select A Company To Load Asset Sub Categories."
              />
            </Col>
          </Row>

          <Row className="mt-3">
            <Col xl={12}>
              <SmartTableSection
                title="Assets Of Category"
                titleIcon="solar:clipboard-list-broken"
                titleBadge={assetsPagination.totalRecords}
                collapsible
                company={parentCompanyId || category?.company_id || category?.company?.id || category?.company || null}
                data={assetsRows}
                columns={assetColumns}
                actions={assetActions}
                pagination={assetsPagination}
                tableLoading={assetsTableLoading}
                searchText={assetsSearchText}
                onSearchChange={setAssetsSearchText}
                pageSize={assetsPageSize}
                onPageSizeChange={(size) => {
                  setAssetsPageSize(size)
                  fetchAssets(1, size, activeAssetsSearch.current)
                }}
                onPageChange={(p) => fetchAssets(p, assetsPageSize, activeAssetsSearch.current)}
                onRowClick={(row) => router.push(`/asset-management/asset/${row.id}?company_id=${parentCompanyId || category?.company_id || category?.company?.id || category?.company || ''}&from=asset-category&source_id=${categoryId}`)}
                searchActions={
                  assetCan.create && (
                    <AppButton
                      variant="soft-primary"
                      size="sm"
                      icon="solar:add-circle-broken"
                      onClick={() => setShowAssetCreateModal(true)}
                    >
                      Create Asset
                    </AppButton>
                  )
                }
                emptyText="No Assets Found."
                selectCompanyText="Select A Company To Load Assets."
              />
            </Col>
          </Row>
        </>
      )}

      {/* Field Requirement Modals */}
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

      {/* Sub-Category Modals */}
      <DeleteConfirmModal
        show={showSubCategoryDeleteModal}
        onHide={() => {
          setShowSubCategoryDeleteModal(false)
          setSelectedSubCategory(null)
        }}
        onConfirm={handleDeleteSubCategory}
        title="Delete Asset Sub Category"
        message="Are you sure you want to delete this sub-category?"
        itemName={selectedSubCategory?.name || '-'}
        submitting={deletingSubCategory}
        error=""
      />

      <RecordHistoryModal
        show={showSubCategoryHistoryModal}
        fetchData={() => assetSubCategoryApi.getHistory(selectedSubCategory?.id)}
        onHide={() => {
          setShowSubCategoryHistoryModal(false)
          setSelectedSubCategory(null)
        }}
        modelName="Asset Sub Category"
      />

      {/* Asset Modals */}
      <DeleteConfirmModal
        show={showAssetDeleteModal}
        onHide={() => {
          setShowAssetDeleteModal(false)
          setSelectedAsset(null)
          setAssetDeleteError('')
        }}
        onConfirm={handleDeleteAsset}
        title="Delete Asset"
        message="Are you sure you want to delete this asset?"
        itemName={selectedAsset?.name || '-'}
        submitting={deletingAsset}
        error={assetDeleteError}
      />

      <RecordHistoryModal
        show={showAssetHistoryModal}
        fetchData={() => assetApi.getHistory(selectedAsset?.id)}
        onHide={() => {
          setShowAssetHistoryModal(false)
          setSelectedAsset(null)
        }}
        modelName="Asset"
      />

      {/* Creation Modals */}
      <AssetSubCategoryModal
        show={showSubCategoryCreateModal}
        mode="create"
        initialCategoryId={categoryId}
        categories={[category].filter(Boolean)}
        onHide={() => setShowSubCategoryCreateModal(false)}
        onSave={handleSaveSubCategoryCreate}
        submitting={submittingSubCategoryCreate}
      />

      <AssetModal
        show={showAssetCreateModal}
        company={parentCompanyId || category?.company_id || category?.company?.id || category?.company || ''}
        companyName={category?.company_name || ''}
        categoryOptions={[category].filter(Boolean)}
        subCategoryOptions={subCategoriesRows}
        initialCategoryId={categoryId}
        initialCategoryName={category?.name}
        onHide={() => setShowAssetCreateModal(false)}
        onSave={handleSaveAssetCreate}
        submitting={submittingAssetCreate}
      />
    </PageAccessGuard>
  )
}

export default AssetCategoryDetailsPage
