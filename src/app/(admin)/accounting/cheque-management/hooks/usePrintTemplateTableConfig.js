import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'

export const usePrintTemplateTableConfig = ({
  uiPermissions,
  busy,
  testPrint,
  setEditing,
  setShowModal,
  setDefault,
  setToDelete,
  setDeleteError,
}) => {
  const columns = useMemo(
    () => [
      { key: 'name', label: 'Template', underlineOnHover: true, render: (v, r) => <strong>{r.name}</strong> },
      { key: 'bank_name', label: 'Bank', render: (v, r) => r.bank_name || <span className="text-muted">Company-wide</span> },
      { key: 'size', label: 'Size (mm)', render: (v, r) => `${r.page_width_mm} × ${r.page_height_mm}` },
      { key: 'cal', label: 'Calibration', render: (v, r) => `${r.calibration_offset_x}, ${r.calibration_offset_y}` },
      { key: 'is_default', label: 'Default', align: 'center', render: (v, r) => r.is_default ? <Badge bg="success">Default</Badge> : '—' },
      { key: 'is_active', label: 'Status', align: 'center', render: (v, r) => <Badge bg={r.is_active ? 'success' : 'secondary'}>{r.is_active ? 'Active' : 'Inactive'}</Badge> },
    ],
    []
  )

  const actions = useMemo(
    () => [
      {
        key: 'testPrint',
        label: 'Test print',
        icon: 'solar:printer-2-broken',
        variant: 'soft-secondary',
        visible: uiPermissions.canExport,
        onClick: (r) => testPrint(r),
      },
      {
        key: 'edit',
        label: 'Edit',
        icon: 'solar:pen-2-broken',
        variant: 'soft-primary',
        visible: uiPermissions.canUpdate,
        onClick: (r) => {
          setEditing(r)
          setShowModal(true)
        },
      },
      {
        key: 'setDefault',
        label: 'Set default',
        icon: 'solar:star-broken',
        variant: 'soft-success',
        visible: uiPermissions.canUpdate,
        visibleWhen: (r) => !r.is_default,
        disabled: busy,
        onClick: (r) => setDefault(r),
      },
      {
        key: 'delete',
        label: 'Delete',
        icon: 'solar:trash-bin-minimalistic-broken',
        variant: 'soft-danger',
        visible: uiPermissions.canDelete,
        onClick: (r) => {
          setToDelete(r)
          setDeleteError('')
        },
      },
    ],
    [uiPermissions, busy, testPrint, setDefault, setEditing, setShowModal, setToDelete, setDeleteError]
  )

  return { columns, actions }
}
