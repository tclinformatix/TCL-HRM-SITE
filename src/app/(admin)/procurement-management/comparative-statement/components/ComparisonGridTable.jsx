'use client'

import TableView from '@/components/TableView'
import { useComparisonGridTableConfig } from '../hooks/useComparisonGridTableConfig'

export default function ComparisonGridTable({
  record,
  can,
  setActiveAwardLine,
  setAwardLineNotes,
  awardLineModal,
}) {
  const { columns } = useComparisonGridTableConfig({
    record,
    can,
    setActiveAwardLine,
    setAwardLineNotes,
    awardLineModal,
  })

  return (
    <TableView
      data={record.comparison_grid || []}
      columns={columns}
      showSerial={false}
      bordered={true}
      emptyText="No comparison items found."
    />
  )
}
