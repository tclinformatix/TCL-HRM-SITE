'use client'

import React from 'react'
import AppButton from '@/components/ui/AppButton'
import BudgetLinesTable from '../tables/BudgetLinesTable'

export default function LinesTab({
  lines,
  linesLoading,
  isDraft,
  can,
  onAddLine,
  onEditLine,
  onDeleteLine,
  onPageChange,
  onPageSizeChange,
}) {
  return (
    <BudgetLinesTable
      lines={lines}
      linesLoading={linesLoading}
      isDraft={isDraft}
      can={can}
      onEdit={onEditLine}
      onDelete={onDeleteLine}
      onPageChange={onPageChange}
      onPageSizeChange={onPageSizeChange}
      onAddLine={onAddLine}
    />
  )
}
