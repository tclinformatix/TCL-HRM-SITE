'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Badge, Card, CardBody, CardHeader, Col, Form, Row, Table, Collapse } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import { useParams, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import LoadingComponent from '@/components/ui/LoadingComponent'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import { assetSubCategoryApi } from '../utils/assetSubCategoryApi'
import { showToast } from '@/utils/toast'
import useUrlFilter from '@/hooks/useUrlFilter'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import SmartTableSection from '@/components/table/SmartTableSection'
import useModulePermissions from '@/hooks/useModulePermissions'
import { useAssetTableConfig } from '../../asset/hooks/useAssetTableConfig'
import { assetApi } from '../../asset/utils/assetApi'
import { authManager } from '@/utils/secureTokenManager'
import AssetModal from '../../asset/modals/AssetModal'
import DetailsPageHeader from '@/components/details/DetailsPageHeader'
import DetailsCard, { DetailsField, DetailsFormField } from '@/components/details/DetailsCard'
import AccessDeniedView from '@/components/guards/AccessDeniedView'

const EMPTY_EDIT_FORM = {
  name: '',
  description: '',
}

const DEFAULT_LEVELS = {
  OPTIONAL: 'Optional',
  REQUIRED: 'Required',
  HIDDEN: 'Hidden',
}

const normalizeChoices = (utils) => {
  const source =
    utils?.asset_field_choices || utils?.field_choices || utils?.asset_sub_category_field_choices || utils?.asset_fields || utils?.fields || {}

  if (Array.isArray(source)) {
    return source
      .map((item) => {
        const value = String(item?.value ?? item?.id ?? item?.field_name ?? item ?? '').trim()
        const label = String(item?.label ?? item?.name ?? item?.field_label ?? item?.field_name ?? item ?? '').trim()
        if (!value) return null
        return { value, label: label || value }
      })
      .filter(Boolean)
  }

  return Object.entries(source).map(([value, label]) => ({ value, label }))
}

const normalizeRequirementLevels = (utils) => {
  return utils?.asset_field_requirement_level || utils?.field_requirement_level || utils?.requirement_levels || {}
}

