import { useMemo, useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { formatAmount } from '@/utils/numberFormatter'
import StatusBadge from '@/components/ui/StatusBadge'
import { variationOrderApi } from '../../../utils/constructionApi'

const voLineActionLabels = {
  add: 'Add Quantity',
  omit: 'Omit Quantity',
  rate_change: 'Rate Change',
  new_item: 'New Item',
}

export const useVoLinesTableConfig = ({
  voId,
  isDraft,
  can,
  onEdit,
  onDelete,
  onHistory,
}) => {
  const searchParams = useSearchParams()
  const pageNo = Number(searchParams.get('page')) || 1
  const pageSize = Number(searchParams.get('page_size')) || 20

  const [lines, setLines] = useState([])
  const [loading, setLoading] = useState(false)
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPage: 1,
    totalRecords: 0,
  })

  const loadLines = useCallback(async () => {
    if (!voId) return
    setLoading(true)
    try {
      const data = await variationOrderApi.fetchLines(voId, {
        page: pageNo,
        page_size: pageSize,
      })
      setLines(data.results)
      setPagination({
        currentPage: data.current_page,
        totalPage: data.total_pages,
        totalRecords: data.count,
      })
    } catch (err) {
      console.error('Failed to load VO lines in hook', err)
    } finally {
      setLoading(false)
    }
  }, [voId, pageNo, pageSize])

  useEffect(() => {
    loadLines()
  }, [loadLines])
  const columns = useMemo(() => [
    {
      key: 'action',
      label: 'Action',
      render: (v, r) => voLineActionLabels[v] || r.action_display || v || '—',
    },
    {
      key: 'boq_code',
      label: 'BOQ Code',
      whiteSpace: 'normal',
      render: (v) => <span className="font-monospace fs-13">{v || '—'}</span>,
    },
    {
      key: 'new_item_payload',
      label: 'New Item Payload',
      whiteSpace: 'normal',
      render: (v) => {
        if (!v) return '—'
        return (
          <div className="small">
            <strong>Code:</strong> {v.code || '—'}<br />
            <strong>Desc:</strong> {v.description || '—'}
          </div>
        )
      },
    },
    {
      key: 'quantity',
      label: 'Quantity',
      align: 'end',
      render: (v) => (v != null ? Number(v).toFixed(3) : '—'),
    },
    {
      key: 'rate',
      label: 'Rate',
      align: 'end',
      render: (v) => (v != null ? formatAmount(v) : '—'),
    },
    {
      key: 'amount',
      label: 'Amount',
      align: 'end',
      render: (v) => (v != null ? <span className="fw-semibold">{formatAmount(v)}</span> : '—'),
    },
    {
      key: 'applied',
      label: 'Applied',
      align: 'center',
      render: (v) => (v ? <StatusBadge value="yes" status_display="Yes" /> : <StatusBadge value="no" status_display="No" />),
    },
  ], [])

  const actions = useMemo(() => [
    {
      key: 'edit',
      onClick: onEdit,
      visibleWhen: () => isDraft && can.update,
    },
    {
      key: 'delete',
      onClick: onDelete,
      visibleWhen: () => isDraft && can.update,
    },
    {
      key: 'history',
      onClick: onHistory,
      visibleWhen: () => can.auditView,
    },
  ], [onHistory, onEdit, onDelete, isDraft, can])

  return {
    columns,
    actions,
    lines,
    loading,
    pagination,
    loadLines,
    linePageSize: pageSize,
  }
}

export default useVoLinesTableConfig
