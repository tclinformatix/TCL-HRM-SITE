import { useMemo, useState, useEffect, useCallback } from 'react'
import { useSearchParams } from 'next/navigation'
import { formatAmount } from '@/utils/numberFormatter'

import { wipApi } from '../../../../utils/wipApi'

export const useReliefLinesTableConfig = ({
  reliefId,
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
    if (!reliefId) return
    setLoading(true)
    try {
      const data = await wipApi.getReliefLines(reliefId, {
        page: pageNo,
        page_size: pageSize,
      })
      if (Array.isArray(data)) {
        setLines(data)
        setPagination({
          currentPage: 1,
          totalPage: 1,
          totalRecords: data.length,
        })
      } else {
        setLines(data?.results || [])
        setPagination({
          currentPage: data?.current_page || 1,
          totalPage: data?.total_pages || 1,
          totalRecords: data?.count || 0,
        })
      }
    } catch (err) {
      console.error('Failed to load Relief lines in hook', err)
    } finally {
      setLoading(false)
    }
  }, [reliefId, pageNo, pageSize])

  useEffect(() => {
    loadLines()
  }, [loadLines])

  const columns = useMemo(() => [
    {
      key: 'cost_center_name',
      label: 'Cost Center',
      whiteSpace: 'normal',
      render: (v, r) => r.cost_center_name || '—',
    },
    {
      key: 'item_category_name',
      label: 'Item Category',
      whiteSpace: 'normal',
      render: (v, r) => r.item_category_name || '—',
    },
    {
      key: 'amount_base',
      label: 'Amount',
      align: 'end',
      render: (v) => (v != null ? <span className="fw-semibold">{formatAmount(v)}</span> : '—'),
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

export default useReliefLinesTableConfig
