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
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import { assetCategoryApi } from '../asset-category/utils/assetCategoryApi'
import { assetSubCategorySignatoryApi } from './utils/assetSubCategorySignatoryApi'
import AssetSubCategorySignatoryFilters from './components/AssetSubCategorySignatoryFilters'
import AssetSubCategorySignatoryTableSection from './components/AssetSubCategorySignatoryTableSection'
import AssetSubCategorySignatoryModal from './modals/AssetSubCategorySignatoryModal'

const DEFAULT_PAGE_SIZE = 20
const EMPTY_PAGINATION = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 }
const toPositiveInt = (value, fallback) => {
  const parsed = Number.parseInt(value, 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}
const normalizeQueryValue = (value) => (value && value !== 'undefined' && value !== 'null' ? value : '')
const isValidId = (value) => value !== undefined && value !== null && value !== '' && value !== 'undefined' && value !== 'null'
const getItemId = (item) => item?.pk
const getRecordId = (item) => item?.id
const getCreatedRecordId = (payload) => payload?.id
const toOpt = (arr, valFn, labelFn) => arr.map((item) => ({ value: String(valFn(item)), label: String(labelFn(item)) }))

const getSignatories = (detail) => detail?.signatories || []

const getEmployeeId = (item) => item?.employee_id

const getExcludedEmployeeIdsFromLayers = (layers) => {
  const excluded = new Set()
  layers.forEach((layer) => {
    const signatories = layer?.signatories || []
    if (Array.isArray(signatories)) {
      signatories.forEach((signatory) => {
        const empId = signatory?.employee_id
        if (empId) {
          excluded.add(String(empId))
        }
      })
    }
  })
  return excluded
}

const AssetSubCategorySignatoryPage = () => {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const initialPageRef = useRef(toPositiveInt(searchParams.get('page'), 1))
  const initialPageSizeRef = useRef(toPositiveInt(searchParams.get('page_size'), DEFAULT_PAGE_SIZE))

  const { loading: permissionsLoading, hasPermission } = usePagePermissions('asset-subcategory-signatory', [
    'view',
    'create',
    'delete',
    'audit-view-model',
  ])

  const can = useMemo(
    () => ({
      create: hasPermission('create'),
      delete: hasPermission('delete'),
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
  const [category, setCategory] = useState(normalizeQueryValue(searchParams.get('category_id')))
  const [subCategory, setSubCategory] = useState(normalizeQueryValue(searchParams.get('sub_category_id')))
  const [rows, setRows] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)
  const [pageSize, setPageSize] = useState(initialPageSizeRef.current)
  const recordHistory = useModal()
  const createModal = useModal()
  const deleteModal = useModal()
  const [creating, setCreating] = useState(false)
  const [createError, setCreateError] = useState('')
  const [selectedRow, setSelectedRow] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const updateQuery = useCallback(
    (page, size, compId, categoryId, subCategoryId) => {
      const params = new URLSearchParams(window.location.search)
      params.set('page', String(page))
      params.set('page_size', String(size))
      if (compId) params.set('company_id', String(compId))
      else params.delete('company_id')
      if (categoryId && categoryId !== 'undefined' && categoryId !== 'null') params.set('category_id', String(categoryId))
      else params.delete('category_id')
      if (subCategoryId && subCategoryId !== 'undefined' && subCategoryId !== 'null') params.set('sub_category_id', String(subCategoryId))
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

    const data = await assetSubCategorySignatoryApi.getUtils(companyId, categoryId)
    const list = data.sub_categories || []
    setSubCategories(list)
    return list
  }, [])

  useEffect(() => {
    if (initLoading) return

    const nextCategoryId = normalizeQueryValue(searchParams.get('category_id'))
    const nextSubCategoryId = normalizeQueryValue(searchParams.get('sub_category_id'))

    if (nextCategoryId !== category) {
      setCategory(nextCategoryId)
    }

    if (nextSubCategoryId !== subCategory) {
      setSubCategory(nextSubCategoryId)
    }
  }, [category, initLoading, searchParams, subCategory])

  const fetchLayers = useCallback(
    async (compId, categoryId, subCategoryId, page, size) => {
      if (!isValidId(compId) || !isValidId(categoryId) || !isValidId(subCategoryId)) return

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
    let active = true

    ;(async () => {
      try {
        const data = await assetCategoryApi.getUtils(null)
        const companyList = data.companies || []
        if (!active) return
        setCompanies(companyList)

        if (!companyList.length) return

        const urlCompanyId = searchParams.get('company_id') || searchParams.get('company')
        let targetCompanyId = urlCompanyId
        if (!targetCompanyId || !companyList.some((item) => String(item.id) === String(targetCompanyId))) {
          targetCompanyId = String(companyList[0].id)
        }

        setCompany(targetCompanyId)

        const categoryList = await loadCategories(targetCompanyId)

        const urlCategoryId = normalizeQueryValue(searchParams.get('category_id'))
        const resolvedCategoryId = urlCategoryId && categoryList.some((item) => String(item.id) === String(urlCategoryId)) ? urlCategoryId : ''
        if (!active) return
        setCategory(resolvedCategoryId)

        const subCategoryList = resolvedCategoryId ? await loadSubCategories(targetCompanyId, resolvedCategoryId) : []

        const urlSubCategoryId = normalizeQueryValue(searchParams.get('sub_category_id'))
        const resolvedSubCategoryId =
          urlSubCategoryId && subCategoryList.some((item) => String(getItemId(item)) === String(urlSubCategoryId)) ? urlSubCategoryId : ''
        if (!active) return
        setSubCategory(resolvedSubCategoryId)

        const params = new URLSearchParams(searchParams.toString())
        params.set('company_id', targetCompanyId)
        if (resolvedCategoryId) params.set('category_id', resolvedCategoryId)
        else params.delete('category_id')
        if (resolvedSubCategoryId) params.set('sub_category_id', resolvedSubCategoryId)
        else params.delete('sub_category_id')
        params.set('page', String(initialPageRef.current))
        params.set('page_size', String(initialPageSizeRef.current))
        router.replace(`${pathname}?${params.toString()}`, { scroll: false })

        if (isValidId(resolvedCategoryId) && isValidId(resolvedSubCategoryId)) {
          await fetchLayers(targetCompanyId, resolvedCategoryId, resolvedSubCategoryId, initialPageRef.current, initialPageSizeRef.current)
        }
      } catch (err) {
        showAlert(err.message || 'Failed to load asset sub-category signatories.', 'danger')
      } finally {
        if (active) setInitLoading(false)
      }
    })()

    return () => {
      active = false
    }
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
        (item) => getItemId(item),
        (item) => item.name,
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
            {value}
          </Badge>
        ),
      },
      {
        key: 'name',
        label: 'Layer Name',
        render: (value) => <span className="entity-name-link fw-medium text-dark">{value}</span>,
      },
      {
        key: 'signatory_count',
        label: 'Signatories',
        align: 'center',
        render: (value) => (
          <Badge bg="info" className="bg-opacity-10 text-info fw-normal fs-12">
            {value}
          </Badge>
        ),
      },
      {
        key: 'category_name',
        label: 'Category',
        render: (value) => <span>{value}</span>,
      },
      {
        key: 'sub_category_name',
        label: 'Sub Category',
        render: (value) => <span>{value}</span>,
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View Details',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        visible: true,
        onClick: (row) => {
          const id = getRecordId(row)
          if (!id) return
          const params = searchParams.toString()
          router.push(
            params ? `/asset-management/asset-subcategory-signatory/${id}?${params}` : `/asset-management/asset-subcategory-signatory/${id}`,
          )
        },
      },

      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: can.delete,
        onClick: (row) => {
          setSelectedRow(row)
          setDeleteError('')
          deleteModal.show()
        },
      },

      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can.auditViewModel,
        onClick: () => {
          recordHistory.show()
        },
      },
    ],
    [can.auditViewModel, can.delete, deleteModal, recordHistory, router, searchParams],
  )

  const handleCompanyChange = useCallback(
    async (nextCompanyId) => {
      try {
        setCompany(nextCompanyId)
        setCategory('')
        setSubCategory('')
        setRows([])
        setPagination(EMPTY_PAGINATION)

        await loadCategories(nextCompanyId)

        const params = new URLSearchParams(window.location.search)
        params.set('company_id', String(nextCompanyId))
        params.delete('category_id')
        params.delete('sub_category_id')
        router.replace(`${pathname}?${params.toString()}`, { scroll: false })
      } catch (err) {
        showAlert(err.message || 'Failed to load signatory filters.', 'danger')
      }
    },
    [loadCategories, pathname, router, showAlert],
  )

  const handleCategoryChange = useCallback(
    async (nextCategoryId) => {
      try {
        setCategory(nextCategoryId)
        setSubCategory('')
        setRows([])
        setPagination(EMPTY_PAGINATION)

        const subCategoryList = await loadSubCategories(company, nextCategoryId)
        setSubCategories(subCategoryList)

        const params = new URLSearchParams(window.location.search)
        params.set('company_id', String(company))
        params.set('category_id', String(nextCategoryId))
        params.delete('sub_category_id')
        router.replace(`${pathname}?${params.toString()}`, { scroll: false })
      } catch (err) {
        showAlert(err.message || 'Failed to load sub categories.', 'danger')
      }
    },
    [company, loadSubCategories, pathname, router, showAlert],
  )

  const handleSubCategoryChange = useCallback(
    async (nextSubCategoryId) => {
      try {
        if (!nextSubCategoryId || nextSubCategoryId === 'undefined' || nextSubCategoryId === 'null') {
          setSubCategory('')
          setRows([])
          setPagination(EMPTY_PAGINATION)

          const params = new URLSearchParams(window.location.search)
          params.set('company_id', String(company))
          if (category) params.set('category_id', String(category))
          params.delete('sub_category_id')
          router.replace(`${pathname}?${params.toString()}`, { scroll: false })
          return
        }

        setSubCategory(nextSubCategoryId)
        setRows([])
        setPagination(EMPTY_PAGINATION)

        const params = new URLSearchParams(window.location.search)
        params.set('company_id', String(company))
        params.set('category_id', String(category))
        params.set('sub_category_id', String(nextSubCategoryId))
        router.replace(`${pathname}?${params.toString()}`, { scroll: false })

        if (isValidId(company) && isValidId(category) && isValidId(nextSubCategoryId)) {
          await fetchLayers(company, category, nextSubCategoryId, 1, pageSize)
        }
      } catch (err) {
        showAlert(err.message || 'Failed to load signatory layers.', 'danger')
      }
    },
    [company, category, fetchLayers, pageSize, pathname, router, showAlert],
  )

  const selectedCompanyName = useMemo(() => companies.find((item) => String(item.id) === String(company))?.company_name, [companies, company])
  const selectedCategoryName = useMemo(() => categories.find((item) => String(item.id) === String(category))?.name, [categories, category])
  const selectedSubCategoryName = useMemo(
    () => subCategories.find((item) => String(getItemId(item)) === String(subCategory))?.name,
    [subCategories, subCategory],
  )

  const excludedEmployeeIds = useMemo(() => getExcludedEmployeeIdsFromLayers(rows), [rows])

  const handleOpenCreate = useCallback(() => {
    setCreateError('')
    createModal.show()
  }, [createModal])

  const handleSaveCreate = useCallback(
    async (payload) => {
      setCreating(true)
      setCreateError('')
      try {
        const created = await assetSubCategorySignatoryApi.create(payload)
        const createdId = getCreatedRecordId(created)
        createModal.hide()

        if (isValidId(createdId)) {
          const params = searchParams.toString()
          router.push(
            params
              ? `/asset-management/asset-subcategory-signatory/${createdId}?${params}`
              : `/asset-management/asset-subcategory-signatory/${createdId}`,
          )
          return
        }

        await fetchLayers(company, category, subCategory, pagination.currentPage, pageSize)
      } catch (err) {
        setCreateError(err.message || 'Failed to create signatory layer.')
      } finally {
        setCreating(false)
      }
    },
    [category, company, createModal, fetchLayers, pageSize, pagination.currentPage, router, searchParams, subCategory],
  )

  useEffect(() => {
    if (!createError) return

    const timeoutId = setTimeout(() => {
      setCreateError('')
    }, 5000)

    return () => clearTimeout(timeoutId)
  }, [createError])

  const handleDeleteConfirm = useCallback(async () => {
    const id = getRecordId(selectedRow)
    if (!isValidId(id)) return

    setDeleting(true)
    setDeleteError('')
    try {
      await assetSubCategorySignatoryApi.delete(id)
      deleteModal.hide()
      setSelectedRow(null)
      await fetchLayers(company, category, subCategory, pagination.currentPage, pageSize)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete signatory layer.')
    } finally {
      setDeleting(false)
    }
  }, [category, company, deleteModal, fetchLayers, pageSize, pagination.currentPage, selectedRow, subCategory])

  useEffect(() => {
    if (!deleteError) return

    const timeoutId = setTimeout(() => {
      setDeleteError('')
    }, 5000)

    return () => clearTimeout(timeoutId)
  }, [deleteError])

  const handlePageChange = useCallback(
    async (page) => {
      if (!isValidId(company) || !isValidId(category) || !isValidId(subCategory)) return
      await fetchLayers(company, category, subCategory, page, pageSize)
    },
    [company, category, subCategory, fetchLayers, pageSize],
  )

  const handlePageSizeChange = useCallback(
    async (nextPageSize) => {
      setPageSize(nextPageSize)
      if (!isValidId(company) || !isValidId(category) || !isValidId(subCategory)) return
      await fetchLayers(company, category, subCategory, 1, nextPageSize)
    },
    [company, category, subCategory, fetchLayers],
  )

  const companyName = useMemo(() => companies.find((item) => String(item.id) === String(company))?.company_name, [companies, company])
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
              canCreate={can.create}
              onOpenCreate={handleOpenCreate}
              canAuditViewModel={can.auditViewModel}
              onOpenHistory={recordHistory.show}
            />

            <AssetSubCategorySignatoryTableSection
              data={rows}
              columns={columns}
              actions={actions}
              pagination={pagination}
              tableLoading={tableLoading}
              pageSize={pageSize}
              onPageSizeChange={handlePageSizeChange}
              onPageChange={handlePageChange}
              onRowClick={(row) => {
                const id = getRecordId(row)
                if (!id) return
                const params = searchParams.toString()
                router.push(
                  params ? `/asset-management/asset-subcategory-signatory/${id}?${params}` : `/asset-management/asset-subcategory-signatory/${id}`,
                )
              }}
              rowClassName={() => 'entity-list-row'}
              company={company}
              emptyText={
                !company || !category || !subCategory
                  ? 'Select company, category, and sub category to load approval layers.'
                  : 'No approval layers found for this sub-category.'
              }
            />
          </Col>
        </Row>

        <DeleteConfirmModal
          show={deleteModal.open}
          onHide={() => {
            deleteModal.hide()
            setSelectedRow(null)
            setDeleteError('')
          }}
          onConfirm={handleDeleteConfirm}
          title="Delete Signatory Layer"
          message="Are you sure you want to delete this signatory layer?"
          itemName={selectedRow?.name}
          submitting={deleting}
          error={deleteError}
        />

        <HistoryViewModal show={recordHistory.open} fetchData={assetSubCategorySignatoryApi.getModelHistory} onHide={recordHistory.hide} />

        <AssetSubCategorySignatoryModal
          show={createModal.open}
          onHide={() => {
            createModal.hide()
            setCreateError('')
          }}
          onDismissError={() => setCreateError('')}
          onSave={handleSaveCreate}
          submitting={creating}
          error={createError}
          companyId={company}
          companyName={selectedCompanyName}
          categoryId={category}
          categoryName={selectedCategoryName}
          subCategoryId={subCategory}
          subCategoryName={selectedSubCategoryName}
          excludedEmployeeIds={excludedEmployeeIds}
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetSubCategorySignatoryPage
