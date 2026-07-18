import { useMemo } from 'react'
import EntityLink from '@/components/planning/EntityLink'
import StatusBadge from '@/components/planning/StatusBadge'
import RagChip from '@/components/planning/RagChip'

export const useCockpitTableConfig = ({ portfolioHealths = {}, optionMaps = {} }) => {
  const columns = useMemo(() => [
    {
      key: 'code',
      label: 'Code',
      underlineOnHover: true,
      render: (v) => <span className="font-monospace fs-13 text-primary">{v || '—'}</span>,
    },
    {
      key: 'name',
      label: 'Portfolio',
      render: (v, r) => <EntityLink type="portfolio" id={r.id} label={v} plain />,
    },
    {
      key: 'status',
      label: 'Status',
      align: 'center',
      render: (v, r) => (
        <StatusBadge value={v} status_display={r.status_display || optionMaps[v] || v} />
      ),
    },
    {
      key: 'owner_name',
      label: 'Owner',
      render: (v) => v || '—',
    },
    {
      key: 'program_count',
      label: 'Programs',
      align: 'end',
      render: (v, r) => {
        const h = portfolioHealths[r.id]
        return h?.program_count ?? v ?? 0
      },
    },
    {
      key: 'project_count',
      label: 'Projects',
      align: 'end',
      render: (v, r) => {
        const h = portfolioHealths[r.id]
        return h?.project_count ?? '—'
      },
    },
    {
      key: 'health',
      label: 'Health',
      align: 'center',
      render: (v, r) => {
        const h = portfolioHealths[r.id]
        const healthLevel = h?.composite_health || h?.health || 'unknown'
        return <RagChip level={healthLevel} />
      },
    },
  ], [portfolioHealths, optionMaps])

  const actions = useMemo(() => [], [])

  return {
    columns,
    actions,
  }
}

export default useCockpitTableConfig
