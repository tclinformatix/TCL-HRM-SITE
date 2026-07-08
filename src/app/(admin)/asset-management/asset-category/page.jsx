'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import PageAccessGuard from '@/components/guards/PageAccessGuard'
import PageTitle from '@/components/ui/PageTitle'
import ModuleStateGuard from '@/components/guards/ModuleStateGuard'
import { useModulePermissions } from '@/hooks/useModulePermissions'
import useModuleUtils from '@/hooks/useModuleUtils'
import useModuleFilters from '@/hooks/useModuleFilters'
import useFetchList from '@/hooks/useFetchList'
import { useRecordActions, ModuleActionModals } from '@/hooks/useRecordActions'
import useOpt from '@/hooks/useOpt'
import { useModal } from '@/hooks/useModalView'
import { showToast } from '@/utils/toast'

import { assetCategoryApi } from './utils/assetCategoryApi'
import AssetCategoryFilters from './components/AssetCategoryFilters'
import SmartTableSection from '@/components/table/SmartTableSection'
import { useAssetCategoryTableConfig } from './hooks/useAssetCategoryTableConfig'

import AssetCategoryModal from './modals/AssetCategoryModal'
import AssetCategoryFieldRequirementsModal from './modals/AssetCategoryFieldRequirementsModal'
import AssetCategoryFieldPermissionsModal from './modals/AssetCategoryFieldPermissionsModal'

const FEATURE_NAME = 'asset-category'

