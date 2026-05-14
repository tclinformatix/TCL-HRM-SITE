'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Col, Row } from 'react-bootstrap'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import { usePagePermissions } from '@/hooks/usePermissions'
import { assetApi } from '../asset/utils/assetApi'
import MyAssetRequestFilters from './components/MyAssetRequestFilters'
import useUrlFilter from '@/hooks/useUrlFilter'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'

const toStatusLabel = (value) =>
  String(value || '')
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) => char.toUpperCase())

const toStatusOptionsFromUtils = (utils) => {
  const raw = utils?.asset_status || utils?.asset_statuses || utils?.status || utils?.statuses || utils?.asset_status_options || utils?.status_options

  if (!raw) return []

  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (!item) return null
        if (typeof item === 'string') return { value: item, label: toStatusLabel(item) }
        if (typeof item === 'object' && item.value) return { value: String(item.value), label: item.label || toStatusLabel(item.value) }
        return null
      })
      .filter(Boolean)
  }

  if (typeof raw === 'object') {
    return Object.entries(raw).map(([value, label]) => ({ value: String(value), label: String(label || toStatusLabel(value)) }))
  }

  return []
}

const MyAssetRequestsPage = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('my-asset-requests', [
    'view',
    'create',
    'update',
    'delete',
    'submit',
  ])

  const can = useMemo(
    () => ({
      create: hasPermission('create'),
      update: hasPermission('update'),
      delete: hasPermission('delete'),
      submit: hasPermission('submit'),
    }),
    [hasPermission],
  )

  const status = searchParams.get('status') || ''
  const categoryId = searchParams.get('category_id') || ''
  const subCategoryId = searchParams.get('sub_category_id') || ''
  const requestType = searchParams.get('request_type') || ''
  const projectId = searchParams.get('project_id') || ''

  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [initLoading, setInitLoading] = useState(true)
  const [statusFilterOptions, setStatusFilterOptions] = useState([])
  const [categoryOptions, setCategoryOptions] = useState([])
  const [subCategoryOptions, setSubCategoryOptions] = useState([])
  const [projectOptions, setProjectOptions] = useState([])

  const companyName = useMemo(() => companies.find((item) => String(item.id) === String(company))?.company_name ?? '', [companies, company])

  const loadOptions = useCallback(
    async (companyId, categoryId = null) => {
      if (!companyId) {
        setCategoryOptions([])
        setSubCategoryOptions([])
        setStatusFilterOptions([])
        setProjectOptions([])
        return
      }

      try {
        const utils = await assetApi.getUtils(companyId, categoryId)
        if (!categoryId) {
          setCategoryOptions(Array.isArray(utils?.asset_categories) ? utils.asset_categories : [])
          setProjectOptions(Array.isArray(utils?.projects) ? utils.projects : [])
        }
        setSubCategoryOptions(Array.isArray(utils?.asset_sub_categories) ? utils.asset_sub_categories : [])
        setStatusFilterOptions(toStatusOptionsFromUtils(utils))
      } catch (err) {
        showToast(err.message || 'Failed to load options.', 'danger')
      }
    },
    [],
  )

  useEffect(() => {
    document.title = companyName ? `My Asset Requests - ${companyName} - NEXORA` : 'My Asset Requests - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  useEffect(() => {
    ;(async () => {
      try {
        const data = await assetApi.getUtils()
        const companyList = data.companies || []
        setCompanies(companyList)

        if (companyList.length > 0) {
          const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
          const urlCategoryId = searchParams.get('category_id')
          let targetCompanyId = urlCompanyId
          
          if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
            targetCompanyId = companyList[0].id.toString()
          }

          setCompany(targetCompanyId)
          await loadOptions(targetCompanyId, urlCategoryId)

          if (!urlCompanyId) {
            patchUrl('company', targetCompanyId)
          }
        }
      } catch (err) {
        showToast(err.message || 'Failed to load companies.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, [])

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      await loadOptions(id)
      patchUrl({ company: id }, ['status', 'category_id', 'sub_category_id', 'request_type', 'project_id', 'search', 'page'])
    },
    [patchUrl, loadOptions],
  )

  const handleFilterChange = useCallback(async (key, value) => {
    if (key === 'category_id') {
      patchUrl({ category_id: value, page: '1' }, ['sub_category_id'])
      await loadOptions(company, value)
    } else {
      patchUrl({ [key]: value, page: '1' })
    }
  }, [patchUrl, company, loadOptions])

  const handleResetFilter = useCallback(async () => {
    patchUrl({}, ['status', 'category_id', 'sub_category_id', 'request_type', 'project_id', 'page'])
    await loadOptions(company)
  }, [patchUrl, company, loadOptions])

  const companyOptions = useOpt(companies, 'id', 'company_name')
  const filterCategoryOptions = useOpt(categoryOptions, 'id', 'name')
  const filterSubCategoryOptions = useOpt(subCategoryOptions, 'id', 'name')
  const filterProjectOptions = useOpt(projectOptions, 'id', (p) => `${p.name} (${p.code})`)
  const requestTypeOptions = [
    { value: 'PERSONAL', label: 'Personal' },
    { value: 'PROJECT', label: 'Project' },
  ]

  if (permissionsLoading || initLoading) {
    return <LoadingComponent subName="Asset Management" title="My Asset Requests" message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'} />
  }

  

  return (
    <PageAccessGuard featureName="my-asset-requests" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="My Asset Requests" />
        <Row>
          <Col xl={12}>
            <MyAssetRequestFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              statusOptions={statusFilterOptions}
              categoryOptions={filterCategoryOptions}
              subCategoryOptions={filterSubCategoryOptions}
              projectOptions={filterProjectOptions}
              requestTypeOptions={requestTypeOptions}
              filters={{
                status,
                category_id: categoryId,
                sub_category_id: subCategoryId,
                request_type: requestType,
                project_id: projectId,
              }}
              onFilterChange={handleFilterChange}
              onResetFilter={handleResetFilter}
              canResetFilter={Boolean(status || categoryId || subCategoryId || requestType || projectId)}
              canCreate={can.create}
            />
          </Col>
        </Row>
      </>
    </PageAccessGuard>
  )
}



export default MyAssetRequestsPage


