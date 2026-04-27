'use client'


import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import { usePagePermissions } from '@/hooks/usePermissions'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Badge, Col, Row } from 'react-bootstrap'
import AssetRequestTableSection from './components/AssetRequestTableSection'
import AssetRequestFilters from './components/AssetRequestFilters'
import { assetRequestApi } from './utils/assetRequestApi'
import LoadingComponent from '@/components/LoadingComponent'


function page() {
  const [companies, setCompanies] = useState([])
  const [categories, setCategories] = useState([])
  const [subCategories, setSubCategories] = useState([])
  const [projects, setProjects] = useState([])
  const [requestTypes, setRequestTypes] = useState([])
  const [durationTypes, setDurationTypes] = useState([])
  const [statuses, setStatuses] = useState([])

  const [company, setCompany] = useState('')
  const [category, setCategory] = useState('')
  const [subCategory, setSubCategory] = useState('')
  const [projectCode, setProjectCode] = useState('')
  const [status, setStatus] = useState('')
  const [durationType, setDurationType] = useState('')
  const [initLoading, setInitLoading] = useState(true)
  const [requestType, setRequestType] = useState('')

  const searchParams = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()

  

  const toOpt = (arr, valFn, labelFn) => arr.map((item) => ({ value: String(valFn(item)), label: String(labelFn(item)) }))

  const handleCompanyChange = (value) => {
    setCompany(value)
    setCategory('')
    setSubCategory('')
    setProjectCode('')
    setStatus('')
    setDurationType('')
    setRequestType('')

    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set('company', value)
    else params.delete('company')
    
    params.delete('category')
    params.delete('sub_category')
    params.delete('project_code')
    params.delete('status')
    params.delete('duration_type')
    params.delete('request_type')
    
    router.replace(`${pathname}?${params.toString()}`)
    loadUtils(value)
  }

  const handleSubCategoryChange = (value) => {
    setSubCategory(value)
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set('sub_category', value)
    else params.delete('sub_category')
    router.replace(`${pathname}?${params.toString()}`)
  }

  const handleProjectCodeChange = (value) => {
    setProjectCode(value)
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set('project_code', value)
    else params.delete('project_code')
    router.replace(`${pathname}?${params.toString()}`)
  }

  const handleStatusChange = (value) => {
    setStatus(value)
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set('status', value)
    else params.delete('status')
    router.replace(`${pathname}?${params.toString()}`)
  }

  const handleDurationTypeChange = (value) => {
    setDurationType(value)
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set('duration_type', value)
    else params.delete('duration_type')
    router.replace(`${pathname}?${params.toString()}`)
  }

  const handleCreateAssetRequest = () => {
  }

  const handleOpenHistory = () => {
  }

  const handleResetFilter = () => {
    setCategory('')
    setSubCategory('')
    setProjectCode('')
    setStatus('')
    setDurationType('')
    setRequestType('')
    const params = new URLSearchParams()
    if (company) params.set('company', company)
    router.replace(`${pathname}?${params.toString()}`)
    loadUtils(company)
  }

  const handleRequestTypeChange = (value) => {
    setRequestType(value)
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set('request_type', value)
    else params.delete('request_type')
    router.replace(`${pathname}?${params.toString()}`)
  }

  const handleCategoryChange = (value) => {
    setCategory(value)
    setSubCategory('')
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set('category', value)
    else params.delete('category')
    params.delete('sub_category')
    router.replace(`${pathname}?${params.toString()}`)
    loadUtils(company, value)
  }

  const showAlert = useCallback((message, type) => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setAlert({ show: true, message, type })
    setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 5000)
  }, [])

  useEffect(() => {
      ;(async () => {
        try {
          const data = await assetRequestApi.getUtils(null)
          const companyList = data.companies || []
          setCompanies(companyList)
  
          if (companyList.length > 0) {
            // URL as source of truth
            const urlCompanyId = searchParams.get('company') || searchParams.get('company_id')
            let targetCompanyId = urlCompanyId
            
            if (!targetCompanyId || !companyList.some((c) => String(c.id) === String(targetCompanyId))) {
              targetCompanyId = companyList[0].id.toString()
            }
  
            setCompany(targetCompanyId)
  
            const initialSearch = searchParams.get('search') || ''
            
            // Set initial filter states from URL
            setCategory(searchParams.get('category') || '')
            setSubCategory(searchParams.get('sub_category') || '')
            setProjectCode(searchParams.get('project_code') || '')
            setStatus(searchParams.get('status') || '')
            setDurationType(searchParams.get('duration_type') || '')
            setRequestType(searchParams.get('request_type') || '')
  
            await Promise.all([
              loadUtils(targetCompanyId),
              loadRequestTypes(),
            ])
  
            // Sync URL if needed
            if (!urlCompanyId) {
              const params = new URLSearchParams(searchParams.toString())
              params.set('company', targetCompanyId)
              router.replace(`${pathname}?${params.toString()}`)
            }
          }
        } catch (err) {
          showAlert(err.message || 'Failed to load companies.', 'danger')
        } finally {
          setInitLoading(false)
        }
      })()
    }, []) // eslint-disable-line react-hooks/exhaustive-deps


  const loadUtils = useCallback(
    async (companyId, catId = null) => {
      if (!companyId) {
        setCategories([])
        setSubCategories([])
        setProjects([])
        setStatuses([])
        setDurationTypes([])
        return
      }
      try {
        const data = await assetRequestApi.getUtils(companyId, catId)
        setCategories(data.categories || [])
        setSubCategories(data.sub_categories || [])
        setProjects(data.projects || [])
        
        // Transform objects to arrays if they are objects
        const statusList = typeof data.status === 'object' ? 
          Object.entries(data.status).map(([id, name]) => ({ id, name })) : 
          (data.status || [])
        setStatuses(statusList)

        const durationList = typeof data.duration_type === 'object' ? 
          Object.entries(data.duration_type).map(([id, name]) => ({ id, name })) : 
          (data.duration_type || [])
        setDurationTypes(durationList)

      } catch (err) {
        setCategories([])
        setSubCategories([])
        setProjects([])
        setStatuses([])
        setDurationTypes([])
        showAlert(err.message || 'Failed to load asset request options.', 'danger')
      }
    },
    [showAlert],
  )

  const loadRequestTypes = useCallback(
    async () => {
      try {
        const data = await assetRequestApi.getUtils(null)
        const types = Object.entries(data.request_type || {}).map(([key, val]) => ({
          id: key,
          name: val
        }))
        setRequestTypes(types)
      } catch (err) {
        setRequestTypes([])
        showAlert(err.message || 'Failed to load request types.', 'danger')
      }
    },
    [showAlert],
  )

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-request', [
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
      view: hasPermission('view'),
      update: hasPermission('update'),
      delete: hasPermission('delete'),
      auditView: hasPermission('audit-view'),
      auditViewModel: hasPermission('audit-view-model'),
    }),
    [hasPermission],
  )

  const [alert, setAlert] = useState({ show: false, message: '', type: '' })
  



    const companyOptions = useMemo(
      () =>
        toOpt(
          companies,
          (c) => c.id,
          (c) => c.company_name,
        ),
      [companies],
    )
  
    const categoryOptions = useMemo(
      () =>
        toOpt(
          categories,
          (c) => c.id,
          (c) => c.name,
        ),
      [categories],
    )

    const requestTypeOptions = useMemo(
      () =>
        toOpt(
          requestTypes,
          (c) => c.id,
          (c) => c.name,
        ),
      [requestTypes],
    )

    const subCategoryOptions = useMemo(
      () =>
        toOpt(
          subCategories,
          (c) => c.id,
          (c) => c.sub_category_name || c.name,
        ),
      [subCategories],
    )

    const projectCodeOptions = useMemo(
      () =>
        toOpt(
          projects,
          (p) => p.project_code || p.id,
          (p) => p.project_name || p.name,
        ),
      [projects],
    )

    const statusOptions = useMemo(
      () =>
        toOpt(
          statuses,
          (s) => s.id,
          (s) => s.name,
        ),
      [statuses],
    )

    const durationTypeOptions = useMemo(
      () =>
        toOpt(
          durationTypes,
          (d) => d.id,
          (d) => d.name,
        ),
      [durationTypes],
    )

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Asset Request"
        title="Asset Request"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return <PageAccessGuard featureName="asset-request" requiredAction="view">
    <>
        <PageTitle subName="Asset Request" title="Asset Request" />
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
            <AssetRequestFilters
            companyOptions={companyOptions}
            company={company}
            onCompanyChange={handleCompanyChange}
            canCreate={can.create}
            canAuditViewModel={can.auditViewModel}
            requestType={requestType}
            requestTypeOptions={requestTypeOptions}
            onRequestTypeChange={handleRequestTypeChange}
            onCreateAssetRequest={handleCreateAssetRequest}
            onOpenHistory={handleOpenHistory}
            categoryOptions={categoryOptions}
            category={category}
            onCategoryChange={handleCategoryChange}
            subCategoryOptions={subCategoryOptions}
            subCategory={subCategory}
            onSubCategoryChange={handleSubCategoryChange}
            projectCodeOptions={projectCodeOptions}
            projectCode={projectCode}
            onProjectCodeChange={handleProjectCodeChange}
            statusOptions={statusOptions}
            status={status}
            onStatusChange={handleStatusChange}
            durationTypeOptions={durationTypeOptions}
            durationType={durationType}
            onDurationTypeChange={handleDurationTypeChange}
            onResetFilter={handleResetFilter}
              
            />

            <AssetRequestTableSection
              
            />
          </Col>
        </Row>
    </>
  </PageAccessGuard>
}

export default page
