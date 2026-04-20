'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Alert, Badge, Col, Row } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import PageTitle from '@/components/PageTitle'
import LoadingComponent from '@/components/LoadingComponent'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import { useModal } from '@/hooks/useModalView'
import { assetCategoryApi } from '../asset-category/utils/assetCategoryApi'
import { assetSubCategoryApi } from '../asset-sub-category/utils/assetSubCategoryApi'
import { assetApi } from './utils/assetApi'
import AssetFilters from './components/AssetFilters'
import AssetTableSection from './components/AssetTableSection'
import AssetModal from './modals/AssetModal'

const DEFAULT_PAGE_SIZE = 20
const EMPTY_PAGINATION = { currentPage: 1, totalPage: 1, previousPage: null, nextPage: null, totalRecords: 0 }

const toOpt = (arr, valFn, labelFn) => arr.map((item) => ({ value: valFn(item), label: labelFn(item) }))

const AssetPage = () => {
  const router = useRouter()

  const can = useMemo(
    () => ({
      create: true,
      delete: true,
      auditView: true,
      auditViewModel: true,
    }),
    [],
  )

  const historyModal = useModal()
  const recordHistory = useModal()

  const [alert, setAlert] = useState({ show: false, message: '', type: '' })
  const [companies, setCompanies] = useState([])
  const [company, setCompany] = useState('')
  const [assets, setAssets] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)
  const [initLoading, setInitLoading] = useState(true)
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [categoryOptions, setCategoryOptions] = useState([])
  const [subCategoryOptions, setSubCategoryOptions] = useState([])
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [modalError, setModalError] = useState('')
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [selectedAsset, setSelectedAsset] = useState(null)
  const [deleteError, setDeleteError] = useState('')
  const [deleting, setDeleting] = useState(false)

  const showAlert = useCallback((message, type) => {
    window.scrollTo({ top: 0, behavior: 'smooth' })
    setAlert({ show: true, message, type })
    setTimeout(() => setAlert((prev) => ({ ...prev, show: false })), 5000)
  }, [])

  const companyName = useMemo(() => companies.find((item) => item.id === company)?.company_name ?? '', [companies, company])

  useEffect(() => {
    document.title = companyName ? `Assets - ${companyName} - NEXORA` : 'Assets - NEXORA'
    return () => {
      document.title = 'NEXORA'
    }
  }, [companyName])

  const fetchAssets = useCallback(
    async (companyId, page, size) => {
      if (!companyId) return
      setTableLoading(true)
      try {
        const data = await assetApi.get(companyId, size, page)
        setAssets(data.results || [])
        setPagination({
          currentPage: data.current_page ?? 1,
          totalPage: data.total_pages ?? 1,
          previousPage: data.previous,
          nextPage: data.next,
          totalRecords: data.count ?? 0,
        })
      } catch (err) {
        showAlert(err.message || 'Failed to fetch assets.', 'danger')
      } finally {
        setTableLoading(false)
      }
    },
    [showAlert],
  )

  const loadCreateOptions = useCallback(
    async (companyId) => {
      if (!companyId) {
        setCategoryOptions([])
        setSubCategoryOptions([])
        return
      }

      try {
        const [categoryData, subCategoryData] = await Promise.all([
          assetCategoryApi.get(companyId, 200, 1),
          assetSubCategoryApi.get(companyId, 200, 1),
        ])

        setCategoryOptions(categoryData.results || [])
        setSubCategoryOptions(subCategoryData.results || [])
      } catch (err) {
        setCategoryOptions([])
        setSubCategoryOptions([])
        showAlert(err.message || 'Failed to load asset options.', 'danger')
      }
    },
    [showAlert],
  )

  useEffect(() => {
    ;(async () => {
      try {
        const data = await assetCategoryApi.getUtils(null)
        const companyList = data.companies || []
        setCompanies(companyList)

        if (companyList.length > 0) {
          const firstCompanyId = companyList[0].id
          setCompany(firstCompanyId)
          await Promise.all([loadCreateOptions(firstCompanyId), fetchAssets(firstCompanyId, 1, DEFAULT_PAGE_SIZE)])
        }
      } catch (err) {
        showAlert(err.message || 'Failed to load companies.', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const handleCompanyChange = useCallback(
    async (id) => {
      setCompany(id)
      setAssets([])
      setPagination(EMPTY_PAGINATION)
      await Promise.all([loadCreateOptions(id), fetchAssets(id, 1, pageSize)])
    },
    [fetchAssets, loadCreateOptions, pageSize],
  )

  const handlePageSizeChange = useCallback(
    (size) => {
      setPageSize(size)
      fetchAssets(company, 1, size)
    },
    [company, fetchAssets],
  )

  const handleSave = useCallback(
    async (payload) => {
      setSubmitting(true)
      setModalError('')

      try {
        await assetApi.create(payload)
        setShowCreateModal(false)
        showAlert('Asset created successfully.', 'success')
        await fetchAssets(company, pagination.currentPage, pageSize)
      } catch (err) {
        setModalError(err.message || 'Failed to create asset.')
      } finally {
        setSubmitting(false)
      }
    },
    [company, fetchAssets, pagination.currentPage, pageSize, showAlert],
  )

  const handleDeleteConfirm = useCallback(async () => {
    if (!selectedAsset?.id) return

    setDeleting(true)
    setDeleteError('')
    try {
      const result = await assetApi.delete(selectedAsset.id)
      setShowDeleteModal(false)
      setSelectedAsset(null)
      showAlert(result?.message || 'Asset deleted successfully.', 'success')
      await fetchAssets(company, pagination.currentPage, pageSize)
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete asset.')
    } finally {
      setDeleting(false)
    }
  }, [selectedAsset, showAlert, fetchAssets, company, pagination.currentPage, pageSize])

  const companyOptions = useMemo(
    () =>
      toOpt(
        companies,
        (item) => item.id,
        (item) => item.company_name,
      ),
    [companies],
  )

  const columns = useMemo(
    () => [
      {
        key: 'asset_code',
        label: 'Code',
        render: (value) => (
          <Badge bg="secondary" className="bg-opacity-10 text-secondary fw-normal fs-14 font-monospace">
            {value ?? '—'}
          </Badge>
        ),
      },
      {
        key: 'name',
        label: 'Name',
        render: (value) => <span className="asset-name-link fw-medium text-dark">{value ?? '—'}</span>,
      },
      { key: 'category_name', label: 'Category' },
      { key: 'sub_category_name', label: 'Sub Category' },
      {
        key: 'status',
        label: 'Status',
        render: (value) => {
          if (!value) return '—'
          return String(value)
            .replace(/_/g, ' ')
            .toLowerCase()
            .replace(/\b\w/g, (char) => char.toUpperCase())
        },
      },
    ],
    [],
  )

  const actions = useMemo(
    () => [
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: can.delete,
        onClick: (asset) => {
          setSelectedAsset(asset)
          setDeleteError('')
          setShowDeleteModal(true)
        },
      },
      {
        key: 'history',
        label: 'View History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can.auditView,
        onClick: (asset) => {
          setSelectedAsset(asset)
          recordHistory.show()
        },
      },
    ],
    [can.auditView, can.delete, recordHistory],
  )

  if (initLoading) {
    return <LoadingComponent subName="Asset Management" title="Assets" message="Loading..." />
  }

  return (
    <>
      <PageTitle subName="Asset Management" title="Assets" />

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
          <AssetFilters
            companyOptions={companyOptions}
            company={company}
            onCompanyChange={handleCompanyChange}
            canCreate={can.create}
            canAuditViewModel={can.auditViewModel}
            onCreateAsset={() => setShowCreateModal(true)}
            onOpenHistory={historyModal.show}
          />

          <AssetTableSection
            data={assets}
            columns={columns}
            actions={actions}
            pagination={pagination}
            tableLoading={tableLoading}
            pageSize={pageSize}
            onPageSizeChange={handlePageSizeChange}
            onPageChange={(page) => fetchAssets(company, page, pageSize)}
            company={company}
            onRowClick={(row) => router.push(`/asset-management/asset/${row.id}?company_id=${company}`)}
            rowClassName={() => 'asset-list-row'}
          />
        </Col>
      </Row>

      <AssetModal
        show={showCreateModal}
        company={company}
        companyName={companyName}
        categoryOptions={categoryOptions}
        subCategoryOptions={subCategoryOptions}
        onHide={() => {
          setShowCreateModal(false)
          setModalError('')
        }}
        onSave={handleSave}
        submitting={submitting}
        error={modalError}
      />

      <DeleteConfirmModal
        show={showDeleteModal}
        onHide={() => {
          setShowDeleteModal(false)
          setSelectedAsset(null)
          setDeleteError('')
        }}
        onConfirm={handleDeleteConfirm}
        title="Delete Asset"
        message="Are you sure you want to delete this asset?"
        itemName={selectedAsset?.name}
        submitting={deleting}
        error={deleteError}
      />

      <HistoryViewModal show={historyModal.open} fetchData={assetApi.getHistory} onHide={historyModal.hide} />

      <RecordHistoryModal
        show={recordHistory.open}
        fetchData={() => assetApi.getHistory(selectedAsset?.id)}
        onHide={() => {
          recordHistory.hide()
          setSelectedAsset(null)
        }}
        modelName="Asset"
      />

      <style jsx global>{`
        .asset-list-row:hover .asset-name-link {
          text-decoration: underline;
          text-decoration-thickness: 1px;
          text-underline-offset: 2px;
        }
      `}</style>
    </>
  )
}

export default AssetPage
