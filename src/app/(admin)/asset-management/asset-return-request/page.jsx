'use client'

import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import { Col, Row } from 'react-bootstrap'
import AssetReturnrequestFilters from './components/AssetReturnrequestFilters'
import { useCallback, useMemo, useState } from 'react'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import { assetReturnRequestApi } from './utils/assetReturnRequest'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import { useSearchParams } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'
import { usePagePermissions } from '@/hooks/usePermissions'
import LoadingComponent from '@/components/LoadingComponent'
import { useModal } from '@/hooks/useModalView'
import AssetReturnRequestTableSelection from './components/AssetReturnRequestTableSelection'
import { EMPTY_PAGINATION } from '@/utils/pagination'

function AssetReturnRequestPage() {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const [categories, setCategories] = useState([])
  const [category, setCategory] = useState(searchParams.get('category'))
  const [subcategories, setSubcategories] = useState([])
  const [subcategory, setSubcategory] = useState(searchParams.get('subcategory'))
  const [statuses, setStatuses] = useState([])
  const [status, setStatus] = useState(searchParams.get('status'))
  const [initLoading, setInitLoading] = useState(true)
  const [modelHistoryData, setModelHistoryData] = useState(null)
  const [tableLoading, setTableLoading] = useState(false)
  const [searchText, setSearchText] = useState(searchParams.get('search') || '')
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)

  const loadUtilsData = useCallback(async (companyId, categoryId = null) => {
    if (!companyId) {
      setCategories([])
      setSubcategories([])
      setStatuses([])
      setCategory(null)
      setSubcategory(null)
      setStatus(null)
      setSearchText('')
      return
    }
    try {
      const data = await assetReturnRequestApi.getUtils(companyId, categoryId)
      setCategories(data.categories || [])
      setSubcategories(data.sub_categories || [])
      const statusMap = data.status || {}
      const statusArray = Object.entries(statusMap).map(([key, value]) => ({
        id: key, // This becomes "PENDING", "APPROVED", etc.
        name: value, // This becomes "Pending", "Approved", etc.
      }))

      setStatuses(statusArray)
    } catch (err) {
      setCategories([])
      setSubcategories([])
      setStatuses([])
      showToast(err.message || 'Failed to load filter options', 'error')
    }
  }, [])

  const {
    companies,
    companyId: company,
    handleCompanyChange,
    loading: companyLoading,
  } = useCompanyFilter(
    async () => {
      const data = await assetReturnRequestApi.getUtils()
      setInitLoading(false)
      return data?.companies || []
    },
    {
      onCompanySelected: (id) => {
        loadUtilsData(id)
      },
    },
  )

  const modelHistoryModal = useModal()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-return-request', [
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

  const handleCategoryChange = useCallback(
    async (categoryId) => {
      setCategory(categoryId)
      setSubcategories([]) // Clear subcategories when category changes
      setSubcategory(null) // Clear selected subcategory
      setSearchText('') // Clear search text when category changes
      patchUrl({ category: categoryId || '' }, ['subcategory']) // Update URL and remove subcategory param
      await loadUtilsData(company, categoryId) // Reload utils to get subcategories for the selected category
    },
    [company, loadUtilsData],
  )

  const handleSubcategoryChange = useCallback((subcategoryId) => {
    setSubcategory(subcategoryId)
    setSearchText('') // Clear search text when subcategory changes
    patchUrl({ subcategory: subcategoryId || '' })
  }, [])

  const handleStatusChange = useCallback((status) => {
    setStatus(status)
    patchUrl({ status: status || '' })
  }, [])

  const handleResetFilter = useCallback(async () => {
    patchUrl({}, ['category', 'subcategory', 'status'], [setCategory(null), setSubcategory(null), setStatus(null), setSearchText('')])
    await loadUtilsData(company)
  }, [])

  const handleReturnAsset = useCallback(() => {}, [])

  const handleOpenModelHistory = useCallback(async () => {
    try {
      const data = await assetReturnRequestApi.getModelHistory()
      setModelHistoryData(data)
      modelHistoryModal.open()
    } catch (error) {
      showToast('Failed to load model history', 'error')
    }
  }, [])

  const handleSearchChange = useCallback((text) => {
    patchUrl('search', text, setSearchText)
  }, [])

  const handleClearSearch = useCallback(() => {
    patchUrl('search', '', setSearchText)
  }, [])

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const categoryOptions = useOpt(categories, 'id', 'name')
  const subcategoryOptions = useOpt(subcategories, 'id', 'name')
  const statusOptions = useOpt(statuses, 'id', 'name')

  const canResetFilter = useMemo(() => {
    return !!(category || subcategory || status)
  }, [category, subcategory, status])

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
    <PageAccessGuard featureName="asset-return-request" requiredAction="view">
      <>
        <PageTitle subName="Asset Return Request" title="Asset Return Request" />
        <Row>
          <Col md={12}>
            <AssetReturnrequestFilters
              companyOptions={companyOptions}
              company={company}
              handleCompanyChange={handleCompanyChange}
              // disabled={}
              categoryOptions={categoryOptions}
              category={category}
              handleCategoryChange={handleCategoryChange}
              subcategoryOptions={subcategoryOptions}
              subcategory={subcategory}
              handleSubcategoryChange={handleSubcategoryChange}
              statusOptions={statusOptions}
              status={status}
              handleStatusChange={handleStatusChange}
              handleResetFilter={handleResetFilter}
              canResetFilter={canResetFilter}
              canCreate={can.create}
              handleReturnAsset={handleReturnAsset}
              canAuditViewModel={can.auditViewModel}
              handleOpenModelHistory={handleOpenModelHistory}
              modelHistoryData={modelHistoryData}
              modelHistoryOpen={modelHistoryModal.open}
              modelHistoryShow={modelHistoryModal.show}
              modelHistoryHide={modelHistoryModal.hide}
            />
          </Col>

          <Col md={12}>
            <AssetReturnRequestTableSelection
              company={company}
              tableLoading={tableLoading}
              pagination={pagination}
              searchText={searchText}
              handleSearchChange={handleSearchChange}
              handleClearSearch={handleClearSearch}
            />
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default AssetReturnRequestPage
