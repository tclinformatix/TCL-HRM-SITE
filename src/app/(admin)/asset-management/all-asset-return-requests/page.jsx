'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { useRouter, useSearchParams, usePathname } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import { usePagePermissions } from '@/hooks/usePermissions'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import { assetReturnRequestApi } from './utils/assetReturnRequestApi'
import AssetReturnRequestFilters from './components/AssetReturnRequestFilters'

const AllAssetReturnRequestsPage = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-return-request', ['view'])

  // Get filter values from search params for persistence
  const status = searchParams.get('status') || ''
  const categoryId = searchParams.get('category_id') || ''
  const subCategoryId = searchParams.get('sub_category_id') || ''
  const assignmentId = searchParams.get('assignment_id') || ''
  const search = searchParams.get('search') || ''

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [initLoading, setInitLoading] = useState(true)
  
  const [statusFilterOptions, setStatusFilterOptions] = useState([])
  const [categoryOptions, setCategoryOptions] = useState([])
  const [subCategoryOptions, setSubCategoryOptions] = useState([])
  const [assignmentOptions, setAssignmentOptions] = useState([])

  const loadOptions = useCallback(async (companyId, catId = null) => {
    if (!companyId) {
      setCategoryOptions([])
      setSubCategoryOptions([])
      setStatusFilterOptions([])
      setAssignmentOptions([])
      return
    }
    try {
      // Always fetch base options (categories, status) if they haven't been loaded
      // or if we are doing a fresh company load
      if (!catId) {
        const data = await assetReturnRequestApi.getUtils({ company_id: companyId })
        setCategoryOptions(data.categories || [])
        const statusList = Object.entries(data.status || {}).map(([id, name]) => ({ value: id, label: name }))
        setStatusFilterOptions(statusList)
        
        // If there's a category in the URL but we just loaded the company, 
        // we also need to load sub-categories for that category
        const urlCatId = searchParams.get('category_id')
        if (urlCatId) {
          const subData = await assetReturnRequestApi.getUtils({ company_id: companyId, category_id: urlCatId })
          setSubCategoryOptions(subData.sub_categories || [])
          setAssignmentOptions(subData.assignments || [])
        } else {
          setSubCategoryOptions([])
          setAssignmentOptions([])
        }
      } else {
        // Just updating sub-categories/assignments for a specific category change
        const data = await assetReturnRequestApi.getUtils({ company_id: companyId, category_id: catId })
        setSubCategoryOptions(data.sub_categories || [])
        setAssignmentOptions(data.assignments || [])
      }
    } catch (err) {
      showToast(err.message || 'Failed to load options.', 'danger')
    }
  }, [searchParams])

  // ── Bootstrap: load companies, auto-select first (Matches Asset/Category pattern) ──
  useEffect(() => {
    ;(async () => {
      try {
        const data = await assetReturnRequestApi.getUtils({})
        const list = data.companies || []
        setCompanies(list)
        
        if (list.length > 0) {
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          let targetCompanyId = urlCompanyId

          if (!targetCompanyId || !list.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = list[0].id.toString()
          }

          setCompany(targetCompanyId)
          
          // Initial load of options based on URL
          await loadOptions(targetCompanyId)

          if (!urlCompanyId) {
            const params = new URLSearchParams(searchParams.toString())
            params.set('company', targetCompanyId)
            router.replace(`${pathname}?${params.toString()}`)
          }
        }
      } catch (err) {
        showToast(err.message || 'Failed to load companies.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, [loadOptions, pathname, router, searchParams])

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const filterCategoryOptions = useOpt(categoryOptions, 'id', 'name')
  const filterSubCategoryOptions = useOpt(subCategoryOptions, 'id', 'name')
  const filterAssignmentOptions = useMemo(() => {
    return (assignmentOptions || []).map((item) => ({
      value: String(item.pk),
      label: `${item.asset_name} (${item.asset_code})`,
    }))
  }, [assignmentOptions])

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      await loadOptions(id)
      patchUrl({ company: id }, ['status', 'category_id', 'sub_category_id', 'assignment_id', 'search', 'page'])
    },
    [loadOptions, patchUrl],
  )

  const handleFilterChange = useCallback(async (key, value) => {
    if (key === 'category_id') {
      patchUrl({ category_id: value, page: '1' }, ['sub_category_id', 'assignment_id'])
      await loadOptions(company, value)
    } else {
      patchUrl({ [key]: value, page: '1' })
    }
  }, [patchUrl, company, loadOptions])

  const handleResetFilter = useCallback(async () => {
    patchUrl({}, ['status', 'category_id', 'sub_category_id', 'assignment_id', 'search', 'page'])
    await loadOptions(company)
  }, [patchUrl, company, loadOptions])

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="All Asset Return Requests"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-return-request" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="All Asset Return Requests" />
        <Row>
          <Col xl={12}>
            <AssetReturnRequestFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusFilterOptions}
              categoryOptions={filterCategoryOptions}
              subCategoryOptions={filterSubCategoryOptions}
              assignmentOptions={filterAssignmentOptions}
              filters={{
                status,
                category_id: categoryId,
                sub_category_id: subCategoryId,
                assignment_id: assignmentId,
              }}
              onFilterChange={handleFilterChange}
              onResetFilter={handleResetFilter}
              canResetFilter={Boolean(status || categoryId || subCategoryId || assignmentId || search)}
            />

            <div className="card mt-3">
              <div className="card-body">
                <p className="text-muted text-center py-5">
                  Initial setup complete. Filter persistence and dependent logic are now fully implemented.
                </p>
              </div>
            </div>
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}

export default AllAssetReturnRequestsPage
