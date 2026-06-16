'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { Modal, Form, Alert, Row, Col, Spinner } from 'react-bootstrap'
import AppButton from '@/components/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/UniversalSearchableDropdown'
import { assetCategoryApi } from '../utils/assetCategoryApi'

const PERMISSION_LEVELS = {
  NONE: { label: 'None', color: 'secondary' },
  READ: { label: 'Read', color: 'info' },
  WRITE: { label: 'Write', color: 'warning' },
}

const EMPTY_ROW = { field: '', permission: 'READ' }

// ─────────────────────────────────────────────────────────────────────────────
const AssetCategoryFieldPermissionsModal = ({ show, category, onHide, fields = [], permissions = [], loading = false, error = '' }) => {
  const [rows, setRows] = useState([])
  const [notices, setNotices] = useState([])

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
      updated[index] = { ...updated[index], ...updates }
      return updated
    })
  }, [])

  const addNotice = useCallback((message, type) => {
    const id = Date.now()
    setNotices((prev) => [...prev, { id, message, type }])
    setTimeout(() => setNotices((prev) => prev.filter((n) => n.id !== id)), 3000)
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
        {error && (
          <Alert variant="danger" className="mb-3">
            <IconifyIcon icon="solar:danger-triangle-broken" className="me-2" />
            {error}
          </Alert>
        )}

        {notices.map((notice) => (
          <Alert
            key={notice.id}
            variant={notice.type}
            className="mb-3"
            dismissible
            onClose={() => setNotices((prev) => prev.filter((n) => n.id !== notice.id))}>
            {notice.message}
          </Alert>
        ))}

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
