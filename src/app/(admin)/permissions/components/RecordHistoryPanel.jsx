'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { Card, CardBody, Spinner } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import HistoryRecordCard from '@/components/modals/history/HistoryRecordCard'

/**
 * The same audit trail RecordHistoryModal renders, but inline for a detail tab.
 *
 * Accepts both payload shapes the backend emits: a flat `history` array
 * (object history) and the year > month > day tree (model history).
 */
const RecordHistoryPanel = ({ fetchData, emptyText = 'No changes recorded yet.' }) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [expandedIds, setExpandedIds] = useState(new Set())

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      setData(await fetchData())
    } catch (err) {
      setError(err.message || 'Failed to load history.')
    } finally {
      setLoading(false)
    }
  }, [fetchData])

  useEffect(() => {
    load()
  }, [load])

  const records = useMemo(() => {
    if (!data) return []
    if (Array.isArray(data)) return data
    if (Array.isArray(data.history)) return data.history

    if (data.history && typeof data.history === 'object') {
      const flat = []
      Object.values(data.history).forEach((months) => {
        Object.values(months || {}).forEach((days) => {
          Object.values(days || {}).forEach((entries) => {
            if (Array.isArray(entries)) flat.push(...entries)
          })
        })
      })
      return flat.sort(
        (a, b) => new Date(b.timestamp || 0).getTime() - new Date(a.timestamp || 0).getTime(),
      )
    }
    return []
  }, [data])

  const toggle = (key) =>
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })

  if (loading) {
    return (
      <div className="text-center py-5">
        <Spinner animation="border" size="sm" className="me-2" />
        <span className="text-muted fs-13">Loading history…</span>
      </div>
    )
  }

  if (error) {
    return <div className="alert alert-danger fs-13 m-3">{error}</div>
  }

  if (!records.length) {
    return (
      <Card className="border-0 shadow-sm">
        <CardBody className="text-center text-muted py-5 d-flex flex-column align-items-center">
          <IconifyIcon icon="solar:history-broken" className="fs-32 mb-2 text-muted-30" />
          <span className="fs-13">{emptyText}</span>
        </CardBody>
      </Card>
    )
  }

  return (
    <div>
      <div className="d-flex align-items-center justify-content-between mb-2">
        <span className="text-muted fs-12 fw-semibold text-uppercase">
          {data?.total_changes ?? records.length} change
          {(data?.total_changes ?? records.length) === 1 ? '' : 's'}
        </span>
        {data?.last_modified_by && (
          <span className="text-muted fs-12">Last changed by {data.last_modified_by}</span>
        )}
      </div>
      {records.map((record, index) => {
        const key = record.id || record.timestamp || index
        return (
          <HistoryRecordCard
            key={key}
            record={record}
            isExpanded={expandedIds.has(key)}
            onToggle={() => toggle(key)}
          />
        )
      })}
    </div>
  )
}

export default RecordHistoryPanel
