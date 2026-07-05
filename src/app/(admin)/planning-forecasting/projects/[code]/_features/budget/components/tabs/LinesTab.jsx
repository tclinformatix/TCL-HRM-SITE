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
    <>
      <div className="d-flex justify-content-end mb-2">
        {isDraft && can.update && (
          <AppButton
            variant="primary"
            size="sm"
            icon="solar:add-circle-broken"
            onClick={onAddLine}
          >
            Add Line
          </AppButton>
        )}
      </div>
      <BudgetLinesTable
        lines={lines}
        linesLoading={linesLoading}
        isDraft={isDraft}
        can={can}
        onEdit={onEditLine}
        onDelete={onDeleteLine}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </>
  )
}
