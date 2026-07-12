import { useMemo } from 'react'

export const useBranchesTableConfig = () => {
  const columns = useMemo(
    () => [
      {
 key: 'branch_code',
label: 'Code',
render: (v) => <span className="font-monospace">{v || '—'}</span> 
},
      {
 key: 'branch_name',
label: 'Branch Name',
render: (v) => <span className="fw-semibold">{v || '—'}</span> 
},
      {
 key: 'bank_routing',
label: 'Routing No.',
render: (v) => <span className="font-monospace">{v || '—'}</span> 
},
      {
 key: 'address',
label: 'Address',
render: (v) => <small className="text-muted">{v || '—'}</small> 
},
      {
 key: 'contact_information',
label: 'Contact',
render: (v) => <small className="text-muted">{v || '—'}</small> 
},
    ],
    [],
  )

  return { columns }
}
