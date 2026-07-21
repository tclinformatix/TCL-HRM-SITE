import { useMemo, useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { dprApi } from '../../utils/siteApi'

const dprLineTypeLabels = {
  labour: 'Labour',
  equipment: 'Equipment',
  work_done: 'Work Done',
  material: 'Material',
}

export const useDprLinesTableConfig = ({
  dprId,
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
    if (!dprId) return
    setLoading(true)
    try {
      const data = await dprApi.getLines(dprId, {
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
      console.error('Failed to load lines in hook', err)
    } finally {
      setLoading(false)
    }
  }, [dprId, pageNo, pageSize])

  useEffect(() => {
    loadLines()
  }, [loadLines])



  const columns = useMemo(() => [
    {
      key: 'line_type',
      label: 'Line Type',
      render: (v, r) => dprLineTypeLabels[v] || r.line_type_display || v || '—',
    },
    {
      key: 'trade_resource_ref',
      label: 'Resource / Trade Reference',
      whiteSpace: 'normal',
      render: (v) => v || '—',
    },
    {
      key: 'boq_code',
      label: 'BOQ Code',
      whiteSpace: 'normal',
      render: (v) => <span className="font-monospace fs-13">{v || '—'}</span>,
    },
    {
      key: 'headcount',
      label: 'Headcount',
      align: 'end',
      render: (v) => (v != null ? Number(v).toLocaleString() : '—'),
    },
    {
      key: 'hours',
      label: 'Hours',
      align: 'end',
      render: (v) => (v != null ? Number(v).toFixed(3) : '—'),
    },
    {
      key: 'quantity_done',
      label: 'Quantity Done',
      align: 'end',
      render: (v) => (v != null ? Number(v).toFixed(3) : '—'),
    },
    {
      key: 'remarks',
      label: 'Remarks',
      whiteSpace: 'normal',
      render: (v) => v || '—',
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

export default useDprLinesTableConfig
