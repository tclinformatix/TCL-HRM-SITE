'use client'

import { useRouter } from 'next/navigation'
import AppModal from '@/components/ui/AppModal'
import OrgChart from '@/components/orgchart/OrgChart'
import { useHierarchyGraph } from '../hooks/useHierarchyGraph'

/**
 * The focused ego graph for one employee, opened from a table row action.
 *
 * Renders the same `OrgChart` as the page tab and the employee detail tab; only
 * the container differs.
 */
const EmployeeGraphModal = ({ show, onHide, company, employeeId, employeeName }) => {
  const router = useRouter()
  const { nodes, edges, loading, error } = useHierarchyGraph({
    company,
    employeeId,
    direction: 'both',
    enabled: show && Boolean(employeeId),
  })

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={employeeName ? `Reporting Graph — ${employeeName}` : 'Reporting Graph'}
      size="xl"
      showSubmit={false}
      cancelLabel="Close"
    >
      {error ? (
        <p className="text-danger mb-0">{error}</p>
      ) : (
        <OrgChart
          nodes={nodes}
          edges={edges}
          loading={loading}
          focusId={employeeId}
          onOpenProfile={(id) => router.push(`/employees/${id}?tab=reporting`)}
          height={560}
          showMiniMap={false}
          emptyText="This employee has no reporting lines yet."
        />
      )}
    </AppModal>
  )
}

export default EmployeeGraphModal
