import { useMemo } from 'react'

export const useBranchesTableConfig = () => {
  const columns = useMemo(
    () => [
      { key: 'branch_code', label: 'Code', render: (v) => v || '—' },
      { key: 'branch_name', label: 'Branch Name', render: (v) => <span className="fw-semibold">{v || '—'}</span> },
      { key: 'bank_routing', label: 'Routing No.', render: (v) => v || '—' },
      { key: 'address', label: 'Address', render: (v) => <small className="text-muted">{v || '—'}</small> },
      { key: 'contact_information', label: 'Contact', render: (v) => <small className="text-muted">{v || '—'}</small> },
    ],
    [],
  )

  return { columns }
}
