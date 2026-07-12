'use client'

import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { Card, CardHeader, CardBody } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableSearch from '@/components/table/TableSearch'
import TableView from '@/components/table/TableView'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import LineEditorModal from './LineEditorModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { openingStockApi } from '../utils/opening-stockApi'
import { useLineItemsTable } from '../hooks/useLineItemsTable'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import { useSearchParams } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'
import { toPositiveInt } from '@/utils/query'
import PaginationBar from '@/components/table/PaginationBar'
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
  onLinesChange,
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

  // Local editor state
  const [showEditorModal, setShowEditorModal] = useState(false)
  const [modalSubmitting, setModalSubmitting] = useState(false)
  const [editingLineId, setEditingLineId] = useState(null)
  const [editingData, setEditingData] = useState(null)
  const [submittingId, setSubmittingId] = useState(null)
  const [bins, setBins] = useState([])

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
        patchUrl({
 search: searchText,
page: '1' 
})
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
      if (onLinesChange) {
        onLinesChange(lineData)
      }
    } catch (err) {
      console.error('Failed to refresh line items:', err)
      showToast('Failed to load line items.', 'danger')
    } finally {
      setTableLoading(false)
    }
  }, [openingStockId, pageNo, pageSize, searchTextFromUrl, onLinesChange])

  // Fetch line items when openingStockId, pageNo, pageSize, or search changes
  useEffect(() => {
    if (openingStockId) {
      refreshLinesOnly(pageNo, pageSize, searchTextFromUrl)
    }
  }, [openingStockId, pageNo, pageSize, searchTextFromUrl, refreshLinesOnly])

  // Fetch bins based on companyId, costCenterId, and warehouseId
  useEffect(() => {
    if (!companyId || !costCenterId || !warehouseId) {
      setBins([])
      return
    }
    ;(async () => {
      try {
        const utils = await openingStockApi.getUtils(companyId, '', costCenterId, warehouseId)
        setBins(utils?.bins || [])
      } catch (err) {
        console.error('Failed to load bin locations:', err)
      }
    })()
  }, [companyId, costCenterId, warehouseId])

  const binOptions = useOpt(bins, 'id', (b) => b.code ? `${b.code} - ${b.name}` : b.name)

  const handleStartAdd = () => {
    setShowEditorModal(true)
  }

  const handleStartEdit = (line) => {
    setEditingLineId(line.id)
    setEditingData({
      entered_quantity: line.entered_quantity || line.quantity || '',
      unit_cost: line.unit_cost || '',
      bin_id: line.bin || line.bin_id || '',
      remarks: line.remarks || '',
    })
  }

  const handleCancelEdit = () => {
    setEditingLineId(null)
    setEditingData(null)
  }

  const handleSaveEdit = async (lineId) => {
    const qty = Number(editingData.entered_quantity)
    if (isNaN(qty) || qty <= 0) {
      showToast('Please enter a valid quantity greater than 0.', 'warning')
      return
    }
    const cost = Number(editingData.unit_cost)
    if (isNaN(cost) || cost < 0) {
      showToast('Please enter a valid unit cost.', 'warning')
      return
    }

    setSubmittingId(lineId)
    try {
      const payload = {
        quantity: qty,
        unit_cost: cost,
        bin_id: editingData.bin_id || undefined,
        remarks: editingData.remarks?.trim() || undefined,
      }
      await openingStockApi.updateLine(openingStockId, lineId, payload)
      showToast('Line item updated successfully.', 'success')
      setEditingLineId(null)
      setEditingData(null)
      await refreshLinesOnly()
    } catch (err) {
      showToast(err.message || 'Failed to update line item.', 'danger')
    } finally {
      setSubmittingId(null)
    }
  }

  const handleModalSubmit = async (payload) => {
    setModalSubmitting(true)
    try {
      await openingStockApi.addLine(openingStockId, payload)
      showToast('Line item added successfully.', 'success')
      setShowEditorModal(false)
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

  const { columns, actions } = useLineItemsTable({
    isDraft,
    canUpdate,
    canAuditView,
    editingLineId,
    editingData,
    setEditingData,
    binOptions,
    submittingId,
    deletingId,
    handleSaveEdit,
    handleCancelEdit,
    handleStartEdit,
    handleDeleteClick,
    handleStartHistory,
  })

  const footerCells = useMemo(() => {
    if (lines.length === 0) return null
    const hasActionsCol = isDraft && canUpdate
    return [
      {
        colSpan: 9,
        content: 'Grand Total',
        align: 'end',
        className: 'text-muted small pe-3 fw-bold',
      },
      {
        colSpan: 1,
        content: <span className="pe-2">{formatNumber(totals.total_cost, {
 minimumFractionDigits: 3,
maximumFractionDigits: 3 
})}</span>,
        align: 'end',
        className: 'font-monospace text-success fw-bold',
      },
      {
        colSpan: 1,
        content: '',
      },
      ...(hasActionsCol ? [{
 colSpan: 1,
content: '' 
}] : []),
    ]
  }, [lines.length, totals.total_cost, isDraft, canUpdate])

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
              <ModelHistoryButton
                show={canAuditViewModel}
                size="sm"
                className="d-inline-flex align-items-center text-nowrap gap-1 shadow-sm"
                onClick={() => setShowLineModelHistory(true)}
              />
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
                onPageSizeChange={(sz) => patchUrl({
 page_size: String(sz),
page: '1' 
})}
              />
            </div>
          )}
        </CardBody>
      </Card>

      {/* Line Editor Modal */}
      <LineEditorModal
        show={showEditorModal}
        onHide={() => setShowEditorModal(false)}
        onSubmit={handleModalSubmit}
        companyId={companyId}
        costCenterId={costCenterId}
        warehouseId={warehouseId}
        lineItem={null}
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
