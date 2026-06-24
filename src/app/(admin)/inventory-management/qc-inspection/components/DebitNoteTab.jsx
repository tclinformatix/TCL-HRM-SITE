'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { Col, Row, Card, CardHeader, CardBody, Badge } from 'react-bootstrap'
import Button from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import FilterContainer from '@/components/FilterContainer'
import TableSearch from '@/components/TableSearch'
import useUrlFilter from '@/hooks/useUrlFilter'
import { useModal } from '@/hooks/useModalView'
import { toPositiveInt } from '@/utils/query'
import { EMPTY_PAGINATION } from '@/utils/pagination'
import { debitNoteApi } from '../utils/debitNoteApi'
import DebitNoteDetailModal from '../modals/DebitNoteDetailModal'

const DebitNoteTab = ({ companyId, companyOptions = [], onCompanyChange, showAlert }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const company = companyId
  const status = searchParams.get('status') || ''
  const grn = searchParams.get('grn') || ''
  const supplier = searchParams.get('supplier') || ''
  const reasonType = searchParams.get('reason_type') || ''
  const pageNo = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 10), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  // Dropdown options states loaded from utils
  const [statuses, setStatuses] = useState({})
  const [reasons, setReasons] = useState({})
  const [grns, setGrns] = useState([])
  const [suppliers, setSuppliers] = useState([])

  const [dataList, setDataList] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [loading, setLoading] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [searchText, setSearchText] = useState(searchTextFromUrl)
  const [selected, setSelected] = useState(null)
  
  const detailModal = useModal()

  // Sync Search state with URL with debounce
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  // Load dropdown utility options
  const loadOptions = useCallback(async (companyId) => {
    if (!companyId) {
      setStatuses({})
      setReasons({})
      setGrns([])
      setSuppliers([])
      return
    }

    try {
      const utils = await debitNoteApi.getUtils(companyId)
      setStatuses(utils?.debit_note_status || {})
      setReasons(utils?.debit_note_reason_type || {})
      setGrns(Array.isArray(utils?.grn) ? utils.grn : [])
      setSuppliers(Array.isArray(utils?.suppliers) ? utils.suppliers : [])
    } catch (err) {
      if (showAlert) showAlert(err.message || 'Failed to load options.', 'danger')
    }
  }, [showAlert])

  useEffect(() => {
    loadOptions(company)
  }, [company, loadOptions])

  // Fetch the debit notes list
  const fetchList = useCallback(async (companyId, pageNum, size, filters = {}) => {
    if (!companyId) {
      setDataList([])
      setPagination(EMPTY_PAGINATION)
      return
    }
    setLoading(true)
    try {
      const data = await debitNoteApi.list(companyId, size, pageNum, filters)
      setDataList(data.results || [])
      setPagination({
        currentPage: data.pagination?.current_page ?? 1,
        totalPage: data.pagination?.total_pages ?? 1,
        previousPage: data.pagination?.has_previous ? pageNum - 1 : null,
        nextPage: data.pagination?.has_next ? pageNum + 1 : null,
        totalRecords: data.pagination?.total_count ?? 0,
      })
    } catch (err) {
      if (showAlert) showAlert(err.message || 'Failed to fetch debit note records.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [showAlert])

  const activeFilters = useMemo(() => {
    const filters = {}
    if (status) filters.status = status
    if (grn) filters.grn = grn
    if (supplier) filters.supplier = supplier
    if (reasonType) filters.reason_type = reasonType
    if (searchTextFromUrl) filters.search = searchTextFromUrl
    return filters
  }, [status, grn, supplier, reasonType, searchTextFromUrl])

  // Fetch list on filter or pagination change
  useEffect(() => {
    if (!company) return
    const debounce = setTimeout(() => {
      fetchList(company, pageNo, pageSize, activeFilters)
    }, 350)
    return () => clearTimeout(debounce)
  }, [company, pageNo, pageSize, activeFilters, fetchList])

  const handleFilterChange = useCallback((key, value) => {
    patchUrl({ [key]: value, page: '1' })
  }, [patchUrl])

  const handleResetFilters = useCallback(() => {
    setSearchText('')
    patchUrl({}, ['status', 'grn', 'supplier', 'reason_type', 'search', 'page'])
  }, [patchUrl])

  const handleRowClick = useCallback(async (row) => {
    if (!row || !row.id) return
    setDetailLoading(true)
    try {
      const detail = await debitNoteApi.getDetails(row.id)
      setSelected(detail?.data || detail)
      detailModal.show()
    } catch (err) {
      if (showAlert) showAlert(err.message || 'Failed to fetch debit note details.', 'danger')
    } finally {
      setDetailLoading(false)
    }
  }, [detailModal, showAlert])

  const formatAmount = useCallback((val) => {
    const num = Number(val || 0)
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    })
  }, [])

  const statusOptions = useMemo(() => {
    return Object.entries(statuses || {}).map(([key, value]) => ({
      value: key,
      label: value,
    }))
  }, [statuses])

  const reasonOptions = useMemo(() => {
    return Object.entries(reasons || {}).map(([key, value]) => ({
      value: key,
      label: value,
    }))
  }, [reasons])

  const grnOptions = useMemo(() => {
    return grns.map((g) => ({
      value: g.id,
      label: g.grn_no ? `${g.grn_no} (Challan: ${g.challan_no || 'N/A'})` : 'N/A',
    }))
  }, [grns])

  const supplierOptions = useMemo(() => {
    return suppliers.map((s) => ({
      value: s.id,
      label: s.supplier_name || 'N/A',
    }))
  }, [suppliers])

  const columns = useMemo(() => [
    {
      key: 'debit_note_no',
      label: 'Debit Note No',
      underlineOnHover: true,
      width: 150,
      render: (value) => (
        <div className="text-wrap fw-semibold text-dark font-monospace" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'created_at',
      label: 'Date',
      align: 'center',
      width: 120,
      render: (value) => (
        <div className="text-center text-dark font-monospace" style={{ minWidth: '120px' }}>
          {value ? new Date(value).toLocaleDateString() : '—'}
        </div>
      ),
    },
    {
      key: 'qc_no',
      label: 'QC Ref No',
      width: 150,
      render: (value) => (
        <div className="text-wrap text-dark font-monospace" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'grn_no',
      label: 'GRN No',
      width: 150,
      render: (value) => (
        <div className="text-wrap text-dark font-monospace" style={{ whiteSpace: 'normal', minWidth: '150px' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'supplier_name',
      label: 'Supplier',
      width: 180,
      render: (value) => (
        <div className="text-wrap text-muted fw-semibold fs-12" style={{ whiteSpace: 'normal' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'reason_type_display',
      label: 'Reason Type',
      width: 180,
      render: (value) => (
        <div className="text-wrap text-muted fs-12" style={{ whiteSpace: 'normal' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'total_amount_base',
      label: 'Debit Amount',
      align: 'end',
      width: 140,
      render: (value) => (
        <div className="text-end font-monospace fw-semibold text-dark pe-2">
          {formatAmount(value)}
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center',
      width: 120,
      render: (value, record) => {
        let bgVariant = 'secondary'
        const labelText = record.status_display || value || '—'

        if (value === 'DRAFT') {
          bgVariant = 'light text-dark border'
        } else if (value === 'PENDING_APPROVAL') {
          bgVariant = 'warning'
        } else if (value === 'APPROVED') {
          bgVariant = 'success'
        } else if (value === 'REJECTED') {
          bgVariant = 'danger'
        }

        return (
          <Badge bg={bgVariant} className="fw-semibold">
            {labelText}
          </Badge>
        )
      },
    },
  ], [formatAmount])

  const actions = useMemo(() => [
    {
      key: 'view',
      label: 'View',
      icon: 'solar:eye-broken',
      variant: 'soft-info',
      onClick: handleRowClick,
    }
  ], [handleRowClick])

  const activeFilterCount = useMemo(() => {
    return [status, grn, supplier, reasonType].filter(Boolean).length
  }, [status, grn, supplier, reasonType])

  return (
    <div className="p-3">
      <FilterContainer activeFilterCount={activeFilterCount}>
        <Row className="g-2 align-items-stretch">
          {/* Company */}
          <Col xs={12} sm={6} md={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={companyOptions}
              value={company}
              label="Company"
              onChange={(e) => onCompanyChange(e.target.value)}
              placeholder="Select Company"
              showIcon={false}
              required
            />
          </Col>

          {/* GRN */}
          <Col xs={12} sm={6} md={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={grnOptions}
              value={grn}
              label="GRN"
              onChange={(e) => handleFilterChange('grn', e.target.value)}
              placeholder="Select GRN"
              showIcon={false}
              disabled={!company}
            />
          </Col>

          {/* Supplier */}
          <Col xs={12} sm={6} md={2} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={supplierOptions}
              value={supplier}
              label="Supplier"
              onChange={(e) => handleFilterChange('supplier', e.target.value)}
              placeholder="Select Supplier"
              showIcon={false}
              disabled={!company}
            />
          </Col>

          {/* Reason Type */}
          <Col xs={12} sm={6} md={2} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={reasonOptions}
              value={reasonType}
              label="Reason Type"
              onChange={(e) => handleFilterChange('reason_type', e.target.value)}
              placeholder="Select Reason Type"
              showIcon={false}
              disabled={!company}
            />
          </Col>

          {/* Status */}
          <Col xs={12} sm={6} md={2} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={statusOptions}
              value={status}
              label="Status"
              onChange={(e) => handleFilterChange('status', e.target.value)}
              placeholder="Select Status"
              showIcon={false}
              disabled={!company}
            />
          </Col>
        </Row>

        <Row className="mt-2">
          <Col xs={12} className="d-flex justify-content-end gap-2 pb-1">
            <Button
              variant="outline-secondary"
              size="sm"
              onClick={handleResetFilters}
              style={{ height: 38 }}
              className="d-inline-flex align-items-center gap-1"
              disabled={!company}>
              <IconifyIcon icon="solar:restart-broken" className="fs-16" /> Reset
            </Button>
          </Col>
        </Row>
      </FilterContainer>

      {!company && (
        <div className="bg-primary bg-opacity-10 text-primary p-2 rounded mb-3 small d-flex align-items-start">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 mt-1 fs-16 flex-shrink-0" />
          <span>Select a company to view and manage its debit notes.</span>
        </div>
      )}

      <Card className="border mb-2">
        <CardHeader className="py-2 border-bottom">
          <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <small className="text-muted">
              {company && !loading && !detailLoading && (
                <>
                  Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                  <span className="fw-semibold text-dark">{pagination.totalPage}</span> -{' '}
                  <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record
                  {pagination.totalRecords !== 1 ? 's' : ''}
                </>
              )}
            </small>

            <TableSearch
              value={searchText}
              onChange={setSearchText}
              placeholder="Search by debit note, QC, supplier..."
              disabled={!company}
              width={320}
            />
          </div>
        </CardHeader>

        <CardBody className="p-0">
          <TableView
            data={dataList}
            columns={columns}
            actions={actions}
            loading={loading || detailLoading}
            emptyText={company ? 'No debit notes found matching filters.' : 'Select a company to load debit notes.'}
            onRowClick={handleRowClick}
            rowClassName="entity-list-row cursor-pointer"
          />

          {company && !loading && !detailLoading && dataList.length > 0 && (
            <div className="p-3 border-top">
              <PaginationBar
                info={{
                  currentPage: pagination.currentPage,
                  totalPage: pagination.totalPage,
                  previousPage: pageNo > 1 ? pageNo - 1 : null,
                  nextPage: pageNo < pagination.totalPage ? pageNo + 1 : null,
                  totalRecords: pagination.totalRecords,
                }}
                onPage={(p) => patchUrl({ page: String(p) })}
                pageSize={pageSize}
                onPageSizeChange={(sz) => patchUrl({ page_size: String(sz), page: '1' })}
              />
            </div>
          )}
        </CardBody>
      </Card>

      <DebitNoteDetailModal
        show={detailModal.open}
        onHide={detailModal.hide}
        debitNote={selected}
      />
    </div>
  )
}

export default DebitNoteTab