const AssetCategoryPage = () => {
  const router = useRouter()
  const [submitting, setSubmitting] = useState(false)

  // ── Permissions ───────────────────────────────────────────────────────────
  const { loading: permissionsLoading, can } = useModulePermissions(FEATURE_NAME, [
    'view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'
  ])

  const { loading: fieldReqPermissionsLoading, can: fieldReqCan } = useModulePermissions('asset-field-requirement', [
    'view', 'create', 'update', 'delete', 'audit-view'
  ])

  // ── Company Selected State ────────────────────────────────────────────────
  const [company, setCompany] = useState('')

  // ── Utils Loader ──────────────────────────────────────────────────────────
  const fetchUtils = useCallback(async (companyId) => {
    const response = await assetCategoryApi.getUtils(companyId || null)
    return response
  }, [])

  const {
    initLoading,
    companies = [],
    asset_depreciation_method: depreciationMethods = {},
    asset_depreciation_convention: conventionChoices = {},
    asset_field_choices: assetFieldChoices = {},
    asset_field_requirement_level: requirementLevels = {},
  } = useModuleUtils(
    fetchUtils,
    {
      companies: [],
      asset_depreciation_method: { default: {}, deps: [company] },
      asset_depreciation_convention: { default: {}, deps: [company] },
      asset_field_choices: { default: {}, deps: [company] },
      asset_field_requirement_level: { default: {}, deps: [company] },
    },
    {
      companyId: company,
      setCompanyId: setCompany,
      urlKey: 'company',
      errorMessage: 'Failed to load asset category options',
    }
  )

  // ── Fetch paginated list ──────────────────────────────────────────────────
  const fetchListFn = useCallback(async (companyId, size, pageNum, filters) => {
    const data = await assetCategoryApi.get(companyId, size, pageNum, filters?.search || undefined)
    return data
  }, [])

  const {
    dataList: categories,
    pagination,
    loading: tableLoading,
    apiError,
    setApiError,
    fetchList: fetchCategories,
  } = useFetchList(fetchListFn, {
    errorMessage: 'Failed to fetch asset categories.',
  })

  // ── URL Filters sync ──────────────────────────────────────────────────────
  const {
    pageNo,
    pageSize,
    searchText,
    setSearchText,
    patchUrl,
    activeFilters,
    activeFilterCount,
    handleClearFilters: handleResetFilter,
    handleCompanyChange,
  } = useModuleFilters({
    selectedCompany: company,
    setSelectedCompany: setCompany,
    filterKeys: [],
    defaultPageSize: 10,
    urlCompanyKey: 'company',
  })

  // Fetch list when parameters change
  useEffect(() => {
    if (company && !initLoading) {
      fetchCategories(company, pageNo, pageSize, activeFilters)
    }
  }, [company, pageNo, pageSize, activeFilters, fetchCategories, initLoading])

  // ── Record actions setup ──────────────────────────────────────────────────
  const recordActions = useRecordActions({
    modelName: 'Asset Category',
    basePath: '/asset-management/asset-category',
    selectedCompany: company,
    urlCompanyKey: 'company',
    deleteApiFn: assetCategoryApi.delete,
    historyApiFn: assetCategoryApi.getHistory,
    modelHistoryApiFn: () => assetCategoryApi.getHistory(null),
    onDeleteSuccess: () => {
      fetchCategories(company, pageNo, pageSize, activeFilters)
    },
    recordLabel: (row) => row?.name,
  })

  // ── Custom modals ─────────────────────────────────────────────────────────
  const [selected, setSelected] = useState(null)
  const [modalMode, setModalMode] = useState('view')

  const categoryModal = useModal()
  const fieldRequirementsModal = useModal()
  const fieldPermissionsModal = useModal()

  // ── Field Requirements State ──────────────────────────────────────────────
  const [requirementsCategory, setRequirementsCategory] = useState(null)
  const [requirementsFields, setRequirementsFields] = useState([])
  const [requirementsList, setRequirementsList] = useState([])
  const [requirementsLoading, setRequirementsLoading] = useState(false)

  // ── Handlers ──────────────────────────────────────────────────────────────
  const handleUpdateFieldRequirement = useCallback(
    async (requirementId, data) => {
      if (!fieldReqCan.update) {
        throw new Error('You do not have permission to update field requirements.')
      }
      await assetCategoryApi.updateFieldRequirement(requirementsCategory.id, requirementId, { requirement: data.requirement })
      setRequirementsList((prev) => prev.map((r) => (r.id === requirementId ? { ...r, ...data } : r)))
    },
    [requirementsCategory, fieldReqCan.update],
  )

  const openRequirementsModal = useCallback(
    async (category, { loadExisting = true } = {}) => {
      setRequirementsCategory(category)
      setRequirementsLoading(true)
      try {
        let fieldChoices = assetFieldChoices

        if (!fieldChoices || Object.keys(fieldChoices).length === 0) {
          const data = await assetCategoryApi.getUtils(company)
          fieldChoices = data.asset_field_choices || {}
        }

        if (loadExisting) {
          const details = await assetCategoryApi.getById(category.id)
          const requirementsList = Array.isArray(details?.asset_field_requirements) ? details.asset_field_requirements : []
          setRequirementsList(requirementsList)
        } else {
          setRequirementsList([])
        }

        const fieldsArray = Object.entries(fieldChoices || {}).map(([key, label]) => ({
          value: key,
          label: label,
        }))
        setRequirementsFields(fieldsArray)
      } catch (err) {
        console.error('Error loading field requirements:', err)
        showToast(err.message || 'Failed to load field requirements.', 'danger')
        setRequirementsList([])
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
      try {
        if (modalMode === 'create') {
          const newCategory = await assetCategoryApi.create(data)
          categoryModal.hide()
          setSelected(null)
          router.push(`/asset-management/asset-category/${newCategory.id}?company=${company}`)
          return
        } else {
          await assetCategoryApi.update(selected.id, data)
          showToast('Asset category updated successfully.', 'success')
          categoryModal.hide()
          setSelected(null)
        }
        fetchCategories(company, pageNo, pageSize, activeFilters)
      } catch (err) {
        showToast(err.message || 'Failed to save asset category.', 'danger')
      } finally {
        setSubmitting(false)
      }
    },
    [modalMode, selected, company, pageNo, pageSize, activeFilters, categoryModal, fetchCategories, router],
  )

  const openModal = useCallback(
    (mode, item = null) => {
      setModalMode(mode)
      setSelected(item)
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

  // Options mapping
  const companyOptions = useOpt(companies, 'id', 'company_name')

  // Table Config
  const { columns, actions } = useAssetCategoryTableConfig({
    depreciationMethods,
    company,
    router,
    can,
    onView: recordActions.handleView,
    onDelete: recordActions.deleteConfirmModal.show,
    onHistory: recordActions.recordHistoryModal.show,
  })

  return (
    <PageAccessGuard featureName={FEATURE_NAME} requiredAction="view">
      <ModuleStateGuard
        apiError={apiError}
        setApiError={setApiError}
        initLoading={permissionsLoading || fieldReqPermissionsLoading || initLoading}
        subName="Asset Management"
        title="Asset Categories"
        message={permissionsLoading || fieldReqPermissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      >
        <PageTitle title="Asset Categories" />

        <Row>
          <Col xl={12}>
            <AssetCategoryFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              canCreate={can.create}
              canAuditViewModel={can.auditViewModel}
              onCreateCategory={() => openModal('create')}
              onOpenHistory={recordActions.modelHistoryModal.show}
            />

            <SmartTableSection
              title="Asset Categories"
              titleIcon="solar:clipboard-list-broken"
              titleBadge={pagination.totalRecords}
              company={company}
              data={categories}
              columns={columns}
              actions={actions}
              pagination={pagination}
              tableLoading={tableLoading}
              searchPlaceholder="Search by Name, Code, Description, Residual, Rate…"
              searchText={searchText}
              onSearchChange={setSearchText}
              pageSize={pageSize}
              onPageSizeChange={(size) => patchUrl({ page_size: String(size), page: '1' })}
              onPageChange={(p) => patchUrl({ page: String(p) })}
              onRowClick={recordActions.handleView}
              rowClassName="entity-list-row cursor-pointer"
              emptyText="No Asset Categories Found."
              selectCompanyText="Select A Company To Load Asset Categories."
            />
          </Col>
        </Row>

        <AssetCategoryModal
          show={categoryModal.open}
          mode={modalMode}
          item={selected}
          onHide={() => {
            categoryModal.hide()
            setSelected(null)
          }}
          onSave={handleSave}
          submitting={submitting}
          depreciationMethods={depreciationMethods}
          conventionChoices={conventionChoices}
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
          can={fieldReqCan}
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

        <ModuleActionModals recordActions={recordActions} />
      </ModuleStateGuard>
    </PageAccessGuard>
  )
}

export default AssetCategoryPage
