'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { Col, Row, Form, InputGroup, Card, CardHeader, CardBody, Badge } from 'react-bootstrap'
import Button from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableView from '@/components/TableView'
import PaginationBar from '@/components/PaginationBar'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import FilterContainer from '@/components/FilterContainer'
import useUrlFilter from '@/hooks/useUrlFilter'
import { useModal } from '@/hooks/useModalView'
import DebitNoteDetailModal from '../modals/DebitNoteDetailModal'

const DUMMY_DEBIT_NOTES = [
  {
    id: 1,
    debit_note_no: 'DN-2026-0001',
    date: '2026-06-22',
    qc_no: 'QC-2026-0015',
    supplier_name: 'Apex Steel Industries',
    original_amount: 150000.000,
    debit_amount: 15200.000,
    reason: 'Defective raw materials returned',
    status: 'APPROVED',
    status_display: 'Approved',
    items: [
      { sku: 'ITM-STL-001', name: 'Deformed Steel Bar 16mm', qty: 10.000, price: 1520.000, total: 15200.000 }
    ]
  },
  {
    id: 2,
    debit_note_no: 'DN-2026-0002',
    date: '2026-06-20',
    qc_no: 'QC-2026-0012',
    supplier_name: 'Global Cement Traders',
    original_amount: 850000.000,
    debit_amount: 125000.000,
    reason: 'Short delivery discrepancy',
    status: 'PENDING_APPROVAL',
    status_display: 'Pending Approval',
    items: [
      { sku: 'ITM-CMT-002', name: 'Portland Cement (50kg)', qty: 250.000, price: 500.000, total: 125000.000 }
    ]
  },
  {
    id: 3,
    debit_note_no: 'DN-2026-0003',
    date: '2026-06-18',
    qc_no: 'QC-2026-0009',
    supplier_name: 'Vertex Pipe Solutions',
    original_amount: 45000.000,
    debit_amount: 4500.000,
    reason: 'Grade mismatch during inspection',
    status: 'DRAFT',
    status_display: 'Draft',
    items: [
      { sku: 'ITM-PIP-005', name: 'UPVC Pipe 4 inch', qty: 15.000, price: 300.000, total: 4500.000 }
    ]
  },
  {
    id: 4,
    debit_note_no: 'DN-2026-0004',
    date: '2026-06-15',
    qc_no: 'QC-2026-0005',
    supplier_name: 'Horizon Electricals Ltd',
    original_amount: 320000.000,
    debit_amount: 320000.000,
    reason: 'Failed total testing compliance',
    status: 'APPROVED',
    status_display: 'Approved',
    items: [
      { sku: 'ITM-ELC-012', name: 'Copper Wire 1.5rm', qty: 80.000, price: 4000.000, total: 320000.000 }
    ]
  },
  {
    id: 5,
    debit_note_no: 'DN-2026-0005',
    date: '2026-06-10',
    qc_no: 'QC-2026-0002',
    supplier_name: 'Nippon Paints Agency',
    original_amount: 95000.000,
    debit_amount: 9500.000,
    reason: 'Expired items batch delivery',
    status: 'REJECTED',
    status_display: 'Rejected',
    items: [
      { sku: 'ITM-PNT-089', name: 'Weathercoat Acrylic Paint 20L', qty: 2.000, price: 4750.000, total: 9500.000 }
    ]
  }
]

