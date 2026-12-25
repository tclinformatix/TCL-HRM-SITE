import { useMemo } from 'react'
import { Badge } from 'react-bootstrap'
import { defineColumn, makeStatusColumn, makeTextColumn } from '@/core'

export const usePrintTemplateTableConfig = ({
  canUpdate,
  canExport,
  canDelete,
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
      makeTextColumn({ key: 'name', label: 'Template', weight: 'bold', tone: 'emphasis', underlineOnHover: true }),
      defineColumn({ key: 'bank_name', label: 'Bank', render: (v, r) => r.bank_name || <span className="text-muted">Company-wide</span> }),
      defineColumn({ key: 'size', label: 'Size (mm)', render: (v, r) => `${r.page_width_mm} × ${r.page_height_mm}` }),
      defineColumn({ key: 'cal', label: 'Calibration', render: (v, r) => `${r.calibration_offset_x}, ${r.calibration_offset_y}` }),
      defineColumn({ key: 'is_default', label: 'Default', align: 'center', render: (v, r) => r.is_default ? <Badge bg="success">Default</Badge> : '—' }),
      makeStatusColumn({ key: 'is_active', label: 'Status', align: 'center', displayKey: null, getValue: (r) => (r.is_active ? 'active' : 'inactive') }),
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
        visible: canExport,
        onClick: (r) => testPrint(r),
      },
      {
        key: 'edit',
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
        visible: canUpdate,
        visibleWhen: (r) => !r.is_default,
        disabled: busy,
        onClick: (r) => setDefault(r),
      },
      {
        key: 'delete',
        onClick: (r) => {
          setToDelete(r)
          setDeleteError('')
        },
      },
    ],
    [canUpdate, canExport, canDelete, busy, testPrint, setDefault, setEditing, setShowModal, setToDelete, setDeleteError]
  )

  return { columns, actions }
}
