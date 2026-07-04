'use client'

import { useCallback, useEffect, useState } from 'react'
import { Button, Card, CardBody, Form, Modal, Spinner } from 'react-bootstrap'
import { useRouter } from 'next/navigation'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import AppButton from '@/components/ui/AppButton'
import TableView from '@/components/table/TableView'
import { useModal } from '@/hooks/useModalView'
import useModulePermissions from '@/hooks/useModulePermissions'
import AccessDeniedView from '@/components/guards/AccessDeniedView'
import { showToast } from '@/utils/toast'
import { scopeApi } from '../../../utils/scopeApi'
import useBaselineTableConfig from '../../hooks/scope/useBaselineTableConfig'

export default function BaselineTab({
  projectCode,
  companyId,
}) {
  const router = useRouter()
  const { loading: permissionsLoading, can } = useModulePermissions('project-baseline')

  const [baselines, setBaselines] = useState([])
  const [loading, setLoading] = useState(false)

  // Modal state
  const baselineModal = useModal()

  const loadBaselines = useCallback(async () => {
    setLoading(true)
    try {
      const data = await scopeApi.listBaselines(projectCode)
      setBaselines(data?.results || [])
    } catch (err) {
      showToast(err.message || 'Failed to load baselines.', 'danger')
    } finally {
      setLoading(false)
    }
  }, [projectCode])

  useEffect(() => {
    loadBaselines()
  }, [loadBaselines])

  const { columns, actions } = useBaselineTableConfig({
    onView: (record) => {
      router.push(`/planning-forecasting/projects/${projectCode}/baselines/${record.id}?company_id=${companyId}`)
    },
  })

  if (permissionsLoading) {
    return (
      <div className="text-center py-5 text-muted">
        <Spinner animation="border" size="sm" className="me-2" />
        Checking permissions…
      </div>
    )
  }

  if (!can.view) {
    return <AccessDeniedView tabName="Scope Baselines" />
  }

  return (
    <>
      <Card className="border shadow-sm">
        <Card.Header className="py-2 border-bottom bg-transparent d-flex justify-content-between align-items-center">
          <span className="fw-semibold fs-13 d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:layers-broken" className="text-primary" />
            Scope Baselines
          </span>
          {can.create && (
            <AppButton
              variant="soft-primary"
              size="sm"
              icon="solar:add-circle-broken"
              onClick={baselineModal.show}
            >
              New Baseline
            </AppButton>
          )}
        </Card.Header>
        <CardBody className="p-0">
          <TableView
            data={baselines}
            columns={columns}
            actions={actions}
            loading={loading}
            emptyText="No baselines created yet."
            bordered={false}
            showSerial={true}
          />
        </CardBody>
      </Card>

      {/* Baseline Create Modal */}
      <BaselineModal
        show={baselineModal.open}
        onHide={baselineModal.hide}
        projectCode={projectCode}
        onSuccess={(newBaseline) => {
          router.push(`/planning-forecasting/projects/${projectCode}/baselines/${newBaseline.id}?company_id=${companyId}`)
        }}
      />
    </>
  )
}

// ── Baseline Create Modal ──
const BaselineModal = ({ show, onHide, projectCode, onSuccess }) => {
  const [title, setTitle] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (show) {
      setTitle('')
    }
  }, [show])

  const handleSave = async (e) => {
    e.preventDefault()
    if (!title.trim()) return showToast('Title is required.', 'danger')
    setSubmitting(true)
    try {
      const res = await scopeApi.createBaseline({ project: projectCode, title: title.trim() })
      showToast('Baseline created successfully.', 'success')
      onSuccess(res?.data || res)
      onHide()
    } catch (err) {
      showToast(err.message || 'Failed to create baseline.', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} centered backdrop="static">
      <Modal.Header closeButton>
        <Modal.Title className="fs-16 fw-semibold text-primary">New Scope Baseline</Modal.Title>
      </Modal.Header>
      <Form onSubmit={handleSave}>
        <Modal.Body>
          <Form.Group>
            <Form.Label>
              Baseline Title <span className="text-danger">*</span>
            </Form.Label>
            <Form.Control
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Initial Tender Baseline"
              autoFocus
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer className="bg-light py-2">
          <Button variant="light" onClick={onHide} disabled={submitting}>
            Cancel
          </Button>
          <AppButton variant="primary" type="submit" loading={submitting}>
            Create
          </AppButton>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}