const DebitNoteTab = ({ companyId, companyOptions = [], onCompanyChange }) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const company = companyId
  const pageNo = Number(searchParams.get('page') || '1')
  const pageSize = Number(searchParams.get('page_size') || '10')
  const searchParam = searchParams.get('search') || ''
  const dateFrom = searchParams.get('date_from') || ''
  const dateTo = searchParams.get('date_to') || ''

  const [status, setStatus] = useState('')
  const [dataList, setDataList] = useState([])
  const [loading, setLoading] = useState(false)
  const [searchText, setSearchText] = useState(searchParam)
  const [selected, setSelected] = useState(null)
  
  const detailModal = useModal()

  const statusOptions = useMemo(() => [
    { value: 'DRAFT', label: 'Draft' },
    { value: 'PENDING_APPROVAL', label: 'Pending Approval' },
    { value: 'APPROVED', label: 'Approved' },
    { value: 'REJECTED', label: 'Rejected' },
  ], [])

  // Sync Search state with URL with debounce
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  // Simulated fetching from static dummy data
  useEffect(() => {
    if (!company) {
      setDataList([])
      return
    }

    setLoading(true)
    const timer = setTimeout(() => {
      let filtered = [...DUMMY_DEBIT_NOTES]

      if (searchParam) {
        const query = searchParam.toLowerCase()
        filtered = filtered.filter(
          (item) =>
            item.debit_note_no.toLowerCase().includes(query) ||
            item.qc_no.toLowerCase().includes(query) ||
            item.supplier_name.toLowerCase().includes(query) ||
            item.reason.toLowerCase().includes(query)
        )
      }

      if (status) {
        filtered = filtered.filter((item) => item.status === status)
      }

      if (dateFrom) {
        filtered = filtered.filter((item) => item.date >= dateFrom)
      }

      if (dateTo) {
        filtered = filtered.filter((item) => item.date <= dateTo)
      }

      setDataList(filtered)
      setLoading(false)
    }, 300)

    return () => clearTimeout(timer)
  }, [company, searchParam, status, dateFrom, dateTo])

  const handleFilterChange = useCallback((key, value) => {
    patchUrl({ [key]: value, page: '1' })
  }, [patchUrl])

  const handleResetFilters = useCallback(() => {
    setStatus('')
    setSearchText('')
    patchUrl({}, ['status', 'date_from', 'date_to', 'search', 'page'])
  }, [patchUrl])

  const handleRowClick = useCallback((row) => {
    setSelected(row)
    detailModal.show()
  }, [detailModal])

  const formatAmount = useCallback((val) => {
    const num = Number(val || 0)
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    })
  }, [])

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
      key: 'date',
      label: 'Date',
      width: 120,
      render: (value) => (
        <div className="text-dark font-monospace" style={{ minWidth: '120px' }}>
          {value || '—'}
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
      key: 'original_amount',
      label: 'Original Amount',
      align: 'right',
      width: 140,
      render: (value) => (
        <div className="text-end font-monospace text-dark pe-2">
          {formatAmount(value)}
        </div>
      ),
    },
    {
      key: 'debit_amount',
      label: 'Debit Amount',
      align: 'right',
      width: 140,
      render: (value) => (
        <div className="text-end font-monospace fw-semibold text-dark pe-2">
          {formatAmount(value)}
        </div>
      ),
    },
    {
      key: 'reason',
      label: 'Reason',
      width: 220,
      render: (value) => (
        <div className="text-wrap text-muted fs-12" style={{ whiteSpace: 'normal', minWidth: '200px' }}>
          {value || '—'}
        </div>
      ),
    },
    {
      key: 'status',
      label: 'Status',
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
    return [status, dateFrom, dateTo].filter(Boolean).length
  }, [status, dateFrom, dateTo])

  // Simple client-side pagination metadata
  const pagination = useMemo(() => {
    const totalRecords = dataList.length
    const totalPage = Math.max(1, Math.ceil(totalRecords / pageSize))
    const startIdx = (pageNo - 1) * pageSize
    const paginatedRecords = dataList.slice(startIdx, startIdx + pageSize)
    
    return {
      currentPage: pageNo,
      totalPage,
      totalRecords,
      paginatedRecords,
    }
  }, [dataList, pageNo, pageSize])

  return (
    <div className="p-3">
      <FilterContainer activeFilterCount={activeFilterCount}>
        <Row className="g-2 align-items-stretch">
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

          <Col xs={12} sm={6} md={3} className="d-flex">
            <UniversalSearchableDropdown
              className="h-100 w-100 d-flex flex-column"
              options={statusOptions}
              value={status}
              label="Status"
              onChange={(e) => { setStatus(e.target.value); patchUrl({ page: '1' }) }}
              placeholder="Select Status"
              showIcon={false}
              disabled={!company}
            />
          </Col>

          <Col xs={12} sm={6} md={3} className="d-flex">
            <Form.Group className="w-100">
              <Form.Label className="fs-12 text-muted mb-1">Date From</Form.Label>
              <Form.Control
                type="date"
                className="form-control-sm"
                style={{ height: 38 }}
                value={dateFrom}
                onChange={(e) => handleFilterChange('date_from', e.target.value)}
                disabled={!company}
              />
            </Form.Group>
          </Col>

          <Col xs={12} sm={6} md={3} className="d-flex">
            <Form.Group className="w-100">
              <Form.Label className="fs-12 text-muted mb-1">Date To</Form.Label>
              <Form.Control
                type="date"
                className="form-control-sm"
                style={{ height: 38 }}
                value={dateTo}
                onChange={(e) => handleFilterChange('date_to', e.target.value)}
                disabled={!company}
              />
            </Form.Group>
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
              {company && !loading && (
                <>
                  Page <span className="fw-semibold text-dark">{pagination.currentPage}</span> of{' '}
                  <span className="fw-semibold text-dark">{pagination.totalPage}</span> -{' '}
                  <span className="fw-semibold text-dark">{pagination.totalRecords}</span> total record
                  {pagination.totalRecords !== 1 ? 's' : ''}
                </>
              )}
            </small>

            <div style={{ maxWidth: 350, width: '100%' }}>
              <InputGroup size="sm">
                <InputGroup.Text className="bg-light border-end-0">
                  <IconifyIcon icon="solar:magnifer-broken" className="text-muted" />
                </InputGroup.Text>
                <Form.Control
                  className="border-start-0 bg-light"
                  placeholder="Search by debit note, QC, supplier, reason"
                  value={searchText}
                  onChange={(e) => setSearchText(e.target.value)}
                  disabled={!company}
                />
                {searchText && (
                  <Button variant="outline-secondary" size="sm" onClick={() => setSearchText('')}>
                    <IconifyIcon icon="solar:close-circle-broken" />
                  </Button>
                )}
              </InputGroup>
            </div>
          </div>
        </CardHeader>

        <CardBody className="p-0">
          <TableView
            data={pagination.paginatedRecords}
            columns={columns}
            actions={actions}
            loading={loading}
            emptyText={company ? 'No debit notes found matching filters.' : 'Select a company to load debit notes.'}
            onRowClick={handleRowClick}
            rowClassName="entity-list-row cursor-pointer"
          />

          {company && !loading && dataList.length > 0 && (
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
