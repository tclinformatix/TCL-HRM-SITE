'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Alert, Badge, Button, Card, CardBody, CardHeader, Col, Form, InputGroup, Row } from 'react-bootstrap'
import PageTitle from '@/components/PageTitle'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import PageAccessGuard from '@/components/PageAccessGuard'
import LoadingComponent from '@/components/LoadingComponent'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import AssetCategoryModal from './components/AssetCategoryModal'
import { usePagePermissions } from '@/hooks/usePermissions'
import { useModal } from '@/hooks/useModalView'
import {
  useGetAssetCategoryUtilsQuery,
  useGetAssetCategoriesQuery,
  useCreateAssetCategoryMutation,
  useUpdateAssetCategoryMutation,
  useDeleteAssetCategoryMutation,
} from '@/store/modules/erp/assetManagementEndpoints'
import { erpRequest } from '@/store/erpRequest'

const DEFAULT_PAGE_SIZE = 20
const EMPTY_PAGINATION = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 }

const toOpt = (arr, valFn, labelFn) => arr.map((item) => ({ value: valFn(item), label: labelFn(item) }))

const extractErrorMessage = (error, fallback) => {
  return error?.data?.error || error?.data?.detail || error?.error || fallback
}

const AssetCategoryPageContent = () => {
  const {
    loading: permissionsLoading,
    hasPermission,
    isSuperUser,
  } = usePagePermissions('asset-category', ['view', 'create', 'update', 'delete', 'audit-view', 'audit-view-model'])

  const can = useMemo(
    () => ({
      create: hasPermission('create'),
      update: hasPermission('update'),
      delete: hasPermission('delete'),
      auditView: hasPermission('audit-view'),
      auditViewModel: hasPermission('audit-view-model'),
      isSuperUser,
    }),
    [hasPermission, isSuperUser],
  )

  const [alert, setAlert] = useState({ show: false, message: '', type: '' })
  const [company, setCompany] = useState('')
  const [searchText, setSearchText] = useState('')
  const [debouncedSearchText, setDebouncedSearchText] = useState('')
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [currentPage, setCurrentPage] = useState(1)
  const [selected, setSelected] = useState(null)
  const [modalMode, setModalMode] = useState('create')
  const [modalError, setModalError] = useState('')
  const [deleteError, setDeleteError] = useState('')
  const searchTimerRef = useRef(null)

  const categoryModal = useModal()
  const deleteModal = useModal()
  const historyModal = useModal()
  const recordHistory = useModal()

  const showAlert = useCallback((message, type) => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setAlert({ show: true, message, type })
    setTimeout(() => setAlert((state) => ({ ...state, show: false })), 5000)
  }, [])

  const { data: companyUtilsData, isLoading: companiesLoading } = useGetAssetCategoryUtilsQuery(null)
  const { data: depreciationUtilsData } = useGetAssetCategoryUtilsQuery(company, { skip: !company })
  const { data: categoriesResponse, isFetching: categoriesLoading } = useGetAssetCategoriesQuery(
    { companyId: company, page: currentPage, pageSize, search: debouncedSearchText },
    { skip: !company },
  )
  const [createAssetCategory, { isLoading: isCreating }] = useCreateAssetCategoryMutation()
  const [updateAssetCategory, { isLoading: isUpdating }] = useUpdateAssetCategoryMutation()
  const [deleteAssetCategory, { isLoading: isDeleting }] = useDeleteAssetCategoryMutation()

  const companies = useMemo(() => companyUtilsData?.companies || [], [companyUtilsData])
  const depreciationMethods = useMemo(() => depreciationUtilsData?.asset_depreciation_method || {}, [depreciationUtilsData])
  const categories = categoriesResponse?.results || []

  const pagination = useMemo(
    () => ({
      currentPage: categoriesResponse?.current_page ?? 1,
      totalPage: categoriesResponse?.total_pages ?? 1,
      previousPage: categoriesResponse?.previous ?? null,
      nextPage: categoriesResponse?.next ?? null,
      totalRecords: categoriesResponse?.count ?? 0,
    }),
    [categoriesResponse],
  )

  const companyOptions = useMemo(
    () =>
      toOpt(
        companies,
        (item) => item.id,
        (item) => item.company_name,
      ),
    [companies],
  )

  const companyName = useMemo(() => companies.find((item) => item.id?.toString() === company?.toString())?.company_name ?? '', [companies, company])

  useEffect(() => {
    document.title = companyName ? `Asset Categories - ${companyName} - NEXORA` : 'Asset Categories - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  useEffect(() => {
    if (!company && companies.length > 0) {
      setCompany(companies[0].id?.toString?.() ?? String(companies[0].id))
    }
  }, [company, companies])

  useEffect(() => {
    clearTimeout(searchTimerRef.current)
    searchTimerRef.current = setTimeout(() => {
      setDebouncedSearchText(searchText.trim())
      setCurrentPage(1)
    }, 450)

    return () => clearTimeout(searchTimerRef.current)
  }, [searchText])

  const fetchHistory = useCallback(async (id = null) => {
    const url = id
      ? `/api/asset-management/category/${id}/get-asset-category-history/`
      : '/api/asset-management/category/get-asset-category-model-history/'
    const response = await erpRequest({ url })
    return response.json()
  }, [])

  const openModal = useCallback(
    (mode, item = null) => {
      setModalMode(mode)
      setSelected(item)
      setModalError('')
      categoryModal.show()
    },
    [categoryModal],
  )

  const handleCompanyChange = useCallback((id) => {
    setCompany(id?.toString?.() ?? String(id ?? ''))
    setSearchText('')
    setDebouncedSearchText('')
    setCurrentPage(1)
  }, [])

  const handleSave = useCallback(
    async (payload) => {
      setModalError('')
      try {
        if (modalMode === 'create') {
          await createAssetCategory({ ...payload, company }).unwrap()
          showAlert('Asset category created successfully.', 'success')
        } else {
          await updateAssetCategory({ id: selected.id, body: payload }).unwrap()
          showAlert('Asset category updated successfully.', 'success')
        }
        categoryModal.hide()
        setSelected(null)
      } catch (error) {
        setModalError(extractErrorMessage(error, 'Failed to save asset category.'))
      }
    },
    [modalMode, createAssetCategory, updateAssetCategory, company, selected, categoryModal, showAlert],
  )

  const handleDeleteConfirm = useCallback(async () => {
    if (!selected?.id) return
    setDeleteError('')
    try {
      await deleteAssetCategory(selected.id).unwrap()
      showAlert('Asset category deleted successfully.', 'success')
      deleteModal.hide()
      setSelected(null)
    } catch (error) {
      setDeleteError(extractErrorMessage(error, 'Failed to delete asset category.'))
    }
  }, [selected, deleteAssetCategory, deleteModal, showAlert])

  const columns = useMemo(
    () => [
      {
        key: 'code_prefix',
        label: 'Code',
        render: (val) => (
          <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">
            {val ?? '—'}
          </Badge>
        ),
      },
      { key: 'name', label: 'Name' },
      {
        key: 'depreciation_method',
        label: 'Depreciation Method',
        render: (val) => <span>{depreciationMethods[val] ?? val ?? '—'}</span>,
      },
    ],
    [depreciationMethods],
  )

  const actions = useMemo(
    () => [
      { key: 'view', label: 'View', icon: 'solar:eye-broken', variant: 'soft-info', visible: true, onClick: (row) => openModal('view', row) },
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-warning',
        visible: can.update,
        onClick: (row) => openModal('edit', row),
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: can.delete,
        onClick: (row) => {
          setSelected(row)
          setDeleteError('')
          deleteModal.show()
        },
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can.auditView,
        onClick: (row) => {
          setSelected(row)
          recordHistory.show()
        },
      },
    ],
    [can, deleteModal, recordHistory, openModal],
  )

  const initLoading = permissionsLoading || companiesLoading

  if (initLoading) {
    return <LoadingComponent subName="Asset Management" title="Asset Categories" message="Loading…" />
  }

  return (
    <PageAccessGuard featureName="asset-category" requiredAction="view">
      <>
        <PageTitle subName="Asset Management" title="Asset Categories" />

        {alert.show && (
          <Row>
            <Col xl={12}>
              <Alert variant={alert.type} dismissible onClose={() => setAlert((state) => ({ ...state, show: false }))}>
                {alert.message}
              </Alert>
            </Col>
          </Row>
        )}

        <Row>
          <Col xl={12}>
            <Card className="mb-3">
              <CardBody className="py-2">
                <Row className="align-items-end g-2">
                  <Col xs={12} sm={6} md={4}>
                    <UniversalSearchableDropdown
                      label="Company"
                      required
                      options={companyOptions}
                      value={company}
                      onChange={(event) => handleCompanyChange(event.target.value)}
                      placeholder="Select company…"
                      showIcon={false}
                    />
                  </Col>
                  <Col className="d-flex justify-content-end gap-2 pb-1">
                    {can.create && (
                      <Button variant="primary" size="sm" onClick={() => openModal('create')} disabled={!company}>
                        <IconifyIcon icon="solar:add-circle-broken" className="me-1" /> Create Category
                      </Button>
                    )}
                    {can.auditViewModel && (
                      <Button variant="secondary" size="sm" onClick={historyModal.show}>
                        <IconifyIcon icon="solar:clipboard-check-broken" className="me-1" /> History
                      </Button>
                    )}
                  </Col>
                </Row>
              </CardBody>
            </Card>

            <Card>
              <CardHeader className="py-2 border-bottom">
                <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
                  <small className="text-muted">
                    {company && !categoriesLoading && (
                      <>
                        Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                        <span className="fw-semibold text-dark">{pagination.totalPage}</span> —{' '}
                        <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record
                        {pagination.totalRecords !== 1 ? 's' : ''}
                      </>
                    )}
                  </small>
                  <div style={{ maxWidth: 280, width: '100%' }}>
                    <InputGroup>
                      <InputGroup.Text className="bg-light border-end-0">
                        <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                      </InputGroup.Text>
                      <Form.Control
                        className="border-start-0 bg-light"
                        placeholder="Name, code…"
                        value={searchText}
                        onChange={(event) => setSearchText(event.target.value)}
                        disabled={!company}
                      />
                      {searchText && (
                        <Button variant="outline-secondary" onClick={() => setSearchText('')}>
                          <IconifyIcon icon="solar:close-circle-broken" />
                        </Button>
                      )}
                    </InputGroup>
                  </div>
                </div>
              </CardHeader>
              <CardBody className="p-3">
                <TableView
                  data={categories}
                  columns={columns}
                  actions={actions}
                  loading={categoriesLoading}
                  emptyText={!company ? 'Select a company to load asset categories.' : 'No asset categories found. Create the first one.'}
                  srStartsFrom={(pagination.currentPage - 1) * pageSize}
                  onRowClick={(row) => openModal('view', row)}
                />

                {company && !categoriesLoading && (
                  <div className="mt-3">
                    <PaginationBar
                      info={pagination}
                      onPage={(page) => setCurrentPage(page)}
                      pageSize={pageSize}
                      onPageSizeChange={(size) => {
                        setPageSize(size)
                        setCurrentPage(1)
                      }}
                    />
                  </div>
                )}
              </CardBody>
            </Card>
          </Col>
        </Row>

        <AssetCategoryModal
          show={categoryModal.open}
          mode={modalMode}
          item={selected}
          onHide={() => {
            categoryModal.hide()
            setSelected(null)
            setModalError('')
          }}
          onSave={handleSave}
          submitting={isCreating || isUpdating}
          error={modalError}
          depreciationMethods={depreciationMethods}
          company={company}
        />

        <DeleteConfirmModal
          show={deleteModal.open}
          onHide={() => {
            deleteModal.hide()
            setSelected(null)
            setDeleteError('')
          }}
          onConfirm={handleDeleteConfirm}
          title="Delete Asset Category"
          message="Are you sure you want to delete this asset category?"
          itemName={selected?.name}
          submitting={isDeleting}
          error={deleteError}
        />

        <HistoryViewModal show={historyModal.open} fetchData={() => fetchHistory(null)} onHide={historyModal.hide} />

        <RecordHistoryModal
          show={recordHistory.open}
          fetchData={() => fetchHistory(selected?.id ?? null)}
          onHide={() => {
            recordHistory.hide()
            setSelected(null)
          }}
          modelName="Asset Category"
        />
      </>
    </PageAccessGuard>
  )
}

export default AssetCategoryPageContent
