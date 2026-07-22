'use client'

import React, { useState, useEffect, useMemo, useCallback } from 'react'
import { Card, CardHeader, CardBody, Form, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import TableSearch from '@/components/table/TableSearch'
import TableView from '@/components/table/TableView'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import ActionConfirmModal from '@/components/modals/ActionConfirmModal'
import LineEditorModal from './LineEditorModal'
import RecordHistoryModal from '@/components/modals/RecordHistoryModal'
import HistoryViewModal from '@/components/modals/HistoryViewModal'
import ModelHistoryButton from '@/components/ui/ModelHistoryButton'
import { useModal } from '@/hooks/useModalView'
import { stockTransferApi } from '../utils/stockTransferApi'
import { showToast } from '@/utils/toast'
import useOpt from '@/hooks/useOpt'
import { useLineItemsTable } from '../hooks/useLineItemsTable'
import { useSearchParams } from 'next/navigation'
import useUrlFilter from '@/hooks/useUrlFilter'
import { toPositiveInt } from '@/utils/query'
import PaginationBar from '@/components/table/PaginationBar'
import { EMPTY_PAGINATION } from '@/utils/pagination'

const LineItemsTable = ({
  data = [],
  isDraft = false,
  canUpdate = false,
  companyId = '',
  sourceWarehouseId = '',
  destinationWarehouseId = '',
  requisitionId = '',
  transferId = '',
  canAuditView = false,
  canAuditViewModel = false,
}) => {
  const searchParams = useSearchParams()
  const patchUrl = useUrlFilter()

  const pageNo = useMemo(() => toPositiveInt(searchParams.get('page'), 1), [searchParams])
  const pageSize = useMemo(() => toPositiveInt(searchParams.get('page_size'), 20), [searchParams])
  const searchTextFromUrl = searchParams.get('search') || ''

  const [searchText, setSearchText] = useState(searchTextFromUrl)
  const [lines, setLines] = useState([])
  const [selectedLine, setSelectedLine] = useState(null)
  const lineHistoryModal = useModal()
  const lineModelHistoryModal = useModal()

  const handleStartLineHistory = (line) => {
    setSelectedLine(line)
    lineHistoryModal.show()
  }
  const [pagination, setPagination] = useState(EMPTY_PAGINATION)
  const [tableLoading, setTableLoading] = useState(false)

  const [items, setItems] = useState([])
  const [sourceBins, setSourceBins] = useState([])
  const [destinationBins, setDestinationBins] = useState([])
  const [uoms, setUoms] = useState([])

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

  // Sync Search state with URL with debounce
  useEffect(() => {
    const timeout = setTimeout(() => {
      if (searchText !== (searchParams.get('search') || '')) {
        patchUrl({ search: searchText, page: '1' })
      }
    }, 450)
    return () => clearTimeout(timeout)
  }, [searchText, patchUrl, searchParams])

  // Helper to fetch details and update local lines state only
  const refreshLinesOnly = useCallback(async (p = pageNo, sz = pageSize, s = searchTextFromUrl) => {
    if (!transferId) return
    setTableLoading(true)
    try {
      const response = await stockTransferApi.getLines(transferId, sz, p, s)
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
  }, [transferId, pageNo, pageSize, searchTextFromUrl])

  // Fetch line items when transferId, pageNo, pageSize, or search changes
  useEffect(() => {
    if (transferId) {
      refreshLinesOnly(pageNo, pageSize, searchTextFromUrl)
    }
  }, [transferId, pageNo, pageSize, searchTextFromUrl, refreshLinesOnly])

  // Fetch base utils: items and uoms
  useEffect(() => {
    if (!companyId || !editingLineId) return
    ;(async () => {
      try {
        const itemData = await stockTransferApi.getUtils(companyId)
        setItems(itemData?.items || [])
        setUoms(itemData?.uom || itemData?.uoms || [])
      } catch (err) {
        console.error('Failed to fetch items/uoms utils', err)
      }
    })()
  }, [companyId, editingLineId])

  // Fetch source bins
  useEffect(() => {
    if (!companyId || !sourceWarehouseId || !editingLineId) return
    ;(async () => {
      try {
        const binData = await stockTransferApi.getUtils(companyId, sourceWarehouseId)
        setSourceBins(binData?.bin_location || binData?.bin_locations || binData?.bins || [])
      } catch (err) {
        console.error('Failed to fetch source bins', err)
      }
    })()
  }, [companyId, sourceWarehouseId, editingLineId])

  // Fetch destination bins
  useEffect(() => {
    if (!companyId || !destinationWarehouseId || !editingLineId) return
    ;(async () => {
      try {
        const binData = await stockTransferApi.getUtils(companyId, destinationWarehouseId)
        setDestinationBins(binData?.bin_location || binData?.bin_locations || binData?.bins || [])
      } catch (err) {
        console.error('Failed to fetch destination bins', err)
      }
    })()
  }, [companyId, destinationWarehouseId, editingLineId])

  // Fetch batches for editing line
  useEffect(() => {
    if (!editingData?.item_id) {
      setEditingBatches([])
      return
    }
    ;(async () => {
      try {
        const utils = await stockTransferApi.getUtils(companyId, '', editingData.item_id)
        setEditingBatches(utils?.batch || utils?.batches || [])
      } catch (err) {
        console.error('Failed to load batches for editing line', err)
      }
    })()
  }, [editingData?.item_id, companyId])

  // ATP stock logic for edit row
  const selectedEditingItemData = useMemo(() => {
    if (!editingData?.item_id) return null
    return items.find((item) => String(item.id) === String(editingData.item_id))
  }, [items, editingData?.item_id])

  const editingHasAtpData = useMemo(() => {
    if (!selectedEditingItemData) return false
    return selectedEditingItemData.available_to_promise !== undefined
  }, [selectedEditingItemData])

  const editingAtpLimit = useMemo(() => {
    if (!selectedEditingItemData || !editingHasAtpData) return 999999
    return Number(selectedEditingItemData.available_to_promise || 0)
  }, [selectedEditingItemData, editingHasAtpData])

  // Options mapping
  const uomOptions = useOpt(uoms, 'id', (u) => u.symbol || u.name || '')
  const sourceBinOptions = useOpt(sourceBins, 'id', (b) => b.code ? `${b.code} - ${b.name}` : b.name)
  const destinationBinOptions = useOpt(destinationBins, 'id', (b) => b.code ? `${b.code} - ${b.name}` : b.name)
  const editingBatchOptions = useOpt(editingBatches, 'id', (b) => b.batch_number || '')

  // Edit action handlers
  const handleStartEdit = (line) => {
    setEditingLineId(line.id)
    setEditingData({
      item_id: line.item_id || line.item,
      entered_quantity: line.entered_quantity || line.quantity || '',
      entered_uom_id: line.entered_uom_id || line.entered_uom || '',
      source_bin_id: line.source_bin_id || line.source_bin || '',
      destination_bin_id: line.destination_bin_id || line.destination_bin || '',
      batch_id: line.batch_id || line.batch || '',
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

    if (editingHasAtpData && qty > editingAtpLimit) {
      showToast(`Quantity cannot exceed ATP (${editingAtpLimit.toFixed(3)}).`, 'warning')
      return
    }

    setSubmittingId(lineId)
    try {
      const payload = {
        item_id: editingData.item_id,
        quantity: qty,
        entered_quantity: qty,
        entered_uom_id: editingData.entered_uom_id || undefined,
        source_bin_id: editingData.source_bin_id || undefined,
        destination_bin_id: editingData.destination_bin_id || undefined,
        batch_id: editingData.batch_id || undefined,
        remarks: editingData.remarks?.trim() || undefined,
      }
      await stockTransferApi.updateLine(transferId, lineId, payload)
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

  // Local add handler
  const handleLineSubmit = async (payload) => {
    setAddingSubmitting(true)
    try {
      await stockTransferApi.addLine(transferId, payload)
      showToast('Line item added successfully.', 'success')
      setShowLineModal(false)
      await refreshLinesOnly()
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
      await stockTransferApi.deleteLine(transferId, lineToDelete.id)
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

  // Format helper functions
  const formatQty = (v) => {
    const num = Number(v)
    return isNaN(num) ? '—' : num.toFixed(3)
  }

  const formatCost = (v) => {
    const num = Number(v)
    return isNaN(num) ? '—' : num.toFixed(3)
  }

  // Calculate grand totals of the entire dataset
  const totals = useMemo(() => {
    return lines.reduce(
      (acc, line) => {
        const totalCost = Number(line.total_cost) || 0
        return {
          total_cost: acc.total_cost + totalCost,
        }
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
    editingAtpLimit,
    editingHasAtpData,
    uomOptions,
    sourceBinOptions,
    destinationBinOptions,
    editingBatchOptions,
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
        colSpan: 9,
        content: 'Grand Total',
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
              lines.length === 0
                ? 'No line items added yet. Click "Add Item" to add a new line item.'
                : 'No line items match your search query.'
            }
            showSerial={true}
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

      {/* Line Editor Add Modal */}
      <LineEditorModal
        show={showLineModal}
        onHide={() => setShowLineModal(false)}
        onSubmit={handleLineSubmit}
        companyId={companyId}
        sourceWarehouseId={sourceWarehouseId}
        destinationWarehouseId={destinationWarehouseId}
        requisitionId={requisitionId}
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
        message="Are you sure you want to delete this line item from the transfer list?"
        submitting={deletingId !== null}
      />

      <RecordHistoryModal
        show={lineHistoryModal.open}
        onHide={() => {
          lineHistoryModal.hide()
          setSelectedLine(null)
        }}
        fetchData={() => stockTransferApi.getLineHistory(selectedLine?.id)}
        modelName={selectedLine ? `Line Item: ${selectedLine.item_name || ''}` : ''}
      />

      <HistoryViewModal
        show={lineModelHistoryModal.open}
        onHide={lineModelHistoryModal.hide}
        fetchData={stockTransferApi.getLineModelHistory}
        modelName="Stock Transfer Line Items"
      />
    </>
  )
}

export default LineItemsTable
