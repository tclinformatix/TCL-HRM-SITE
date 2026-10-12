'use client'

import SmartTableSection from '@/components/table/SmartTableSection'
import usePendingRequestsTableConfig from '../hooks/usePendingRequestsTableConfig'

/**
 * What the applicant has raised that is not yet money — drafts they still have
 * to submit, and submissions waiting on an approver.
 *
 * Rendered using SmartTableSection with structured columns, status badges,
 * search and actions dropdown.
 */
const PendingRequestsTab = ({
  rows = [],
  loading = false,
  busyId = null,
  onEdit,
  onSubmit,
  onDelete,
  onView,
  canUpdate = false,
  canSubmit = false,
  canDelete = false,
  showType = true,
  basePath,
  getRowUrl,
  emptyMessage = 'Nothing awaiting approval. Anything you apply for shows up here until it is decided.',
}) => {
  const resolvedGetRowUrl =
    getRowUrl ||
    (basePath ? (row) => `${basePath}/${row.id}` : (typeof onView === 'function' ? (row) => (row?.id ? `/loan/my-loans/${row.id}` : null) : null))

  const { columns, actions } = usePendingRequestsTableConfig({
    busyId,
    canUpdate,
    canSubmit,
    canDelete,
    onEdit,
    onSubmit,
    onDelete,
    onView,
    showType,
    basePath,
    getRowUrl: resolvedGetRowUrl,
  })

  return (
    <SmartTableSection
      data={rows}
      columns={columns}
      actions={actions}
      onRowClick={onView}
      getRowUrl={resolvedGetRowUrl}
      asDropdown={true}
      showSerial={true}
      tableLoading={loading}
      searchPlaceholder="Search requests..."
      emptyText={emptyMessage}
      className="mb-0"
    />
  )
}

export default PendingRequestsTab
