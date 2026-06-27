'use client'

import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { Card, CardHeader, CardBody } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableSearch from '@/components/TableSearch'
import TableView from '@/components/TableView'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import LineEditorModal from './LineEditorModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import { openingStockApi } from '../utils/opening-stockApi'
import { showToast } from '@/utils/toast'
import { useSearchParams } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'
import { toPositiveInt } from '@/utils/query'
import PaginationBar from '@/components/PaginationBar'
import { EMPTY_PAGINATION } from '@/utils/pagination'
import { formatNumber } from '@/utils/numberFormatter'

const LineItemsTable = ({
  isDraft = false,
  canUpdate = false,
  canAuditView = false,
  canAuditViewModel = false,
  companyId = '',
  costCenterId = '',
  warehouseId = '',
  openingStockId = '',
}) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const pageNo = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 20), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  const [searchText, setSearchText] = useState(searchTextFromUrl)
  const [lines, setLines] = useState([])
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)

  // Local editor modal state
  const [showEditorModal, setShowEditorModal] = useState(false)
  const [editingLine, setEditingLine] = useState(null)
  const [modalSubmitting, setModalSubmitting] = useState(false)

  // Local delete confirm state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [lineToDelete, setLineToDelete] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  // Local history modal state
  const [showLineHistory, setShowLineHistory] = useState(false)
  const [historyLine, setHistoryLine] = useState(null)
  const [showLineModelHistory, setShowLineModelHistory] = useState(false)

  const handleStartHistory = (line) => {
    setHistoryLine(line)
    setShowLineHistory(true)
  }

  // Sync Search state with URL with debounce (450ms)
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  // Helper to fetch details and update local lines state
  const refreshLinesOnly = useCallback(async (p = pageNo, sz = pageSize, s = searchTextFromUrl) => {
    if (!openingStockId) return
    setTableLoading(true)
    try {
      const response = await openingStockApi.getLines(openingStockId, sz, p, s)
      const lineData = response?.results || []
      setLines(lineData)
      setPagination({
        currentPage: response?.current_page || 1,
        totalPage: response?.total_pages || 1,
        previousPage: p > 1 ? p - 1 : null,
        nextPage: p < (response?.total_pages || 1) ? p + 1 : null,
        totalRecords: response?.count || 0,
      })
    } catch (err) {
      console.error('Failed to refresh line items:', err)
      showToast('Failed to load line items.', 'danger')
    } finally {
      setTableLoading(false)
    }
  }, [openingStockId, pageNo, pageSize, searchTextFromUrl])

  // Fetch line items when openingStockId, pageNo, pageSize, or search changes
  useEffect(() => {
    if (openingStockId) {
      refreshLinesOnly(pageNo, pageSize, searchTextFromUrl)
    }
  }, [openingStockId, pageNo, pageSize, searchTextFromUrl, refreshLinesOnly])

  const handleStartAdd = () => {
    setEditingLine(null)
    setShowEditorModal(true)
  }

  const handleStartEdit = (line) => {
    setEditingLine(line)
    setShowEditorModal(true)
  }

  const handleModalSubmit = async (payload) => {
    setModalSubmitting(true)
    try {
      if (editingLine) {
        // Since API update only expects a subset of fields, we pick them
        const updatePayload = {
          quantity: payload.quantity,
          unit_cost: payload.unit_cost,
          bin_id: payload.bin_id,
          remarks: payload.remarks,
        }
        await openingStockApi.updateLine(openingStockId, editingLine.id, updatePayload)
        showToast('Line item updated successfully.', 'success')
      } else {
        await openingStockApi.addLine(openingStockId, payload)
        showToast('Line item added successfully.', 'success')
      }
      setShowEditorModal(false)
      setEditingLine(null)
      await refreshLinesOnly()
    } catch (err) {
      showToast(err.message || 'Failed to save line item.', 'danger')
    } finally {
      setModalSubmitting(false)
    }
  }

  const handleDeleteClick = (line) => {
    setLineToDelete(line)
    setShowDeleteConfirm(true)
  }

  const handleConfirmDelete = async () => {
    if (!lineToDelete) return
    setDeletingId(lineToDelete.id)
    try {
      await openingStockApi.deleteLine(openingStockId, lineToDelete.id)
      showToast('Line item deleted successfully.', 'success')
      await refreshLinesOnly()
      setShowDeleteConfirm(false)
      setLineToDelete(null)
    } catch (err) {
      showToast(err.message || 'Failed to delete line item.', 'danger')
    } finally {
      setDeletingId(null)
    }
  }

  // Format helper functions to 3 decimal places
  const formatVal = (v) => {
    return formatNumber(v, { minimumFractionDigits: 3, maximumFractionDigits: 3 })
  }

  const totals = useMemo(() => {
    return lines.reduce(
      (acc, line) => {
        const cost = Number(line.total_cost) || 0
        return {
          total_cost: acc.total_cost + cost,
        }
      },
      { total_cost: 0 }
    )
  }, [lines])

  const showActions = isDraft && canUpdate

  const columns = useMemo(() => [
    {
      key: 'line_no',
      label: 'Line No',
      align: 'center',
      width: 80,
      render: (value) => (
        <span className="font-monospace text-dark fw-medium">{value || '—'}</span>
      ),
    },
    {
      key: 'item_name',
      label: 'Item Details',
      width: 250,
      render: (_, record) => (
        <div className="text-wrap" style={{ whiteSpace: 'normal', minWidth: '180px' }}>
          <span className="fw-semibold text-dark d-block fs-12">{record.item_name}</span>
          <small className="text-muted font-monospace fs-10">{record.item_sku}</small>
        </div>
      ),
    },
    {
      key: 'quantity',
      label: 'Qty',
      align: 'end',
      width: 110,
      render: (value) => (
        <span className="font-monospace fw-semibold text-dark pe-1">{formatVal(value)}</span>
      ),
    },
    {
      key: 'base_uom_symbol',
      label: 'Base UoM',
      align: 'center',
      width: 100,
      render: (value) => (
        <span className="badge bg-light text-secondary border fs-10 fw-normal">{value || '—'}</span>
      ),
    },
    {
      key: 'entered_quantity',
      label: 'Entered Qty',
      align: 'end',
      width: 120,
      render: (value) => (
        <span className="font-monospace fw-semibold text-dark pe-1">{formatVal(value)}</span>
      ),
    },
    {
      key: 'entered_uom_symbol',
      label: 'Entered UoM',
      align: 'center',
      width: 110,
      render: (value) => (
        <span className="badge bg-secondary-subtle text-secondary fs-10 fw-medium px-2 py-1">{value || '—'}</span>
      ),
    },
    {
      key: 'bin_code',
      label: 'Bin',
      align: 'center',
      width: 140,
      render: (value) => (
        <span className="font-monospace text-dark fs-11 fw-medium">{value || '—'}</span>
      ),
    },
    {
      key: 'batch_number',
      label: 'Batch',
      align: 'center',
      width: 120,
      render: (value) => (
        value ? (
          <span className="badge bg-light text-dark font-monospace fs-10 border px-2 py-1">{value}</span>
        ) : (
          <span className="text-muted">—</span>
        )
      ),
    },
    {
      key: 'unit_cost',
      label: 'Unit Cost',
      align: 'end',
      width: 120,
      render: (value) => (
        <span className="font-monospace text-dark fw-medium pe-2">{formatVal(value)}</span>
      ),
    },
    {
      key: 'total_cost',
      label: 'Total Cost',
      align: 'end',
      width: 130,
      render: (value) => (
        <span className="font-monospace fw-bold text-dark pe-2">{formatVal(value)}</span>
      ),
    },
    {
      key: 'remarks',
      label: 'Remarks',
      width: 180,
      render: (value) => (
        value ? <span className="fs-12 text-wrap text-secondary">{value}</span> : <span className="text-muted">—</span>
      ),
    },
  ], [])

  const actions = useMemo(() => {
    const list = []
    if (showActions) {
      list.push(
        {
          key: 'edit',
          label: 'Edit',
          icon: 'solar:pen-2-broken',
          variant: 'soft-warning',
          onClick: handleStartEdit,
        },
        {
          key: 'delete',
          label: 'Delete',
          icon: 'solar:trash-bin-trash-broken',
          variant: 'soft-danger',
          loading: (record) => deletingId === record.id,
          onClick: handleDeleteClick,
        }
      )
    }
    if (canAuditView) {
      list.push({
        key: 'history',
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        onClick: handleStartHistory,
      })
    }
    return list
  }, [showActions, deletingId, canAuditView])

  const footerCells = useMemo(() => {
    if (lines.length === 0) return null
    return [
      {
        colSpan: 9,
        content: 'Grand Total',
        align: 'end',
        className: 'text-muted small pe-3 fw-bold',
      },
      {
        colSpan: 1,
        content: <span className="pe-2">{formatVal(totals.total_cost)}</span>,
        align: 'end',
        className: 'font-monospace text-success fw-bold',
      },
      {
        colSpan: 1,
        content: '',
      },
      ...(showActions ? [{ colSpan: 1, content: '' }] : []),
    ]
  }, [lines.length, totals.total_cost, showActions])

  return (
    <>
      <Card className="border mb-3">
        <CardHeader className="py-2 bg-light border-bottom">
          <div className="d-flex align-items-center justify-content-between gap-3 flex-wrap">
            <div className="d-flex align-items-center gap-2">
              <IconifyIcon icon="solar:box-minimalistic-broken" className="text-primary fs-18" />
              <h6 className="mb-0 fs-13 fw-bold text-dark">Line Items</h6>
              <span className="badge bg-primary-subtle text-primary rounded-pill px-2 py-1 fs-10 fw-semibold align-middle">
                {pagination.totalRecords ?? 0} {(pagination.totalRecords ?? 0) === 1 ? 'item' : 'items'}
              </span>
            </div>
            <div className="d-flex align-items-center gap-2 flex-wrap ms-auto">
              <TableSearch
                value={searchText}
                onChange={setSearchText}
                placeholder="search by line no, item name, item sku"
                width={280}
                bgClass="bg-white"
              />
              {canAuditViewModel && (
                <AppButton
                  variant="soft-secondary"
                  size="sm"
                  className="d-inline-flex align-items-center text-nowrap gap-1 shadow-sm"
                  onClick={() => setShowLineModelHistory(true)}
                >
                  <IconifyIcon icon="solar:clipboard-check-broken" className="fs-16" />
                  <span>Audit History</span>
                </AppButton>
              )}
              {isDraft && canUpdate && (
                <AppButton
                  variant="primary"
                  size="sm"
                  className="d-inline-flex align-items-center text-nowrap gap-1 shadow-sm border-0"
                  onClick={handleStartAdd}
                >
                  <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                  <span>Add Item</span>
                </AppButton>
              )}
            </div>
          </div>
        </CardHeader>
        <CardBody className="p-0">
          <TableView
            data={lines}
            columns={columns}
            actions={actions}
            loading={tableLoading}
            emptyText={
              lines.length === 0
                ? 'No line items added yet. Click "Add Item" to add a new line item.'
                : 'No line items match your search query.'
            }
            showSerial={false}
            footerCells={footerCells}
          />

          {lines.length > 0 && (
            <div className="py-2 px-3 border-top">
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

      {/* Line Editor Modal */}
      <LineEditorModal
        show={showEditorModal}
        onHide={() => {
          setShowEditorModal(false)
          setEditingLine(null)
        }}
        onSubmit={handleModalSubmit}
        companyId={companyId}
        costCenterId={costCenterId}
        warehouseId={warehouseId}
        lineItem={editingLine}
        submitting={modalSubmitting}
      />

      {/* Delete Line Confirmation Modal */}
      <ActionConfirmModal
        show={showDeleteConfirm}
        onHide={() => {
          setShowDeleteConfirm(false)
          setLineToDelete(null)
        }}
        onConfirm={handleConfirmDelete}
        actionName="Delete"
        variant="danger"
        message="Are you sure you want to delete this line item from the opening stock list?"
        submitting={deletingId !== null}
      />

      {/* Line Item History Modal */}
      <RecordHistoryModal
        show={showLineHistory}
        onHide={() => {
          setShowLineHistory(false)
          setHistoryLine(null)
        }}
        fetchData={() => openingStockApi.getLineHistory(historyLine?.id)}
        modelName={historyLine ? `Line Item: ${historyLine.item_name}` : ''}
      />

      {/* Line Items Model History Modal */}
      <HistoryViewModal
        show={showLineModelHistory}
        onHide={() => setShowLineModelHistory(false)}
        fetchData={openingStockApi.getLineModelHistory}
      />
    </>
  )
}

export default LineItemsTable
