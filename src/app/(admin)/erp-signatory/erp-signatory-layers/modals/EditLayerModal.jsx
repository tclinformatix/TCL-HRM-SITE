'use client'

import { useState, useMemo, useRef, useEffect } from 'react'
import { Col, Form, Row, Spinner } from 'react-bootstrap'
import AppModal from '@/components/ui/AppModal'
import InfoAlert from '@/components/ui/InfoAlert'
import SearchableCheckboxList from '@/components/form/SearchableCheckboxList'
import { toggleEmployeeId } from '@/utils/employeeToggle'
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns'
import { signatoryLayerApi } from '../utils/signatoryLayerApi'

// ─── Component ────────────────────────────────────────────────────────────────

const EditLayerModal = ({
  show,
  onHide,
  companyId,
  selectedCompany,
  layer,
  formData,
  onChange,
  loadingDetail,
  submitting,
  onSubmit,
}) => {
  const { name, layer_number, employee_ids } = formData

  const effectiveCompanyId = companyId || layer?.company_id || layer?.company || selectedCompany?.id || ''

  const {
    options,
    hasMoreMap,
    loading: loadingEmployees,
    loadingMoreMap,
    fetchers,
    handleSearch,
    handleLoadMore,
  } = useDependencyDropdowns(signatoryLayerApi.getUtils, {
    company: {
      value: show ? effectiveCompanyId : '',
      queryParamKey: 'company_id',
    },
    employee: {
      dependsOn: 'company',
      apiKey: 'employee',
      responseKey: 'employees',
      valueKey: 'employee_id',
      searchParam: 'employee_search',
      labelKey: (item) => item.employee_full_name || item.name || item.employee_id,
    },
  }, {
    syncUrl: false,
  })

  const allEmployeesRef = useRef(new Map())

  // Cache loaded employees to prevent losing metadata for selected items when search filter changes
  useEffect(() => {
    const rawList = options.employee || []
    if (Array.isArray(rawList)) {
      rawList.forEach((emp) => {
        const id = String(emp.value || emp.employee_id || emp.id || '')
        if (id) {
          allEmployeesRef.current.set(id, {
            id,
            name: emp.label || emp.employee_full_name || emp.name || id,
            subtitle: emp.employee_designation?.title || emp.designation || '',
          })
        }
      })
    }
  }, [options.employee])

  // Populate cache with initial layer signatories
  useEffect(() => {
    const signatories = layer?.signatories || formData?.signatories || []
    if (Array.isArray(signatories)) {
      signatories.forEach((sig) => {
        const id = String(sig.employee_id || sig.id || '')
        if (id) {
          allEmployeesRef.current.set(id, {
            id,
            name: sig.employee_full_name || sig.name || id,
            subtitle: sig.employee_designation?.title || sig.designation || '',
          })
        }
      })
    }
  }, [layer?.signatories, formData?.signatories])

  const formattedEmployees = useMemo(() => {
    const rawList = options.employee || []
    const optionsMap = new Map()

    if (Array.isArray(rawList)) {
      rawList.forEach((emp) => {
        const id = String(emp.value || emp.employee_id || emp.id || '')
        if (id) {
          optionsMap.set(id, {
            id,
            name: emp.label || emp.employee_full_name || emp.name || id,
            subtitle: emp.employee_designation?.title || emp.designation || '',
          })
        }
      })
    }

    // Add selected items to optionsMap so they are not lost from the list
    employee_ids.forEach((empId) => {
      const stringId = String(empId)
      if (stringId && !optionsMap.has(stringId)) {
        const cached = allEmployeesRef.current.get(stringId)
        if (cached) {
          optionsMap.set(stringId, cached)
        } else {
          optionsMap.set(stringId, {
            id: stringId,
            name: stringId,
            subtitle: '',
          })
        }
      }
    })

    return Array.from(optionsMap.values())
  }, [options.employee, employee_ids])

  const toggleEmployee = (empId) => {
    const updated = toggleEmployeeId(empId, employee_ids)
    onChange({ employee_ids: updated })
  }

  const handleSelectAll = (ids, select) => {
    const stringIds = ids.map(String)
    const currentStringIds = employee_ids.map(String)
    if (select) {
      const newSelection = Array.from(new Set([...currentStringIds, ...stringIds]))
      onChange({ employee_ids: newSelection })
    } else {
      const newSelection = currentStringIds.filter((id) => !stringIds.includes(id))
      onChange({ employee_ids: newSelection })
    }
  }

  const isValid = !loadingDetail && name?.trim() && layer_number && employee_ids.length > 0

  const handleSubmit = (e) => {
    if (e && typeof e.preventDefault === 'function') {
      e.preventDefault()
    }
    onSubmit()
  }

  return (
    <AppModal
      show={show}
      onHide={onHide}
      size="lg"
      title="Edit Signatory Layer"
      onSubmit={handleSubmit}
      submitLabel="Update Layer"
      submitDisabled={!isValid || submitting}
      submitting={submitting}
    >
      <Row className="mb-3">
        <Col md={6}>
          <Form.Group>
            <Form.Label>Engine</Form.Label>
            <Form.Control value={layer?.engine_name || ''} disabled readOnly />
          </Form.Group>
        </Col>
        <Col md={6}>
          <Form.Group>
            <Form.Label>Current Layer #</Form.Label>
            <Form.Control value={layer ? `Layer ${layer.layer_number}` : ''} disabled readOnly />
          </Form.Group>
        </Col>
      </Row>

      <Row>
        <Col md={8}>
          <Form.Group className="mb-3">
            <Form.Label>
              Layer Name <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              value={name || ''}
              onChange={(e) => onChange({ name: e.target.value })}
              placeholder="e.g. Voucher Signatory Layer 1"
              disabled={submitting}
            />
          </Form.Group>
        </Col>
        <Col md={4}>
          <Form.Group className="mb-3">
            <Form.Label>
              New Layer Number <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              type="number"
              value={layer_number || ''}
              disabled
              readOnly
              required
            />
            <Form.Text className="text-muted">Layer 1 approves first.</Form.Text>
          </Form.Group>
        </Col>
      </Row>

      <Row className="mb-3">
        <Col md={12}>
          <Form.Group>
            <Form.Check
              type="checkbox"
              id="can-override"
              label="Can Override"
              checked={formData.can_override}
              onChange={(e) => onChange({ can_override: e.target.checked })}
              disabled={submitting}
            />
          </Form.Group>
        </Col>
      </Row>

      {loadingDetail ? (
        <div className="text-center py-5">
          <Spinner animation="border" variant="primary" />
          <p className="mt-2 text-muted">Loading layer details…</p>
        </div>
      ) : (
        <SearchableCheckboxList
          label="Signatories"
          required
          items={formattedEmployees}
          selectedIds={employee_ids.map(String)}
          onToggle={toggleEmployee}
          onSelectAll={handleSelectAll}
          onSearchChange={(val) => handleSearch('employee', val)}
          placeholder="Search by name or ID…"
          disabled={submitting}
          maxHeight="240px"
          hasMore={Boolean(hasMoreMap.employee)}
          onLoadMore={() => handleLoadMore('employee')}
          loadMoreLoading={loadingMoreMap.employee}
          loading={loadingEmployees}
        />
      )}

      <InfoAlert variant="warning" icon="solar:danger-triangle-broken" className="mt-3 mb-0">
        <small>Changes to signatories may affect pending approval workflows.</small>
      </InfoAlert>
    </AppModal>
  )
}

export default EditLayerModal
