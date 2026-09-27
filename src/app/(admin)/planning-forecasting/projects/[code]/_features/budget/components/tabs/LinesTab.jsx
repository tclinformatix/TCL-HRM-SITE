'use client'

import React from 'react'
import AppButton from '@/components/ui/AppButton'
import BudgetLinesTable from '../tables/BudgetLinesTable'
import CostBreakdownBar from '../CostBreakdownBar'

export default function LinesTab({
  lines,
  projectCode,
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
    <>
      <CostBreakdownBar
        lines={lines?.results || []}
        totalCount={lines?.count}
        label="Planned cost by category"
        scope={projectCode}
      />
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
    </>
  )
}
