'use client'

import React, { useMemo } from 'react'
import { defineColumn } from '@/core'

export const useLessonTableConfig = ({
  can,
  onView,
  onEdit,
  onDelete,
  onHistory,
  sourceTypeMap = {},
  visibilityMap = {},
  categories = [],
}) => {
  const categoryMap = useMemo(() => {
    const map = {}
    if (Array.isArray(categories)) {
      categories.forEach((cat) => {
        if (cat?.id) {
          map[cat.id] = cat.name || cat.code || cat.id
        }
      })
    }
    return map
  }, [categories])

  const columns = useMemo(
    () => [
      defineColumn({
        key: 'title',
        label: 'Title',
        whiteSpace: 'normal',
        underlineOnHover: true,
        render: (val) => <span className="fw-medium text-dark text-wrap text-break">{val || '—'}</span>,
      }),
      defineColumn({
        key: 'source_type',
        label: 'Source Type',
        render: (val) => {
          const label = sourceTypeMap[val] || val || '—'
          return <span className="text-capitalize small">{label}</span>
        },
      }),
      defineColumn({
        key: 'source_ref',
        label: 'Source Ref',
        render: (val) => <span className="font-monospace small text-dark">{val || '—'}</span>,
      }),
      defineColumn({
        key: 'category',
        label: 'Category',
        render: (val) => <span className="small">{categoryMap[val] || val || '—'}</span>,
      }),
      defineColumn({
        key: 'visibility',
        label: 'Visibility',
        render: (val) => {
          const label = visibilityMap[val] || val || '—'
          return <span className="text-capitalize small">{label}</span>
        },
      }),
      defineColumn({
        key: 'recommendation',
        label: 'Recommendation',
        whiteSpace: 'normal',
        render: (val) => <span className="text-muted small text-wrap text-break">{val || '—'}</span>,
      }),
    ],
    [sourceTypeMap, visibilityMap, categoryMap]
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        onClick: onView,
      },
      {
        key: 'edit',
        onClick: onEdit,
      },
      {
        key: 'delete',
        onClick: onDelete,
      },
      {
        key: 'history',
        onClick: onHistory,
      },
    ],
    [onView, onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useLessonTableConfig
