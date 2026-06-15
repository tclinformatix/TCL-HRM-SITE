import { useMemo } from 'react'
import { Badge, Button } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'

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
  return useMemo(
    () => [
      { key: 'name', label: 'Template', underlineOnHover: true, render: (v, r) => <strong>{r.name}</strong> },
      { key: 'bank_name', label: 'Bank', render: (v, r) => r.bank_name || <span className="text-muted">Company-wide</span> },
      { key: 'size', label: 'Size (mm)', render: (v, r) => `${r.page_width_mm} × ${r.page_height_mm}` },
      { key: 'cal', label: 'Calibration', render: (v, r) => `${r.calibration_offset_x}, ${r.calibration_offset_y}` },
      { key: 'is_default', label: 'Default', align: 'center', render: (v, r) => r.is_default ? <Badge bg="success">Default</Badge> : '—' },
      { key: 'is_active', label: 'Status', align: 'center', render: (v, r) => <Badge bg={r.is_active ? 'success' : 'secondary'}>{r.is_active ? 'Active' : 'Inactive'}</Badge> },
      {
        key: 'actions', label: 'Actions', align: 'end',
        render: (v, r) => (
          <div className="d-flex gap-1 justify-content-end" onClick={(e) => e.stopPropagation()}>
            {uiPermissions.canExport && <Button variant="soft-secondary" size="sm" title="Test print" onClick={() => testPrint(r)}><IconifyIcon icon="solar:printer-2-broken" /></Button>}
            {uiPermissions.canUpdate && <Button variant="soft-primary" size="sm" title="Edit" onClick={() => { setEditing(r); setShowModal(true) }}><IconifyIcon icon="solar:pen-2-broken" /></Button>}
            {uiPermissions.canUpdate && !r.is_default && <Button variant="soft-success" size="sm" title="Set default" disabled={busy} onClick={() => setDefault(r)}><IconifyIcon icon="solar:star-broken" /></Button>}
            {uiPermissions.canDelete && <Button variant="soft-danger" size="sm" title="Delete" onClick={() => { setToDelete(r); setDeleteError('') }}><IconifyIcon icon="solar:trash-bin-minimalistic-broken" /></Button>}
          </div>
        ),
      },
    ],
    [uiPermissions, busy, testPrint, setEditing, setShowModal, setDefault, setToDelete, setDeleteError]
  )
}
