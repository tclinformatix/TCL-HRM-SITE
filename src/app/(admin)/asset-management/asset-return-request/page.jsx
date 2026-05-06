'use client'

import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import { Col, Row } from 'react-bootstrap'
import AssetReturnrequestFilters from './components/AssetReturnrequestFilters'
import { useCallback, useState } from 'react'
import useCompanyFilter from '@/hooks/useCompanyFilter'
import { assetReturnRequestApi } from './utils/assetReturnRequest'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import { useSearchParams } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'

function AssetReturnRequestPage() {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()
  const [disabled, setDisabled] = useState(false)
  const [categories, setCategories] = useState([])
  const [category, setCategory] = useState(searchParams.get('category'))
  const [subcategories, setSubcategories] = useState([])
  const [subcategory, setSubcategory] = useState(searchParams.get('subcategory'))
  const [statuses, setStatuses] = useState([])
  const [status, setStatus] = useState(searchParams.get('status'))

  const loadUtilsData = useCallback(async (companyId, categoryId = null) => {
    if (!companyId) {
      setCategories([])
      setSubcategories([])
      setStatuses([])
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
      return data?.companies || []
    },
    {
      onCompanySelected: (id) => loadUtilsData(id),
    },
  )

  const handleCategoryChange = useCallback(
    async (categoryId) => {
      setCategory(categoryId)
      setSubcategories([]) // Clear subcategories when category changes
      patchUrl({ category: categoryId || '' }, ['subcategory']) // Update URL and remove subcategory param
      await loadUtilsData(company, categoryId) // Reload utils to get subcategories for the selected category
    },
    [company, loadUtilsData],
  )

  const handleSubcategoryChange = useCallback((subcategoryId) => {
    setSubcategory(subcategoryId)
    patchUrl({ subcategory: subcategoryId || '' })
  }, [])

  const handleStatusChange = useCallback((status) => {
    setStatus(status)
    patchUrl({ status: status || '' })
  }, [])

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const categoryOptions = useOpt(categories, 'id', 'name')
  const subcategoryOptions = useOpt(subcategories, 'id', 'name')
  const statusOptions = useOpt(statuses, 'id', 'name')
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
              disabled={disabled}
              categoryOptions={categoryOptions}
              category={category}
              handleCategoryChange={handleCategoryChange}
              subcategoryOptions={subcategoryOptions}
              subcategory={subcategory}
              handleSubcategoryChange={handleSubcategoryChange}
              statusOptions={statusOptions}
              status={status}
              handleStatusChange={handleStatusChange}
            />
          </Col>

          <Col md={12}>
            <p>Asset Return Request Table Content</p>
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default AssetReturnRequestPage
