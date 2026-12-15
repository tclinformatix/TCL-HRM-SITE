import { useMemo } from 'react'
import { makeCodeColumn, makeTextColumn } from '@/core'

export const useBranchesTableConfig = () => {
  const columns = useMemo(
    () => [
      makeCodeColumn({ key: 'branch_code', label: 'Code', asBadge: false, copyable: false }),
      makeTextColumn({ key: 'branch_name', label: 'Branch Name', weight: 'semibold', tone: 'emphasis' }),
      makeCodeColumn({ key: 'bank_routing', label: 'Routing No.', asBadge: false, copyable: false }),
      makeTextColumn({ key: 'address', label: 'Address', tone: 'muted', size: '12' }),
      makeTextColumn({ key: 'contact_information', label: 'Contact', tone: 'muted', size: '12' }),
    ],
    [],
  )

  return { columns }
}
