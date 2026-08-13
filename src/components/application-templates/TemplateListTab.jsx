'use client'

import { useState } from 'react'
import { Badge, Card, CardBody, Col, Dropdown, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import DeleteConfirmModal from '@/components/modals/DeleteConfirmModal'
import { showToast } from '@/utils/toast'
import { openPdfPreview } from '@/utils/openPdfPreview'
import applicationTemplateApi from '@/utils/applicationTemplateApi'

/**
 * TemplateListTab — the company's templates for one module.
 *
 * A card grid rather than a paginated table: the list endpoint returns a plain
 * array because a company has a handful of these, not thousands, and the card
 * carries what actually distinguishes one template from another — whether it is
 * the enforced default, whether it is active, and how many blocks it has.
 */
const TemplateListTab = ({
  templates,
  loading,
  moduleConfig,
  can,
  enforceDefault,
  onEdit,
  onCreate,
  onRefresh,
}) => {
  const [busyId, setBusyId] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [deleteError, setDeleteError] = useState('')

  const act = async (id, fn, message) => {
    setBusyId(id)
    try {
      await fn()
      showToast(message, 'success')
      await onRefresh()
    } catch (err) {
      showToast(err.message || 'Action failed.', 'danger')
    } finally {
      setBusyId(null)
    }
  }

  const confirmDelete = async () => {
    setBusyId(toDelete.id)
    setDeleteError('')
    try {
      await applicationTemplateApi.remove(toDelete.id)
      showToast('Template deleted.', 'success')
      setToDelete(null)
      await onRefresh()
    } catch (err) {
      setDeleteError(err.message || 'Failed to delete the template.')
    } finally {
      setBusyId(null)
    }
  }

  const openPdf = (template) => {
    try {
      openPdfPreview({ path: applicationTemplateApi.previewPdfPath(template.id) })
    } catch (err) {
      showToast(err.message || 'Could not open the PDF preview.', 'danger')
    }
  }

  if (loading) {
    return (
      <div className="text-center py-5 text-muted">
        <div className="spinner-border spinner-border-sm me-2" /> Loading templates…
      </div>
    )
  }

  if (!templates.length) {
    return (
      <div className="text-center py-5">
        <div
          className="d-inline-flex align-items-center justify-content-center mb-3"
          style={{
            width: '72px',
            height: '72px',
            borderRadius: '22px',
            background: 'linear-gradient(135deg, rgba(96,75,235,0.15), rgba(96,75,235,0.05))',
            color: 'var(--bs-primary, #604beb)',
          }}>
          <IconifyIcon icon="solar:documents-broken" style={{ fontSize: '36px' }} />
        </div>
        <h5 className="fw-bold mb-2">No application templates yet</h5>
        <p className="text-muted fs-13 mx-auto mb-4" style={{ maxWidth: '460px' }}>
          A template decides how a {moduleConfig.noun.toLowerCase()} application prints — the
          applicant’s stated reason, their salary context, their prior borrowing conduct and the
          approval signatures. Until one exists, downloads fall back to the built-in layout.
        </p>
        {can.create && (
          <AppButton variant="primary" icon="solar:add-circle-broken" onClick={onCreate}>
            Create Template
          </AppButton>
        )}
      </div>
    )
  }

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h6 className="fw-bold mb-0">Application Templates</h6>
          <span className="text-muted fs-12">
            {enforceDefault
              ? 'Enforced — every download uses the default template.'
              : 'Users may pick any active template when downloading.'}
          </span>
        </div>
        {can.create && (
          <AppButton variant="primary" icon="solar:add-circle-broken" onClick={onCreate}>
            New Template
          </AppButton>
        )}
      </div>

      <Row className="g-3">
        {templates.map((template) => (
          <Col key={template.id} md={6} xl={4}>
            <Card className="h-100 border">
              <CardBody className="p-3 d-flex flex-column">
                <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                  <div className="d-flex align-items-center gap-2">
                    <span
                      className="d-inline-flex align-items-center justify-content-center rounded"
                      style={{
                        width: '34px',
                        height: '34px',
                        background: `${template.accent_color || '#4f46e5'}18`,
                        color: template.accent_color || '#4f46e5',
                      }}>
                      <IconifyIcon icon="solar:document-text-broken" className="fs-18" />
                    </span>
                    <div>
                      <div className="fw-bold">{template.name}</div>
                      <div className="text-muted fs-12">{template.block_count} blocks</div>
                    </div>
                  </div>
                  <Dropdown align="end">
                    <Dropdown.Toggle variant="link" size="sm" className="text-muted p-0 border-0 no-caret">
                      <IconifyIcon icon="solar:menu-dots-bold" className="fs-18" />
                    </Dropdown.Toggle>
                    <Dropdown.Menu className="shadow-sm">
                      <Dropdown.Item className="fs-13" onClick={() => openPdf(template)}>
                        <IconifyIcon icon="solar:file-download-broken" className="me-2 text-muted" />
                        Sample PDF
                      </Dropdown.Item>
                      {can.update && !template.is_default && template.is_active && (
                        <Dropdown.Item
                          className="fs-13"
                          disabled={busyId === template.id}
                          onClick={() => act(template.id,
                            () => applicationTemplateApi.setDefault(template.id),
                            `“${template.name}” is now the default.`)}>
                          <IconifyIcon icon="solar:star-broken" className="me-2 text-muted" />
                          Make default
                        </Dropdown.Item>
                      )}
                      {can.create && (
                        <Dropdown.Item
                          className="fs-13"
                          disabled={busyId === template.id}
                          onClick={() => act(template.id,
                            () => applicationTemplateApi.duplicate(template.id),
                            'Template duplicated.')}>
                          <IconifyIcon icon="solar:copy-broken" className="me-2 text-muted" />
                          Duplicate
                        </Dropdown.Item>
                      )}
                      {can.delete && (
                        <>
                          <Dropdown.Divider />
                          <Dropdown.Item
                            className="fs-13 text-danger"
                            onClick={() => {
                              setDeleteError('')
                              setToDelete(template)
                            }}>
                            <IconifyIcon icon="solar:trash-bin-trash-broken" className="me-2" />
                            Delete
                          </Dropdown.Item>
                        </>
                      )}
                    </Dropdown.Menu>
                  </Dropdown>
                </div>

                <div className="d-flex flex-wrap gap-1 mb-2">
                  {template.is_default && (
                    <Badge bg="primary-subtle" className="text-primary fw-semibold fs-11">
                      <IconifyIcon icon="solar:star-bold" className="me-1" />
                      Default
                    </Badge>
                  )}
                  <Badge
                    bg={template.is_active ? 'success-subtle' : 'secondary-subtle'}
                    className={`fw-semibold fs-11 ${template.is_active ? 'text-success' : 'text-secondary'}`}>
                    {template.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>

                <p className="text-muted fs-12 flex-grow-1 mb-3">
                  {template.description || 'No description.'}
                </p>

                <AppButton
                  variant="outline-primary"
                  className="w-100"
                  icon={can.update ? 'solar:pen-broken' : 'solar:eye-broken'}
                  onClick={() => onEdit(template)}>
                  {can.update ? 'Edit Template' : 'View Template'}
                </AppButton>
              </CardBody>
            </Card>
          </Col>
        ))}
      </Row>

      <DeleteConfirmModal
        show={Boolean(toDelete)}
        onHide={() => {
          setToDelete(null)
          setDeleteError('')
        }}
        onConfirm={confirmDelete}
        title="Delete Application Template"
        message={`Delete this ${moduleConfig.noun.toLowerCase()} application template? Documents already downloaded keep their layout.`}
        itemName={toDelete?.name || ''}
        submitting={busyId === toDelete?.id}
        error={deleteError}
      />
    </>
  )
}

export default TemplateListTab
