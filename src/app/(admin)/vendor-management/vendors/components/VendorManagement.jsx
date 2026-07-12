'use client'

import { useState, useEffect, useMemo, useCallback } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'
import { Row, Col, Form, Button, Table, Badge, Spinner } from 'react-bootstrap'
import LoadingComponent from '@/components/ui/LoadingComponent'
import useUrlFilter from '@/hooks/useUrlFilter'
import VendorModal from './VendorModal'
import { vendorApi } from '../utils/vendorApi'
import { toArray, toOpt } from '../utils/helper'

const VendorManagement = ({ uiPermissions, showAlert }) => {
  const searchParams = useSearchParams()
  const router = useRouter()
  const patchUrl = useUrlFilter()

  const [companies, setCompanies] = useState([])
  const [initLoading, setInitLoading] = useState(true)

  const [vendors, setVendors] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editing, setEditing] = useState(null)

  const companyId = searchParams.get('company') || ''

  useEffect(() => {
    ;(async () => {
      try {
        const data = await vendorApi.lookups.companies()
        const list = toArray(data?.companies ?? data)
        setCompanies(list)
        const current = searchParams.get('company')
        if (!current || !list.some((c) => String(c.id) === String(current))) {
          if (list[0]?.id) patchUrl({ company: String(list[0].id) })
        }
      } catch (err) {
        showAlert(err.message || 'Failed to load companies', 'danger')
      } finally {
        setInitLoading(false)
      }
    })()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const loadVendors = useCallback(async () => {
    if (!companyId) return
    setLoading(true)
    try {
      const res = await vendorApi.vendors.fetch({ company: companyId, search })
      setVendors(toArray(res?.results ?? res))
    } catch (err) {
      showAlert(err.message || 'Failed to load vendors', 'danger')
    } finally {
      setLoading(false)
    }
  }, [companyId, search, showAlert])

  useEffect(() => { loadVendors() }, [loadVendors])

  const companyOptions = useMemo(
    () => toOpt(companies, (c) => String(c.id), (c) => c.company_name),
    [companies],
  )

  const onCompany = useCallback((value) => patchUrl({ company: value }), [patchUrl])

  const openCreate = () => { setEditing(null); setModalOpen(true) }
  const openEdit = (v) => { setEditing(v); setModalOpen(true) }

  const onDelete = async (v) => {
    if (!window.confirm(`Delete vendor "${v.vendor_name}"? This cannot be undone.`)) return
    try {
      await vendorApi.vendors.remove(v.id, companyId)
      showAlert('Vendor deleted', 'success')
      loadVendors()
    } catch (err) {
      showAlert(err.message || 'Delete failed (vendor may be in use — deactivate instead)', 'danger')
    }
  }

  if (initLoading) {
    return <LoadingComponent subName="Vendor Management" title="Vendors" message="Loading companies…" />
  }

  return (
    <div>
      <div className="p-3 border-bottom bg-light-subtle">
        <Row className="g-2 align-items-end">
          <Col md={4}>
            <Form.Label className="small text-muted mb-1">Company</Form.Label>
            <Form.Select value={companyId} onChange={(e) => onCompany(e.target.value)}>
              {companyOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </Form.Select>
          </Col>
          <Col md={4}>
            <Form.Label className="small text-muted mb-1">Search</Form.Label>
            <Form.Control
              placeholder="Name, code, contact, email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </Col>
          <Col md={4} className="text-end">
            <Button variant="primary" onClick={openCreate} disabled={!companyId || !uiPermissions.canCreate}>
              + New Vendor
            </Button>
          </Col>
        </Row>
      </div>

      <div className="p-3">
        {loading ? (
          <div className="text-center py-5"><Spinner animation="border" size="sm" /> Loading vendors…</div>
        ) : (
          <Table hover responsive className="align-middle mb-0">
            <thead>
              <tr>
                <th>Code</th>
                <th>Vendor</th>
                <th>Types</th>
                <th>Country</th>
                <th>Origin</th>
                <th>Status</th>
                <th className="text-end">Actions</th>
              </tr>
            </thead>
            <tbody>
              {vendors.length === 0 && (
                <tr><td colSpan={7} className="text-center text-muted py-4">No vendors found.</td></tr>
              )}
              {vendors.map((v) => (
                <tr key={v.id}>
                  <td>{v.vendor_code || <span className="text-muted">—</span>}</td>
                  <td>
                    <a role="button" className="fw-semibold text-primary" onClick={() => router.push(`/vendor-management/vendors/${v.id}?company=${companyId}`)}>
                      {v.vendor_name}
                    </a>
                    <div className="small text-muted">{v.email || v.contact_no || ''}</div>
                  </td>
                  <td>
                    {(v.type_codes || []).length
                      ? v.type_codes.map((c) => <Badge bg="info" className="me-1" key={c}>{c}</Badge>)
                      : <span className="text-muted">—</span>}
                  </td>
                  <td>{v.country || '—'}</td>
                  <td>{v.is_a_foreign_supplier ? <Badge bg="warning">Foreign</Badge> : <Badge bg="secondary">Local</Badge>}</td>
                  <td>{v.is_active ? <Badge bg="success">Active</Badge> : <Badge bg="danger">Inactive</Badge>}</td>
                  <td className="text-end">
                    <Button size="sm" variant="outline-secondary" className="me-1" onClick={() => router.push(`/vendor-management/vendors/${v.id}?company=${companyId}`)}>View</Button>
                    <Button size="sm" variant="outline-primary" className="me-1" onClick={() => openEdit(v)} disabled={!uiPermissions.canUpdate}>Edit</Button>
                    <Button size="sm" variant="outline-danger" onClick={() => onDelete(v)} disabled={!uiPermissions.canDelete}>Delete</Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </div>

      <VendorModal
        show={modalOpen}
        onHide={() => setModalOpen(false)}
        companyId={companyId}
        vendor={editing}
        showAlert={showAlert}
        onSaved={() => { setModalOpen(false); loadVendors() }}
      />
    </div>
  )
}

export default VendorManagement
