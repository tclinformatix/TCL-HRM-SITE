'use client'

import { useEffect, useState, useCallback } from 'react'
import { Modal, Form, Button, Spinner } from 'react-bootstrap'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useModuleUtils from '@/hooks/useModuleUtils'
import useOpt from '@/hooks/useOpt'
import { showToast } from '@/utils/toast'
import { lineApi } from '../../utils/budgetApi'

export default function LoadBoqModal({
  show,
  onHide,
  companyId,
  onConfirm,
  loading,
}) {
  const [form, setForm] = useState({
    boq_budgeting_header_id: '',
    boq_version: '',
  })

  // Fetch utilities from lineApi.utils
  const fetchUtils = useCallback(async (...args) => {
    let compId = ''
    let headerId = ''

    if (args.length === 2) {
      // Group: [form.boq_budgeting_header_id, companyId]
      const [hId, cId] = args
      compId = cId
      headerId = hId
    } else {
      // Group: [companyId]
      const [cId] = args
      compId = cId
    }

    return lineApi.utils({
      company_id: compId,
      boq_budgeting_header_id: headerId || '',
    })
  }, [])

  const {
    boq_budgeting_header = [],
    boq_budgeting_versions = [],
  } = useModuleUtils(
    fetchUtils,
    {
      boq_budgeting_header: { default: [], deps: [companyId] },
      boq_budgeting_versions: { default: [], deps: [form.boq_budgeting_header_id, companyId] },
    },
    { companyId, skipMount: true }
  )

  const headerOptions = useOpt(boq_budgeting_header, 'id', 'title')
  const versionOptions = useOpt(boq_budgeting_versions, 'id', (item) => `v${item.version_no} (${item.version_status})`)

  useEffect(() => {
    if (show) {
      setForm({
        boq_budgeting_header_id: '',
        boq_version: '',
      })
    }
  }, [show])

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const handleHeaderChange = (e) => {
    const val = e.target.value
    setForm((f) => ({
      ...f,
      boq_budgeting_header_id: val,
      boq_version: '',
    }))
  }

  const submit = (e) => {
    e.preventDefault()
    if (!form.boq_version) {
      return showToast('Please select a BOQ budget version.', 'danger')
    }
    onConfirm({ boq_version: form.boq_version })
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">Load BOQ Budget</Modal.Title>
      </Modal.Header>
      <Form onSubmit={submit}>
        <Modal.Body>
          <div className="mb-3">
            <UniversalSearchableDropdown
              options={headerOptions}
              value={form.boq_budgeting_header_id}
              label="BOQ Budget Header"
              onChange={handleHeaderChange}
              placeholder="Select BOQ Budget Header"
              showIcon={false}
            />
          </div>

          <div className="mb-3">
            <UniversalSearchableDropdown
              options={versionOptions}
              value={form.boq_version}
              label="BOQ Version"
              onChange={(e) => set('boq_version', e.target.value)}
              placeholder="Select BOQ Version"
              showIcon={false}
              disabled={!form.boq_budgeting_header_id}
            />
          </div>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={loading}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" disabled={loading || !form.boq_version}>
            {loading ? (
              <>
                <Spinner size="sm" className="me-2" />
                Loading…
              </>
            ) : (
              'Load'
            )}
          </Button>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
