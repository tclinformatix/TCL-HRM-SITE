'use client'

import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { Card, CardHeader, CardBody } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableSearch from '@/components/table/TableSearch'
import TableView from '@/components/table/TableView'
import PaginationBar from '@/components/table/PaginationBar'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import LineEditorModal from './LineEditorModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { useModal } from '@/hooks/useModalView'
import { stockAdjustmentApi } from '../utils/stockAdjustmentApi'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import { useLineItemsTable } from '../hooks/useLineItemsTable'

const LineItemsTable = ({
  data = [],
  isDraft = false,
  canUpdate = false,
  companyId = '',
  warehouseId = '',
  adjustmentId = '',
  onRefresh,
  onLinesCountChange,
  canAuditView = false,
  canAuditViewModel = false,
}) => {
  const [searchText, setSearchText] = useState('')
  const [lines, setLines] = useState(data)
  const [selectedLine, setSelectedLine] = useState(null)
  const lineHistoryModal = useModal()
  const lineModelHistoryModal = useModal()

  const handleStartLineHistory = (line) => {
    setSelectedLine(line)
    lineHistoryModal.show()
  }
  const [bins, setBins] = useState([])
  const [uoms, setUoms] = useState([])
  const [directions, setDirections] = useState({
 IN: 'Write-on',
OUT: 'Write-off' 
})

  const [editingLineId, setEditingLineId] = useState(null)
  const [editingData, setEditingData] = useState(null)
  const [editingBatches, setEditingBatches] = useState([])

  const [submittingId, setSubmittingId] = useState(null)

  // Local add confirm state
  const [showLineModal, setShowLineModal] = useState(false)
  const [addingSubmitting, setAddingSubmitting] = useState(false)

  // Local delete confirm state
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [lineToDelete, setLineToDelete] = useState(null)
  const [deletingId, setDeletingId] = useState(null)

  const [pagination, setPagination] = useState({
 currentPage: 1,
totalPage: 1,
totalRecords: 0 
})
  const [tableLoading, setTableLoading] = useState(false)
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(20)

  const fetchLinesData = useCallback(async (pageNum, size, searchStr) => {
    if (!adjustmentId) return
    setTableLoading(true)
    try {
      const res = await stockAdjustmentApi.getLines(adjustmentId, size, pageNum, searchStr)
      setLines(res.results || [])
      setPagination({
        currentPage: res.current_page || 1,
        totalPage: res.total_pages || 1,
        previousPage: res.previous ? pageNum - 1 : null,
        nextPage: res.next ? pageNum + 1 : null,
        totalRecords: res.count || 0,
      })
      onLinesCountChange?.(res.count || 0)
    } catch (err) {
      console.error('Failed to fetch line items:', err)
      showToast(err.message || 'Failed to fetch line items.', 'danger')
    } finally {
      setTableLoading(false)
    }
  }, [adjustmentId, onLinesCountChange])

  // Sync Search/page changes with backend fetch
  useEffect(() => {
    const timeout = setTimeout(() => {
      fetchLinesData(page, pageSize, searchText)
    }, 450)
    return () => clearTimeout(timeout)
  }, [page, pageSize, searchText, fetchLinesData])

  const refreshLinesOnly = () => {
    fetchLinesData(page, pageSize, searchText)
  }

  // Fetch bins when warehouse changes
  useEffect(() => {
    if (!companyId || !warehouseId || !editingLineId) {
      setBins([])
      return
    }
    ;(async () => {
      try {
        const utils = await stockAdjustmentApi.getUtils(companyId, warehouseId)
        setBins(utils?.bin_location || utils?.bin_locations || utils?.bins || [])
      } catch (err) {
        console.error('Failed to fetch bins utils', err)
      }
    })()
  }, [companyId, warehouseId, editingLineId])

  // Fetch batches for editing line
  useEffect(() => {
    if (!editingData?.item_id) {
      setEditingBatches([])
      return
    }
    ;(async () => {
      try {
        const utils = await stockAdjustmentApi.getUtils(companyId, '', editingData.item_id)
        setEditingBatches(utils?.batch || utils?.batches || [])
      } catch (err) {
        console.error('Failed to load batches for editing line', err)
      }
    })()
  }, [editingData?.item_id, companyId])

  // Fetch base utils for directions & UOMs
  useEffect(() => {
    if (!companyId || !editingLineId) return
    ;(async () => {
      try {
        const utils = await stockAdjustmentApi.getUtils(companyId)
        setUoms(utils?.uom || utils?.uoms || [])
        setDirections(utils?.adjustment_direction || {
 IN: 'Write-on',
OUT: 'Write-off' 
})
      } catch (err) {
        console.error('Failed to fetch UOM/Directions utils', err)
      }
    })()
  }, [companyId, editingLineId])

  // Options mapping
  const uomOptions = useOpt(uoms, 'id', (u) => u.symbol || u.name || '')
  const binOptions = useOpt(bins, 'id', (b) => b.code ? `${b.code} - ${b.name}` : b.name)
  const editingBatchOptions = useOpt(editingBatches, 'id', (b) => b.batch_number || '')
  const directionOptions = useOpt(directions)

  // Edit action handlers
  const handleStartEdit = (line) => {
    setEditingLineId(line.id)
    setEditingData({
      item_id: line.item_id || line.item,
      direction: line.direction || 'IN',
      entered_quantity: line.entered_quantity || line.quantity || '',
      entered_uom_id: line.entered_uom_id || line.entered_uom || '',
      bin_id: line.bin_id || line.bin || '',
      batch_id: line.batch_id || line.batch || '',
      unit_cost: Number(line.unit_cost) || '',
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

    let cost = 0
    if (editingData.direction === 'IN') {
      cost = Number(editingData.unit_cost)
      if (isNaN(cost) || cost <= 0) {
        showToast('Unit cost must be greater than 0 for Write-on (IN) lines.', 'warning')
        return
      }
    }

    setSubmittingId(lineId)
    try {
      const payload = {
        item_id: editingData.item_id,
        direction: editingData.direction,
        quantity: qty,
        entered_quantity: qty,
        entered_uom_id: editingData.entered_uom_id ? (isNaN(Number(editingData.entered_uom_id)) ? editingData.entered_uom_id : Number(editingData.entered_uom_id)) : undefined,
        bin_id: editingData.bin_id || undefined,
        batch_id: editingData.batch_id || undefined,
        unit_cost: editingData.direction === 'IN' ? cost : 0,
        remarks: editingData.remarks?.trim() || undefined,
      }
      await stockAdjustmentApi.updateLine(adjustmentId, lineId, payload)
      showToast('Line item updated successfully.', 'success')
      setEditingLineId(null)
      setEditingData(null)
      await refreshLinesOnly()
      onRefresh?.()
    } catch (err) {
      showToast(err.message || 'Failed to update line item.', 'danger')
    } finally {
      setSubmittingId(null)
    }
  }

  // Local add handler
  const handleLineSubmit = async (payload) => {
    setAddingSubmitting(true)
    try {
      await stockAdjustmentApi.addLine(adjustmentId, payload)
      showToast('Line item added successfully.', 'success')
      setShowLineModal(false)
      await refreshLinesOnly()
      onRefresh?.()
    } catch (err) {
      showToast(err.message || 'Failed to add line item.', 'danger')
    } finally {
      setAddingSubmitting(false)
    }
  }

  // Local delete handlers
  const handleDeleteClick = (line) => {
    setLineToDelete(line)
    setShowDeleteConfirm(true)
  }

  const handleConfirmDelete = async () => {
    if (!lineToDelete) return
    setDeletingId(lineToDelete.id)
    try {
      await stockAdjustmentApi.deleteLine(adjustmentId, lineToDelete.id)
      showToast('Line item deleted successfully.', 'success')
      await refreshLinesOnly()
      onRefresh?.()
      setShowDeleteConfirm(false)
      setLineToDelete(null)
    } catch (err) {
      showToast(err.message || 'Failed to delete line item.', 'danger')
    } finally {
      setDeletingId(null)
    }
  }

  // Format helper functions
  const formatCost = (v) => {
    const num = Number(v)
    return isNaN(num) ? '—' : num.toFixed(3)
  }

  // Calculate grand totals of the entire dataset
  const totals = useMemo(() => {
    return lines.reduce(
      (acc, line) => {
        if (line.direction === 'IN') {
          const totalCost = Number(line.total_cost) || 0
          return {
            total_cost: acc.total_cost + totalCost,
          }
        }
        return acc
      },
      { total_cost: 0 }
    )
  }, [lines])

  const showActions = isDraft && canUpdate

  const { columns, actions } = useLineItemsTable({
    canUpdate,
    isDraft,
    editingLineId,
    editingData,
    setEditingData,
    uomOptions,
    binOptions,
    editingBatchOptions,
    directionOptions,
    submittingId,
    deletingId,
    canAuditView,
    onLineHistory: handleStartLineHistory,
    handleSaveEdit,
    handleCancelEdit,
    handleStartEdit,
    handleDeleteClick,
  })

  const footerCells = useMemo(() => {
    if (lines.length === 0) return null
    return [
      {
        colSpan: 8,
        content: 'Grand Total (Write-on IN)',
        align: 'end',
        className: 'text-muted small pe-3 fw-bold',
      },
      {
        colSpan: 1,
        content: <span className="pe-2">{formatCost(totals.total_cost)}</span>,
        align: 'end',
        className: 'font-monospace text-success fw-bold',
      },
      {
        colSpan: 1,
        content: '',
      },
      ...(showActions ? [{
 colSpan: 1,
content: '' 
}] : []),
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
                onChange={(val) => {
                  setSearchText(val)
                  setPage(1)
                }}
                placeholder="search by line no, item name, item sku..."
                width={260}
                bgClass="bg-white"
              />
              {isDraft && canUpdate && (
                <AppButton
                  variant="primary"
                  size="sm"
                  className="d-inline-flex align-items-center text-nowrap gap-1 shadow-sm border-0"
                  onClick={() => setShowLineModal(true)}
                >
                  <IconifyIcon icon="solar:add-circle-broken" className="fs-16" />
                  <span>Add Item</span>
                </AppButton>
              )}
              <ModelHistoryButton
                show={canAuditViewModel}
                onClick={lineModelHistoryModal.show}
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
              lines.length === 0 && !tableLoading
                ? 'No line items added yet. Click "Add Item" to add a new line item.'
                : 'No line items match your search query.'
            }
            showSerial={true}
            srStartsFrom={(page - 1) * pageSize}
            footerCells={footerCells}
          />
          {lines.length > 0 && !tableLoading && (
            <div className="py-2 px-3 border-top">
              <PaginationBar
                info={pagination}
                onPage={setPage}
                pageSize={pageSize}
                onPageSizeChange={(sz) => {
                  setPageSize(sz)
                  setPage(1)
                }}
              />
            </div>
          )}
        </CardBody>
      </Card>

      <LineEditorModal
        show={showLineModal}
        onHide={() => setShowLineModal(false)}
        onSubmit={handleLineSubmit}
        companyId={companyId}
        warehouseId={warehouseId}
        lineItem={null}
        submitting={addingSubmitting}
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
        message="Are you sure you want to delete this line item from the adjustment list?"
        submitting={deletingId !== null}
      />

      <RecordHistoryModal
        show={lineHistoryModal.open}
        onHide={() => {
          lineHistoryModal.hide()
          setSelectedLine(null)
        }}
        fetchData={() => stockAdjustmentApi.getLineHistory(selectedLine?.id)}
        modelName={selectedLine ? `Line Item: ${selectedLine.item_name || ''}` : ''}
      />

      <HistoryViewModal
        show={lineModelHistoryModal.open}
        onHide={lineModelHistoryModal.hide}
        fetchData={stockAdjustmentApi.getLineModelHistory}
        modelName="Stock Adjustment Line Items"
      />
    </>
  )
}

export default LineItemsTable
