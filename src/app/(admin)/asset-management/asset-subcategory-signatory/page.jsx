'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Badge, Col, Row } from 'react-bootstrap'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import PageAccessGuard from '@/components/PageAccessGuard'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import { assetCategoryApi } from '../asset-category/utils/assetCategoryApi'
import { assetSubCategoryApi } from '../asset-sub-category/utils/assetSubCategoryApi'
import { assetSubCategorySignatoryApi } from './utils/assetSubCategorySignatoryApi'
import AssetSubCategorySignatoryFilters from './components/AssetSubCategorySignatoryFilters'
import AssetSubCategorySignatoryTableSection from './components/AssetSubCategorySignatoryTableSection'

const DEFAULT_PAGE_SIZE = 20
const EMPTY_PAGINATION = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 }
const toPositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}
const toOpt = (arr, valFn, labelFn) => arr.map((item) => ({ value: String(valFn(item)), label: String(labelFn(item)) }))

const AssetSubCategorySignatoryPage = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const initialPageRef = useRef(toPositiveInt(searchParams.get('page'), 1))
  const initialPageSizeRef = useRef(toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE))

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-subcategory-signatory', ['view', 'audit-view-model'])

  const can = useMemo(
    () => ({
      auditViewModel: hasPermission('audit-view-model'),
    }),
    [hasPermission],
  )

  const [alert, setAlert] = useState({ show: false, message: '', type: '' })
  const showAlert = useCallback((message, type) => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setAlert({ show: true, message, type })
    setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 5000)
  }, [])

  const [companies, setCompanies] = useState([])
  const [categories, setCategories] = useState([])
  const [subCategories, setSubCategories] = useState([])
  const [company, setCompany] = useState('')
  const [category, setCategory] = useState(searchParams.get('category_id') || '')
  const [subCategory, setSubCategory] = useState(searchParams.get('sub_category_id') || '')
  const [rows, setRows] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)
  const [pageSize, setPageSize] = useState(initialPageSizeRef.current)
  const recordHistory = useModal()

  const updateQuery = useCallback(
    (page, size, compId, categoryId, subCategoryId) => {
      const params = new URLSearchParams(window.location.search)
      params.set('page', String(page))
      params.set('page_size', String(size))
      if (compId) params.set('company_id', String(compId))
      else params.delete('company_id')
      if (categoryId) params.set('category_id', String(categoryId))
      else params.delete('category_id')
      if (subCategoryId) params.set('sub_category_id', String(subCategoryId))
      else params.delete('sub_category_id')

      router.replace(`${pathname}?${params.toString()}`, { scroll: false })
    },
    [pathname, router],
  )

  const loadCategories = useCallback(async (companyId) => {
    if (!companyId) {
      setCategories([])
      return []
    }

    const data = await assetCategoryApi.get(companyId, 200, 1)
    const list = data.results || []
    setCategories(list)
    return list
  }, [])

  const loadSubCategories = useCallback(async (companyId, categoryId) => {
    if (!companyId || !categoryId) {
      setSubCategories([])
      return []
    }

    const data = await assetSubCategoryApi.get(companyId, 200, 1, '', categoryId)
    const list = data.results || []
    setSubCategories(list)
    return list
  }, [])

  const fetchLayers = useCallback(
    async (compId, categoryId, subCategoryId, page, size) => {
      if (!compId || !categoryId || !subCategoryId) return

      setTableLoading(true)
      try {
        const data = await assetSubCategorySignatoryApi.getList({
          companyId: compId,
          categoryId,
          subCategoryId,
          pageSize: size,
          page,
        })
        const resolvedPage = data.current_page ?? 1
        setRows(data.results || [])
        setPagination({
          currentPage: resolvedPage,
          totalPage: data.total_pages ?? 1,
          previousPage: data.previous,
          nextPage: data.next,
          totalRecords: data.count ?? 0,
        })
        updateQuery(resolvedPage, size, compId, categoryId, subCategoryId)
      } catch (err) {
        showAlert(err.message || 'Failed to fetch asset sub-category signatories.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    [showAlert, updateQuery],
  )

  useEffect(() => {
    ;(async () => {
      try {
        const data = await assetCategoryApi.getUtils(null)
        const companyList = data.companies || []
        setCompanies(companyList)

        if (!companyList.length) return

        const urlCompanyId = searchParams.get('company_id') || searchParams.get('company')
        let targetCompanyId = urlCompanyId
        if (!targetCompanyId || !companyList.some((item) => String(item.id) === String(targetCompanyId))) {
          targetCompanyId = String(companyList[0].id)
        }

        setCompany(targetCompanyId)

        const categoryList = await loadCategories(targetCompanyId)
        const urlCategoryId = searchParams.get('category_id') || ''
        let targetCategoryId =
          urlCategoryId && categoryList.some((item) => String(item.id) === String(urlCategoryId)) ? urlCategoryId : String(categoryList[0]?.id || '')

        if (!targetCategoryId) {
          setCategory('')
          setSubCategories([])
          setRows([])
          return
        }

        setCategory(targetCategoryId)

        const subCategoryList = await loadSubCategories(targetCompanyId, targetCategoryId)
        const urlSubCategoryId = searchParams.get('sub_category_id') || ''
        let targetSubCategoryId =
          urlSubCategoryId && subCategoryList.some((item) => String(item.id) === String(urlSubCategoryId))
            ? urlSubCategoryId
            : String(subCategoryList[0]?.id || '')

        setSubCategory(targetSubCategoryId)

        if (targetSubCategoryId) {
          await fetchLayers(targetCompanyId, targetCategoryId, targetSubCategoryId, initialPageRef.current, initialPageSizeRef.current)
        }

        if (!urlCompanyId || !urlCategoryId || !urlSubCategoryId) {
          const params = new URLSearchParams(searchParams.toString())
          params.set('company_id', targetCompanyId)
          params.set('category_id', targetCategoryId)
          params.set('sub_category_id', targetSubCategoryId)
          params.set('page', String(initialPageRef.current))
          params.set('page_size', String(initialPageSizeRef.current))
          router.replace(`${pathname}?${params.toString()}`)
        }
      } catch (err) {
        showAlert(err.message || 'Failed to load asset sub-category signatories.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const companyOptions = useMemo(
    () =>
      toOpt(
        companies,
        (item) => item.id,
        (item) => item.company_name,
      ),
    [companies],
  )
  const categoryOptions = useMemo(
    () =>
      toOpt(
        categories,
        (item) => item.id,
        (item) => item.name,
      ),
    [categories],
  )
  const subCategoryOptions = useMemo(
    () =>
      toOpt(
        subCategories,
        (item) => item.id,
        (item) => item.sub_category_name,
      ),
    [subCategories],
  )

  const columns = useMemo(
    () => [
      {
        key: 'level_number',
        label: 'Level',
        render: (value) => (
          <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14">
            {value ?? '—'}
          </Badge>
        ),
      },
      {
        key: 'name',
        label: 'Layer Name',
        render: (value) => <span className="entity-name-link fw-medium text-dark">{value || '—'}</span>,
      },
      {
        key: 'signatory_count',
        label: 'Signatories',
        align: 'center',
        render: (value) => (
          <Badge bg="info" className="bg-opacity-10 text-info fw-normal fs-12">
            {value ?? 0}
          </Badge>
        ),
      },
      {
        key: 'category_name',
        label: 'Category',
        render: (value) => <span>{value || '—'}</span>,
      },
      {
        key: 'sub_category_name',
        label: 'Sub Category',
        render: (value) => <span>{value || '—'}</span>,
      },
    ],
    [],
  )

  const handleCompanyChange = useCallback(
    async (nextCompanyId) => {
      try {
        setCompany(nextCompanyId)
        setCategory('')
        setSubCategory('')
        setRows([])
        setPagination(EMPTY_PAGINATION)

        const categoryList = await loadCategories(nextCompanyId)
        const nextCategoryId = String(categoryList[0]?.id || '')
        setCategory(nextCategoryId)

        const subCategoryList = await loadSubCategories(nextCompanyId, nextCategoryId)
        const nextSubCategoryId = String(subCategoryList[0]?.id || '')
        setSubCategory(nextSubCategoryId)

        if (nextCompanyId && nextCategoryId && nextSubCategoryId) {
          await fetchLayers(nextCompanyId, nextCategoryId, nextSubCategoryId, 1, pageSize)
        }
      } catch (err) {
        showAlert(err.message || 'Failed to load signatory filters.', 'danger')
      }
    },
    [fetchLayers, loadCategories, loadSubCategories, pageSize, showAlert],
  )

  const handleCategoryChange = useCallback(
    async (nextCategoryId) => {
      try {
        setCategory(nextCategoryId)
        setSubCategory('')
        setRows([])
        setPagination(EMPTY_PAGINATION)

        const subCategoryList = await loadSubCategories(company, nextCategoryId)
        const nextSubCategoryId = String(subCategoryList[0]?.id || '')
        setSubCategory(nextSubCategoryId)

        if (company && nextCategoryId && nextSubCategoryId) {
          await fetchLayers(company, nextCategoryId, nextSubCategoryId, 1, pageSize)
        }
      } catch (err) {
        showAlert(err.message || 'Failed to load sub categories.', 'danger')
      }
    },
    [company, fetchLayers, loadSubCategories, pageSize, showAlert],
  )

  const handleSubCategoryChange = useCallback(
    async (nextSubCategoryId) => {
      try {
        setSubCategory(nextSubCategoryId)
        setRows([])
        setPagination(EMPTY_PAGINATION)

        if (company && category && nextSubCategoryId) {
          await fetchLayers(company, category, nextSubCategoryId, 1, pageSize)
        }
      } catch (err) {
        showAlert(err.message || 'Failed to load signatory layers.', 'danger')
      }
    },
    [company, category, fetchLayers, pageSize, showAlert],
  )

  const handlePageChange = useCallback(
    async (page) => {
      if (!company || !category || !subCategory) return
      await fetchLayers(company, category, subCategory, page, pageSize)
    },
    [company, category, subCategory, fetchLayers, pageSize],
  )

  const handlePageSizeChange = useCallback(
    async (nextPageSize) => {
      setPageSize(nextPageSize)
      if (!company || !category || !subCategory) return
      await fetchLayers(company, category, subCategory, 1, nextPageSize)
    },
    [company, category, subCategory, fetchLayers],
  )

  const companyName = useMemo(() => companies.find((item) => String(item.id) === String(company))?.company_name ?? '', [companies, company])
  useEffect(() => {
    document.title = companyName ? `Asset Sub Category Signatories - ${companyName} - NEXORA` : 'Asset Sub Category Signatories - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  if (permissionsLoading || initLoading) {
    return (
      <LoadingComponent
        subName="Asset Management"
        title="Asset Sub Category Signatories"
        message={permissionsLoading ? 'Checking Permissions...' : 'Loading...'}
      />
    )
  }

  return (
    <PageAccessGuard featureName="asset-subcategory-signatory" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Sub Category Signatories" />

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
            <AssetSubCategorySignatoryFilters
              companyOptions={companyOptions}
              company={company}
              onCompanyChange={handleCompanyChange}
              categoryOptions={categoryOptions}
              category={category}
              onCategoryChange={handleCategoryChange}
              subCategoryOptions={subCategoryOptions}
              subCategory={subCategory}
              onSubCategoryChange={handleSubCategoryChange}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordHistory.show}
            />

            <AssetSubCategorySignatoryTableSection
              data={rows}
              columns={columns}
              pagination={pagination}
              tableLoading={tableLoading}
              pageSize={pageSize}
              onPageSizeChange={handlePageSizeChange}
              onPageChange={handlePageChange}
              company={company}
              emptyText={
                !company || !category || !subCategory
                  ? 'Select company, category, and sub category to load approval layers.'
                  : 'No approval layers found for this sub-category.'
              }
            />
          </Col>
        </Row>

        <HistoryViewModal show={recordHistory.open} fetchData={assetSubCategorySignatoryApi.getModelHistory} onHide={recordHistory.hide} />
      </>
    </PageAccessGuard>
  )
}

export default AssetSubCategorySignatoryPage
