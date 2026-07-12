'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Modal, Form, Row, Col, Spinner } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'

const PERMISSION_LEVELS = {
  NONE: {
 label: 'None',
color: 'secondary' 
},
  READ: {
 label: 'Read',
color: 'info' 
},
  WRITE: {
 label: 'Write',
color: 'warning' 
},
}

// ─────────────────────────────────────────────────────────────────────────────
const AssetCategoryFieldPermissionsModal = ({ show, category, onHide, fields = [], permissions = [], loading = false }) => {
  const [rows, setRows] = useState([])

  useEffect(() => {
    if (!show) {
      setRows([])
      return
    }

    if (category?.id && permissions?.length > 0) {
      const normalized = permissions.map((item) => ({
        id: item.id,
        field: item.field_name || item.field || '',
        permission: item.permission || 'READ',
      }))
      setRows([...normalized])
    }
  }, [show, category?.id, permissions])

  const updateRow = useCallback((index, updates) => {
    setRows((prev) => {
      const updated = [...prev]
      updated[index] = {
 ...updated[index],
...updates 
}
      return updated
    })
  }, [])

  const fieldOptions = useMemo(() => {
    return fields.map((f) => ({
      value: f.id || f.value || f,
      label: f.label || f.name || f,
    }))
  }, [fields])

  const permissionOptions = useMemo(() => {
    return Object.entries(PERMISSION_LEVELS).map(([key, config]) => ({
      value: key,
      label: config.label,
    }))
  }, [])

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <Modal show={show} onHide={onHide} size="lg" centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon="solar:shield-broken" className="me-2" />
          Field Permissions
          {category && <small className="d-block text-muted">{category.name}</small>}
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        {loading ? (
          <div className="text-center py-5">
            <Spinner animation="border" variant="primary" />
            <p className="mt-3 text-muted">Loading permissions…</p>
          </div>
        ) : rows.length > 0 ? (
          <div className="table-responsive">
            <table className="table table-sm table-hover mb-0">
              <thead className="bg-light">
                <tr>
                  <th className="px-3 py-2">Field</th>
                  <th className="px-3 py-2">Permission Level</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={index}>
                    <td className="px-3 py-2">
                      <Form.Control value={row.field} disabled />
                    </td>
                    <td className="px-3 py-2">
                      <UniversalSearchableDropdown
                        options={permissionOptions}
                        value={row.permission}
                        onChange={(e) => updateRow(index, { permission: e.target.value })}
                        placeholder="Select level…"
                        compact
                        showIcon={false}
                        renderInPortal
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="text-center py-5 text-muted">
            <IconifyIcon icon="solar:inbox-broken" className="mb-2" style={{ fontSize: '2rem' }} />
            <p>No field permissions set.</p>
          </div>
        )}
      </Modal.Body>

      <Modal.Footer>
        <AppButton variant="primary" onClick={onHide}>
          Done
        </AppButton>
      </Modal.Footer>
    </Modal>
  )
}

export default AssetCategoryFieldPermissionsModal
