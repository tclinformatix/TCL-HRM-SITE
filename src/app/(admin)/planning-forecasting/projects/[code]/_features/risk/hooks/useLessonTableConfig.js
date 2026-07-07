'use client'

import React, { useMemo } from 'react'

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
      {
        key: 'title',
        label: 'Title',
        whiteSpace: 'normal',
        underlineOnHover: true,
        render: (val) => <span className="fw-medium text-dark text-wrap text-break">{val || '—'}</span>,
      },
      {
        key: 'source_type',
        label: 'Source Type',
        render: (val) => {
          const label = sourceTypeMap[val] || val || '—'
          return <span className="text-capitalize small">{label}</span>
        },
      },
      {
        key: 'source_ref',
        label: 'Source Ref',
        render: (val) => <span className="font-monospace small text-dark">{val || '—'}</span>,
      },
      {
        key: 'category',
        label: 'Category',
        render: (val) => <span className="small">{categoryMap[val] || val || '—'}</span>,
      },
      {
        key: 'visibility',
        label: 'Visibility',
        render: (val) => {
          const label = visibilityMap[val] || val || '—'
          return <span className="text-capitalize small">{label}</span>
        },
      },
      {
        key: 'recommendation',
        label: 'Recommendation',
        whiteSpace: 'normal',
        render: (val) => <span className="text-muted small text-wrap text-break">{val || '—'}</span>,
      },
    ],
    [sourceTypeMap, visibilityMap, categoryMap]
  )

  const actions = useMemo(
    () => [
      {
        key: 'view',
        label: 'View',
        icon: 'solar:eye-broken',
        variant: 'soft-primary',
        visible: can?.view,
        onClick: onView,
      },
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-secondary',
        visible: can?.update,
        onClick: onEdit,
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-trash-broken',
        variant: 'soft-danger',
        visible: can?.delete,
        onClick: onDelete,
      },
      {
        key: 'history',
        label: 'History',
        icon: 'solar:history-broken',
        variant: 'soft-secondary',
        visible: can?.auditView,
        onClick: onHistory,
      },
    ],
    [can?.view, can?.update, can?.delete, can?.auditView, onView, onEdit, onDelete, onHistory]
  )

  return { columns, actions }
}

export default useLessonTableConfig