const AssetSubCategoryDetailsPage = (props) => {
  const params = useParams()
  const router = useRouter()
  const searchParams = useSearchParams()
  const subCategoryId = params?.id
  const patchUrl = useUrlFilter()

  // Prefer company id from URL query params to avoid inferring from detail payload.
  const parentCompanyId =
    searchParams?.get('company_id') ||
    searchParams?.get('companyId') ||
    props?.companyId ||
    props?.company_id ||
    props?.searchParams?.company_id ||
    props?.searchParams?.companyId

  const { loading: permissionsLoading, can: subCategoryCan } = useModulePermissions('asset-sub-category', [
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

  const [subCategory, setSubCategory] = useState(null)
  const [categories, setCategories] = useState([])
  const [requirementLevels, setRequirementLevels] = useState({})
  const [requirementsFields, setRequirementsFields] = useState([])
  const [requirementsList, setRequirementsList] = useState([])
  const [inheritedRequirements, setInheritedRequirements] = useState([])
  const [defaultCompanyId, setDefaultCompanyId] = useState(null)
  const [isFieldReqCollapsed, setIsFieldReqCollapsed] = useState(true)

  const handleBack = useCallback(() => {
    const companyId = parentCompanyId || subCategory?.company_id || subCategory?.company?.id || subCategory?.company || ''
    const params = new URLSearchParams()
    if (companyId) params.set('company', String(companyId))
    router.push(`/asset-management/asset-sub-category?${params.toString()}`)
  }, [parentCompanyId, subCategory, router])

  const handleDeleteSuccess = useCallback(() => {
    const companyId = parentCompanyId || subCategory?.company_id || subCategory?.company?.id || subCategory?.company || ''
    const params = new URLSearchParams()
    if (companyId) params.set('company', String(companyId))
    router.push(`/asset-management/asset-sub-category?${params.toString()}`)
  }, [parentCompanyId, subCategory, router])

  const [pageLoading, setPageLoading] = useState(true)
  const [editMode, setEditMode] = useState(false)
  const [editForm, setEditForm] = useState(EMPTY_EDIT_FORM)
  const [savingEdit, setSavingEdit] = useState(false)
  const [savingRequirementId, setSavingRequirementId] = useState(null)
  const [deletingRequirementId, setDeletingRequirementId] = useState(null)
  const [addingRequirement, setAddingRequirement] = useState(false)
  const [newRequirement, setNewRequirement] = useState({ field_name: '', requirement: 'OPTIONAL' })
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [itemToDelete, setItemToDelete] = useState(null)
  const [showHistoryModal, setShowHistoryModal] = useState(false)
  const [historyItem, setHistoryItem] = useState(null)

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
      const companyId = subCategory?.company
      if (!companyId || !subCategoryId) return
      setAssetsTableLoading(true)
      try {
        const data = await assetSubCategoryApi.getAssetsBySubCategory(companyId, subCategoryId, { pageSize: size, page: page, filters: { search } })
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
    [subCategoryId, parentCompanyId, subCategory, defaultCompanyId],
  )

  useEffect(() => {
    const companyId = parentCompanyId || subCategory?.company_id || subCategory?.company?.id || subCategory?.company || defaultCompanyId || null
    if (subCategory && companyId && !hasFetchedAssets.current) {
      hasFetchedAssets.current = true
      fetchAssets(1, assetsPageSize, '')
    }
  }, [subCategory, parentCompanyId, defaultCompanyId, assetsPageSize, fetchAssets])

  useEffect(() => {
    clearTimeout(assetsSearchTimerRef.current)

    if (!subCategory) return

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
  }, [assetsSearchText, fetchAssets, assetsPageSize, subCategory])

  // ── Asset Permissions and Action Modals States ────────────────────────────
  const { can: assetCan } = useModulePermissions('asset', ['view', 'create', 'update', 'delete', 'audit-view'])
  const [selectedAsset, setSelectedAsset] = useState(null)
  const [showAssetDeleteModal, setShowAssetDeleteModal] = useState(false)
  const [showAssetHistoryModal, setShowAssetHistoryModal] = useState(false)
  const [deletingAsset, setDeletingAsset] = useState(false)
  const [assetDeleteError, setAssetDeleteError] = useState('')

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

  // ── Asset Creation Modal States ───────────────────────────────────────────
  const [showAssetCreateModal, setShowAssetCreateModal] = useState(false)
  const [submittingAssetCreate, setSubmittingAssetCreate] = useState(false)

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

  const { columns: assetColumns, actions: assetActions } = useAssetTableConfig({
    can: assetCan,
    setSelectedAsset,
    setDeleteError: setAssetDeleteError,
    setShowDeleteModal: setShowAssetDeleteModal,
    recordHistory: {
      show: () => setShowAssetHistoryModal(true),
    },
    router,
    company: parentCompanyId || subCategory?.company_id || subCategory?.company?.id || subCategory?.company || defaultCompanyId || '',
  })

  const categoryMap = useMemo(() => {
    const map = {}
    categories.forEach((item) => {
      map[String(item.id)] = item.name
    })
    return map
  }, [categories])

  const subCategoryCategoryId = subCategory?.category_id 

  const parentCategoryForRequirements = useMemo(() => {
    const categoryId = subCategoryCategoryId
    if (!categoryId) return null

    const fallbackName =
      subCategory?.category_name ||
      subCategory?.category_details?.name ||
      subCategory?.category_details?.category_name ||
      subCategory?.asset_category_name ||
      null

    return {
      id: categoryId,
      name: categoryMap[categoryId] || fallbackName || `#${categoryId}`,
    }
  }, [subCategoryCategoryId, subCategory, categoryMap])

  const filteredRequirementFields = useMemo(() => {
    const usedValues = new Set()

      ;[...requirementsList, ...inheritedRequirements].forEach((item) => {
        const raw = String(item?.field_name || item?.field || item?.asset_field || '')
          .trim()
          .toLowerCase()
        if (!raw) return

        const matched = requirementsFields.find((option) => {
          const valueKey = String(option?.value || '')
            .trim()
            .toLowerCase()
          const labelKey = String(option?.label || '')
            .trim()
            .toLowerCase()
          return raw === valueKey || raw === labelKey
        })

        if (matched?.value !== undefined && matched?.value !== null) {
          usedValues.add(String(matched.value))
        }
      })

    return requirementsFields.filter((option) => {
      const optionValue = String(option?.value || '')
      const selectedValue = String(newRequirement.field_name || '')
      if (selectedValue && optionValue === selectedValue) return true
      return !usedValues.has(optionValue)
    })
  }, [requirementsFields, requirementsList, inheritedRequirements, newRequirement.field_name])

  const loadSubCategory = useCallback(async () => {
    if (!subCategoryId) return
    setPageLoading(true)
    try {
      const details = await assetSubCategoryApi.getById(subCategoryId)
      setSubCategory(details)
      setEditForm({
        name: details?.name ?? '',
        description: details?.description ?? '',
      })

      const companyId = details?.company_id || details?.company?.id || details?.company || null
      if (companyId && !parentCompanyId) {
        patchUrl('company_id', companyId)
      }
      setRequirementsList(Array.isArray(details?.asset_sub_category_field_requirements) ? details.asset_sub_category_field_requirements : [])
      setInheritedRequirements(Array.isArray(details?.inherited_field_requirements) ? details.inherited_field_requirements : [])

      const companyCandidates = [
        parentCompanyId,
        details?.company_id,
        details?.company?.id,
        details?.company,
        details?.company_details?.id,
        details?.category_details?.company_id,
        details?.asset_category_details?.company_id,
      ].filter((value) => value !== undefined && value !== null && value !== '')

      const uniqueCompanyCandidates = [...new Set(companyCandidates)]
      const utilsCandidates = [...uniqueCompanyCandidates, null]

      let resolvedChoices = []
      let resolvedLevels = {}
      let resolvedCategories = []

      for (const companyId of utilsCandidates) {
        try {
          const utils = await assetSubCategoryApi.getUtils(companyId)
          const choices = normalizeChoices(utils)
          const levels = normalizeRequirementLevels(utils)
          const categories = Array.isArray(utils?.categories) ? utils.categories : []

          if (Array.isArray(utils?.companies) && utils.companies.length > 0) {
            setDefaultCompanyId(utils.companies[0].id)
          }

          if (Object.keys(resolvedLevels).length === 0 && Object.keys(levels || {}).length > 0) {
            resolvedLevels = levels
          }

          if (resolvedCategories.length === 0 && categories.length > 0) {
            resolvedCategories = categories
          }

          if (choices.length > 0) {
            resolvedChoices = choices
            if (Object.keys(levels || {}).length > 0) resolvedLevels = levels
            if (categories.length > 0) resolvedCategories = categories
            break
          }
        } catch {
          // Continue trying with the next company candidate.
        }
      }

      setCategories(resolvedCategories)
      setRequirementLevels(resolvedLevels)
      setRequirementsFields(resolvedChoices)
    } catch (err) {
      showToast(err.message || 'Failed to load asset sub-category details.', 'danger')
    } finally {
      setPageLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subCategoryId, parentCompanyId])

  useEffect(() => {
    loadSubCategory()
  }, [loadSubCategory])

  useEffect(() => {
    if (Object.keys(requirementLevels).length === 0) return
    setNewRequirement((prev) => {
      if (prev.requirement) return prev
      const [firstLevel] = Object.keys(requirementLevels)
      return { ...prev, requirement: firstLevel || 'OPTIONAL' }
    })
  }, [requirementLevels])

  const handleCancelEdit = useCallback(() => {
    setEditMode(false)
    setEditForm({
      name: subCategory?.name ?? '',
      description: subCategory?.description ?? '',
    })
  }, [subCategory])

  const handleSaveInlineEdit = useCallback(async () => {
    if (!editForm.name.trim()) {
      showToast('Sub category name is required.', 'danger')
      return
    }

    const payload = {}
    if (editForm.name.trim() !== (subCategory?.name || '')) payload.name = editForm.name.trim()
    if (editForm.description.trim() !== (subCategory?.description || '')) payload.description = editForm.description.trim()

    if (Object.keys(payload).length === 0) {
      setEditMode(false)
      return
    }

    setSavingEdit(true)
    try {
      await assetSubCategoryApi.update(subCategoryId, payload)
      showToast('Asset sub-category updated successfully.', 'success')
      setEditMode(false)
      await loadSubCategory()
    } catch (err) {
      showToast(err.message || 'Failed to update asset sub-category.', 'danger')
    } finally {
      setSavingEdit(false)
    }
  }, [editForm, subCategory, subCategoryId, loadSubCategory])

  const handleAddFieldRequirement = useCallback(
    async (data) => {
      console.log('handleAddFieldRequirement called with data:', data)
      const matchedCategory = categories.find((category) => String(category?.id) === String(subCategoryCategoryId || ''))
      console.log('matchedCategory:', matchedCategory)

      const companyIdCandidates = [
        parentCompanyId,
        subCategory?.company_id,
        subCategory?.company?.id,
        typeof subCategory?.company === 'object' ? subCategory?.company?.id : subCategory?.company,
        subCategory?.company_details?.id,
        subCategory?.category_details?.company_id,
        subCategory?.asset_category_details?.company_id,
        matchedCategory?.company_id,
        matchedCategory?.company?.id,
        typeof matchedCategory?.company === 'object' ? matchedCategory?.company?.id : matchedCategory?.company,
        defaultCompanyId,
      ]

      let companyId = companyIdCandidates.find((value) => value !== undefined && value !== null && value !== '') || null
      if (!companyId) {
        companyId = authManager.getUserField('company_id') || null
      }
      console.log('Resolved companyId:', companyId)

      const payload = {
        field_name: data.field_name,
        requirement: data.requirement,
        company_id: companyId,
      }

      console.log('Making API call with payload:', payload)
      const result = await assetSubCategoryApi.setFieldRequirement(subCategoryId, payload)
      console.log('API call result:', result)

      setRequirementsList((prev) => {
        const index = prev.findIndex((item) => item.id === result.id)
        if (index >= 0) {
          const next = [...prev]
          next[index] = result
          return next
        }
        return [...prev, result]
      })
      return result
    },
    [parentCompanyId, subCategory, subCategoryId, categories, subCategoryCategoryId, defaultCompanyId],
  )

  const handleAddRequirementInline = useCallback(async () => {
    if (!fieldReqCan.create) {
      showToast('You do not have permission to create field requirements.', 'danger')
      return
    }
    console.log('handleAddRequirementInline clicked!')
    console.log('newRequirement:', newRequirement)

    if (!newRequirement.field_name) {
      console.log('Early return: !newRequirement.field_name')
      showToast('Select a field first.', 'danger')
      return
    }

    const duplicate = [...requirementsList, ...inheritedRequirements].some((item) => {
      const raw = String(item.field_name || item.field || item.asset_field || '')
        .trim()
        .toLowerCase()
      const selected = String(newRequirement.field_name || '')
        .trim()
        .toLowerCase()
      return raw === selected
    })
    console.log('duplicate check result:', duplicate)

    if (duplicate) {
      console.log('Early return: duplicate found')
      showToast('This field is already configured.', 'danger')
      return
    }

    setAddingRequirement(true)
    try {
      await handleAddFieldRequirement(newRequirement)
      console.log('handleAddFieldRequirement completed successfully')
      const [firstLevel] = Object.keys(requirementLevels)
      setNewRequirement({ field_name: '', requirement: firstLevel || 'OPTIONAL' })
      showToast('Field requirement added.', 'success')
    } catch (err) {
      console.error('Error in handleAddRequirementInline:', err)
      showToast(err.message || 'Failed to add field requirement.', 'danger')
    } finally {
      setAddingRequirement(false)
    }
  }, [newRequirement, requirementsList, inheritedRequirements, handleAddFieldRequirement, requirementLevels, fieldReqCan.create])

  const handleUpdateFieldRequirement = useCallback(
    async (requirementId, data) => {
      if (!fieldReqCan.update) {
        showToast('You do not have permission to update field requirements.', 'danger')
        return
      }
      setSavingRequirementId(requirementId)
      try {
        const updated = await assetSubCategoryApi.updateFieldRequirement(subCategoryId, requirementId, {
          requirement: data.requirement,
        })
        setRequirementsList((prev) => prev.map((item) => (item.id === requirementId ? { ...item, ...updated } : item)))
        showToast('Field requirement updated successfully.', 'success')
        return updated
      } catch (err) {
        showToast(err.message || 'Failed to update field requirement.', 'danger')
      } finally {
        setSavingRequirementId(null)
      }
    },
    [subCategoryId, fieldReqCan.update],
  )

  const handleDeleteFieldRequirement = useCallback(
    async (requirementId) => {
      await assetSubCategoryApi.deleteFieldRequirement(subCategoryId, requirementId)
      setRequirementsList((prev) => prev.filter((item) => item.id !== requirementId))
    },
    [subCategoryId],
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
        title="Asset Sub Category Details"
        message={permissionsLoading || fieldReqPermissionsLoading ? 'Checking Permissions...' : 'Loading details...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-sub-category" requiredAction="view">
      <PageTitle title={editMode ? 'Edit Asset Sub Category' : 'Asset Sub Category Details'} />

      <DetailsPageHeader
        record={{
          ...subCategory,
          name: subCategory?.name,
        }}
        can={subCategoryCan}
        api={assetSubCategoryApi}
        modelName="Asset Sub Category"
        isEditing={editMode}
        setIsEditing={setEditMode}
        onSubmitEdit={handleSaveInlineEdit}
        onCancelEdit={handleCancelEdit}
        onBack={handleBack}
        showDelete={subCategoryCan?.delete}
        onDeleteSuccess={handleDeleteSuccess}
        historyFetchData={() => assetSubCategoryApi.getHistory(subCategoryId)}
        submitting={savingEdit}
        saveDisabled={!editForm.name.trim()}
      />

      <Row className="g-3">
        <Col lg={12}>
          <DetailsCard
            title="Sub Category Specifications"
            isEditing={editMode}
            editContent={
              <Form onSubmit={(e) => { e.preventDefault(); handleSaveInlineEdit(); }}>
                <Row className="g-3">
                  <DetailsFormField
                    label="Sub Category Name"
                    required
                    type="text"
                    value={editForm.name}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, name: e.target.value }))}
                    disabled={savingEdit}
                    xl={6}
                    lg={6}
                    sm={12}
                  />
                  <DetailsFormField
                    label="Category"
                    type="text"
                    value={parentCategoryForRequirements?.name || '-'}
                    disabled
                    xl={6}
                    lg={6}
                    sm={12}
                  />
                  <DetailsFormField
                    label="Description"
                    type="textarea"
                    rows={3}
                    value={editForm.description}
                    onChange={(e) => setEditForm((prev) => ({ ...prev, description: e.target.value }))}
                    disabled={savingEdit}
                    xl={12}
                    lg={12}
                    sm={12}
                  />
                </Row>
              </Form>
            }
          >
            <DetailsField label="Sub Category Name" value={subCategory?.name || '—'} xl={4} lg={4} sm={6} xs={6} />
            <DetailsField label="Category" value={parentCategoryForRequirements?.name || '—'} xl={4} lg={4} sm={6} xs={6} />
            <DetailsField label="Code Prefix" value={subCategory?.code_prefix || '—'} xl={4} lg={4} sm={6} xs={6} />
            {subCategory?.description && (
              <DetailsField label="Description" value={subCategory.description} xl={12} lg={12} sm={12} xs={12} />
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
                <Row className="g-4">
                  <Col lg={6} md={12} className="border-lg-end pe-lg-4 pb-3 pb-lg-0">
                    <div className="d-flex align-items-center gap-2 flex-wrap mb-2 ps-2">
                      <span className="fw-semibold text-muted fs-13">Inherited From Category:</span>
                      {parentCategoryForRequirements && (
                        <AppButton
                          as="a"
                          variant="link"
                          size="sm"
                          className="p-0 text-decoration-none lh-sm fs-13"
                          href={
                            parentCategoryForRequirements.id ? `/asset-management/asset-category/${parentCategoryForRequirements.id}` : undefined
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Open category: ${parentCategoryForRequirements.name}`}>
                          {parentCategoryForRequirements.name}
                          <IconifyIcon icon="solar:arrow-right-up-linear" className="ms-1" />
                        </AppButton>
                      )}
                    </div>
                    {inheritedRequirements.length === 0 ? (
                      <span className="text-muted ps-2 fs-13">No inherited requirements available.</span>
                    ) : (
                      <div className="table-responsive">
                        <Table hover size="sm" className="mb-0 align-middle">
                          <thead className="bg-light">
                            <tr>
                              <th className="text-muted ps-2 py-2">Field Name</th>
                              <th style={{ width: 360 }} className="text-muted py-2">Requirement</th>
                            </tr>
                          </thead>
                          <tbody>
                            {inheritedRequirements.map((item) => (
                              <tr key={`inherited-${item.id}`}>
                                <td className="ps-2 py-2 text-dark fw-medium fs-13">{item.field_name || '-'}</td>
                                <td className="py-2">
                                  <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal">
                                    {requirementLevels[String(item.requirement).toUpperCase()] || item.requirement || '-'}
                                  </Badge>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      </div>
                    )}
                  </Col>
                  <Col lg={6} md={12} className="ps-lg-4">
                    <div className="d-flex align-items-center mb-2 ps-2">
                      <span className="fw-semibold text-muted fs-13">Sub Category Specific Requirements:</span>
                    </div>
                    <div className="table-responsive">
                      <Table hover size="sm" className="mb-0 align-middle">
                        <thead className="bg-light">
                          <tr>
                            <th className="text-muted ps-2 py-2">Field Name</th>
                            <th style={{ width: 260 }} className="text-muted py-2">Requirement</th>
                            {(fieldReqCan.update || fieldReqCan.delete || fieldReqCan.auditView) && (
                              <th style={{ width: 100 }} className="text-muted pe-2 py-2">Action</th>
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {requirementsList.map((item) => (
                            <tr key={item.id}>
                              <td className="ps-2 py-2 text-dark fw-medium fs-13">{item.field_name || item.field || '-'}</td>
                              <td className="py-2">
                                {fieldReqCan.update ? (
                                  <Form.Select
                                    value={(item.requirement || 'OPTIONAL').toUpperCase()}
                                    onChange={(e) => handleUpdateFieldRequirement(item.id, { requirement: e.target.value })}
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
                                        title="View requirement history"
                                      />
                                    )}
                                    {fieldReqCan.delete && (
                                      <AppButton
                                        variant="soft-danger"
                                        size="sm"
                                        icon="solar:trash-bin-minimalistic-broken"
                                        loading={deletingRequirementId === item.id}
                                        onClick={() => confirmDeleteRequirement(item)}
                                        disabled={deletingRequirementId === item.id || savingRequirementId === item.id}
                                        title="Delete requirement"
                                      />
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
                                    disabled={addingRequirement || !newRequirement.field_name || deletingRequirementId !== null}
                                  />
                                </div>
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </Table>
                    </div>
                  </Col>
                </Row>
              )}
              </CardBody>
              </div>
            </Collapse>
          </Card>
        </Col>
      </Row>

      <Row className="mt-4">
        <Col xl={12}>
          <h5 className="mb-3 fw-semibold">Assets Of Sub Category: {subCategory?.name || '-'}</h5>
          <SmartTableSection
            title="Assets Of Sub Category"
            titleIcon="solar:clipboard-list-broken"
            titleBadge={assetsPagination.totalRecords}
            collapsible
            company={parentCompanyId || subCategory?.company_id || subCategory?.company?.id || subCategory?.company || defaultCompanyId || null}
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
            onPageChange={(page) => fetchAssets(page, assetsPageSize, activeAssetsSearch.current)}
            onRowClick={(row) => {
              const companyId =
                parentCompanyId || subCategory?.company_id || subCategory?.company?.id || subCategory?.company || defaultCompanyId || null
              router.push(`/asset-management/asset/${row.id}?company_id=${companyId}&from=asset-sub-category&source_id=${subCategoryId}`)
            }}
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
        itemName={itemToDelete?.field_name || itemToDelete?.field || ''}
        submitting={deletingRequirementId === itemToDelete?.id}
        error=""
      />

      <RecordHistoryModal
        show={showHistoryModal}
        fetchData={() => assetSubCategoryApi.getFieldRequirementHistory(historyItem?.id)}
        onHide={() => {
          setShowHistoryModal(false)
          setHistoryItem(null)
        }}
        modelName="Asset Sub Category Field Requirement"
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
      <AssetModal
        show={showAssetCreateModal}
        company={parentCompanyId || subCategory?.company_id || subCategory?.company?.id || subCategory?.company || defaultCompanyId || ''}
        companyName={subCategory?.company_name || ''}
        categoryOptions={categories}
        subCategoryOptions={[subCategory].filter(Boolean)}
        initialCategoryId={subCategoryCategoryId}
        initialCategoryName={subCategory?.category_name || subCategory?.category_details?.name}
        initialSubCategoryId={subCategoryId}
        initialSubCategoryName={subCategory?.name}
        onHide={() => setShowAssetCreateModal(false)}
        onSave={handleSaveAssetCreate}
        submitting={submittingAssetCreate}
      />
    </PageAccessGuard>
  )
}

export default AssetSubCategoryDetailsPage
