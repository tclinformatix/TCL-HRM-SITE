'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Badge, Card, CardBody, Col, Dropdown, Form, Row } from 'react-bootstrap'
import AppButton from '@/components/ui/AppButton'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import { showToast } from '@/utils/toast'
import { openPdfPreview } from '@/utils/openPdfPreview'
import applicationTemplateApi from '@/utils/applicationTemplateApi'
import ApplicationPreview from './ApplicationPreview'
import BlockForm, { blockIcon, blockLabel } from './BlockForm'

/**
 * TemplateEditor — two panes: the ordered block list on the left, a live
 * preview of the resulting document on the right.
 *
 * The preview is fetched from the backend rather than assembled here. Rendering
 * the document twice — once in JS for the screen and once in ReportLab for the
 * PDF — is exactly how a preview comes to disagree with the printed page, so
 * the editor posts its draft blocks and draws whatever the server resolves.
 */

const PREVIEW_DEBOUNCE_MS = 500

const FONT_SIZES = [8, 8.5, 9, 9.5, 10, 10.5, 11, 12]

const ACCENT_PRESETS = ['#4f46e5', '#0f766e', '#b45309', '#be123c', '#1e40af', '#334155']

const emptyMeta = {
  name: '',
  description: '',
  is_active: true,
  show_company_logo: true,
  show_letterhead: true,
  accent_color: '#4f46e5',
  body_font_size: 10,
}

const TemplateEditor = ({
  template,          // null when creating
  moduleConfig,
  companyId,
  catalogue,         // placeholders / block types / request+salary fields / default blocks
  canUpdate,
  onSaved,
  onCancel,
}) => {
  const [meta, setMeta] = useState(emptyMeta)
  const [blocks, setBlocks] = useState([])
  const [openBlock, setOpenBlock] = useState(null)
  const [saving, setSaving] = useState(false)

  const [preview, setPreview] = useState(null)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [previewError, setPreviewError] = useState('')
  const [dirty, setDirty] = useState(false)

  const previewToken = useRef(0)

  // ── load the template being edited, or seed a new one ─────────────────────
  useEffect(() => {
    if (template) {
      setMeta({
        name: template.name || '',
        description: template.description || '',
        is_active: template.is_active !== false,
        show_company_logo: template.show_company_logo !== false,
        show_letterhead: template.show_letterhead !== false,
        accent_color: template.accent_color || '#4f46e5',
        body_font_size: Number(template.body_font_size) || 10,
      })
      setBlocks(template.blocks || [])
    } else {
      setMeta(emptyMeta)
      // Nobody should be handed a blank page: the backend ships a starting set
      // that already reads as a complete application.
      setBlocks(catalogue?.default_blocks || [])
    }
    setOpenBlock(null)
    setDirty(false)
  }, [template, catalogue])

  const requestFields = catalogue?.request_fields || []
  const salaryFields = catalogue?.salary_fields || []
  const placeholders = catalogue?.placeholders || []

  const usedSingletons = useMemo(() => {
    const singles = new Set(catalogue?.singleton_blocks || [])
    return new Set(blocks.map((block) => block.type).filter((type) => singles.has(type)))
  }, [blocks, catalogue])

  const addableBlocks = useMemo(() => {
    const historyOfOtherModule = Object.values({
      LOAN: 'loan_history',
      SALARY_ADVANCE: 'advance_history',
    }).filter((type) => type !== moduleConfig.historyBlock)
    return (catalogue?.block_types || [])
      .filter((type) => !usedSingletons.has(type))
      .filter((type) => !historyOfOtherModule.includes(type))
  }, [catalogue, usedSingletons, moduleConfig])

  // ── block list mutations ──────────────────────────────────────────────────
  const mutate = (next) => {
    setBlocks(next)
    setDirty(true)
  }

  const addBlock = (type) => {
    mutate([...blocks, { type }])
    setOpenBlock(blocks.length)
  }

  const updateBlock = (index, next) =>
    mutate(blocks.map((block, position) => (position === index ? next : block)))

  const removeBlock = (index) => {
    mutate(blocks.filter((_, position) => position !== index))
    setOpenBlock(null)
  }

  const moveBlock = (index, delta) => {
    const target = index + delta
    if (target < 0 || target >= blocks.length) return
    const next = [...blocks]
    ;[next[index], next[target]] = [next[target], next[index]]
    mutate(next)
    setOpenBlock(openBlock === index ? target : openBlock === target ? index : openBlock)
  }

  // ── live preview ──────────────────────────────────────────────────────────
  const loadPreview = useCallback(async () => {
    if (!companyId) return
    const token = ++previewToken.current
    setPreviewLoading(true)
    try {
      const data = await applicationTemplateApi.previewDraft({
        company: companyId,
        module: moduleConfig.module,
        name: meta.name || 'Draft',
        blocks,
        accent_color: meta.accent_color,
        body_font_size: meta.body_font_size,
        show_company_logo: meta.show_company_logo,
        show_letterhead: meta.show_letterhead,
      })
      // A slower earlier request must not overwrite a newer render.
      if (token !== previewToken.current) return
      setPreview(data)
      setPreviewError('')
    } catch (err) {
      if (token !== previewToken.current) return
      setPreviewError(err.message || 'Could not render the preview.')
    } finally {
      if (token === previewToken.current) setPreviewLoading(false)
    }
  }, [companyId, moduleConfig.module, meta, blocks])

  useEffect(() => {
    const timer = setTimeout(loadPreview, PREVIEW_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [loadPreview])

  // ── save ──────────────────────────────────────────────────────────────────
  const save = async () => {
    if (!meta.name.trim()) {
      showToast('Give the template a name.', 'warning')
      return
    }
    setSaving(true)
    try {
      const payload = {
        ...meta,
        name: meta.name.trim(),
        company: companyId,
        module: moduleConfig.module,
        blocks,
      }
      const saved = template
        ? await applicationTemplateApi.update(template.id, payload)
        : await applicationTemplateApi.create(payload)
      showToast(template ? 'Template updated.' : 'Template created.', 'success')
      setDirty(false)
      onSaved?.(saved)
    } catch (err) {
      showToast(err.message || 'Failed to save the template.', 'danger')
    } finally {
      setSaving(false)
    }
  }

  const openPdf = () => {
    if (!template?.id) return
    try {
      openPdfPreview({ path: applicationTemplateApi.previewPdfPath(template.id) })
    } catch (err) {
      showToast(err.message || 'Could not open the PDF preview.', 'danger')
    }
  }

  return (
    <>
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div className="d-flex align-items-center gap-2">
          <AppButton variant="light" icon="solar:arrow-left-broken" onClick={onCancel}>
            Back
          </AppButton>
          <div>
            <h5 className="mb-0 fw-bold">
              {template ? meta.name || template.name : `New ${moduleConfig.noun} Template`}
            </h5>
            <span className="text-muted fs-12">
              {blocks.length} block{blocks.length === 1 ? '' : 's'}
              {dirty && <span className="text-warning fw-semibold"> · unsaved changes</span>}
            </span>
          </div>
        </div>
        <div className="d-flex align-items-center gap-2">
          <AppButton
            variant="outline-secondary"
            icon="solar:file-download-broken"
            onClick={openPdf}
            disabled={!template?.id}
            title={template?.id
              ? 'Open the sample PDF for the saved version'
              : 'Save the template first to open its PDF'}>
            Sample PDF
          </AppButton>
          {canUpdate && (
            <AppButton variant="primary" icon="solar:diskette-broken" loading={saving} onClick={save}>
              {template ? 'Save Changes' : 'Create Template'}
            </AppButton>
          )}
        </div>
      </div>

      {dirty && template?.id && (
        <div className="alert alert-light border py-2 px-3 fs-12 d-flex align-items-center gap-2 mb-3">
          <IconifyIcon icon="solar:info-circle-broken" className="fs-16" />
          The preview shows your unsaved edits. “Sample PDF” still prints the last saved version.
        </div>
      )}

      <Row className="g-3">
        {/* ── left pane: settings + blocks ── */}
        <Col lg={5}>
          <Card className="mb-3">
            <CardBody className="p-3">
              <h6 className="fw-bold mb-3">Template</h6>
              <Form.Group className="mb-2">
                <Form.Label className="fs-13 fw-semibold">Name</Form.Label>
                <Form.Control
                  size="sm"
                  className="fs-13"
                  value={meta.name}
                  placeholder={`e.g. Standard ${moduleConfig.noun} Application`}
                  onChange={(event) => {
                    setMeta({ ...meta, name: event.target.value })
                    setDirty(true)
                  }}
                />
              </Form.Group>
              <Form.Group className="mb-3">
                <Form.Label className="fs-13 fw-semibold">Description</Form.Label>
                <Form.Control
                  as="textarea"
                  rows={2}
                  className="fs-13"
                  value={meta.description}
                  onChange={(event) => {
                    setMeta({ ...meta, description: event.target.value })
                    setDirty(true)
                  }}
                />
              </Form.Group>

              <Row className="g-2 align-items-end">
                <Col xs={6}>
                  <Form.Label className="fs-13 fw-semibold">Body size</Form.Label>
                  <Form.Select
                    size="sm"
                    className="fs-13"
                    value={meta.body_font_size}
                    onChange={(event) => {
                      setMeta({ ...meta, body_font_size: Number(event.target.value) })
                      setDirty(true)
                    }}>
                    {FONT_SIZES.map((size) => (
                      <option key={size} value={size}>{size} pt</option>
                    ))}
                  </Form.Select>
                </Col>
                <Col xs={6}>
                  <Form.Label className="fs-13 fw-semibold">Accent</Form.Label>
                  <div className="d-flex align-items-center gap-1">
                    <Form.Control
                      type="color"
                      size="sm"
                      style={{ width: '42px', padding: '2px' }}
                      value={meta.accent_color}
                      onChange={(event) => {
                        setMeta({ ...meta, accent_color: event.target.value })
                        setDirty(true)
                      }}
                    />
                    {ACCENT_PRESETS.map((colour) => (
                      <button
                        key={colour}
                        type="button"
                        aria-label={`Use ${colour}`}
                        onClick={() => {
                          setMeta({ ...meta, accent_color: colour })
                          setDirty(true)
                        }}
                        style={{
                          width: '18px',
                          height: '18px',
                          borderRadius: '4px',
                          background: colour,
                          border: meta.accent_color === colour ? '2px solid #212529' : '1px solid rgba(0,0,0,0.1)',
                        }}
                      />
                    ))}
                  </div>
                </Col>
              </Row>

              <div className="d-flex flex-wrap gap-3 mt-3">
                <Form.Check
                  type="switch"
                  id="template-active"
                  className="fs-13"
                  label="Active"
                  checked={meta.is_active}
                  onChange={(event) => {
                    setMeta({ ...meta, is_active: event.target.checked })
                    setDirty(true)
                  }}
                />
                <Form.Check
                  type="switch"
                  id="template-logo"
                  className="fs-13"
                  label="Company logo"
                  checked={meta.show_company_logo}
                  onChange={(event) => {
                    setMeta({ ...meta, show_company_logo: event.target.checked })
                    setDirty(true)
                  }}
                />
                <Form.Check
                  type="switch"
                  id="template-letterhead"
                  className="fs-13"
                  label="Letterhead"
                  checked={meta.show_letterhead}
                  onChange={(event) => {
                    setMeta({ ...meta, show_letterhead: event.target.checked })
                    setDirty(true)
                  }}
                />
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="p-3">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h6 className="fw-bold mb-0">Blocks</h6>
                <Dropdown>
                  <Dropdown.Toggle variant="outline-primary" size="sm" className="fs-12">
                    <IconifyIcon icon="solar:add-square-broken" className="me-1" />
                    Add block
                  </Dropdown.Toggle>
                  <Dropdown.Menu className="shadow-sm" style={{ maxHeight: '340px', overflowY: 'auto' }}>
                    {addableBlocks.length === 0 ? (
                      <Dropdown.Item disabled className="fs-12">
                        Every available block is already in use.
                      </Dropdown.Item>
                    ) : (
                      addableBlocks.map((type) => (
                        <Dropdown.Item key={type} className="fs-13" onClick={() => addBlock(type)}>
                          <IconifyIcon icon={blockIcon(type)} className="me-2 text-muted" />
                          {blockLabel(type)}
                        </Dropdown.Item>
                      ))
                    )}
                  </Dropdown.Menu>
                </Dropdown>
              </div>

              {blocks.length === 0 && (
                <div className="text-center text-muted py-4 fs-13">
                  No blocks yet — add one to start building the document.
                </div>
              )}

              <div className="d-flex flex-column gap-2">
                {blocks.map((block, index) => {
                  const expanded = openBlock === index
                  return (
                    <div key={`${block.type}-${index}`} className="border rounded">
                      <div
                        className={`d-flex align-items-center gap-2 px-2 py-2 ${expanded ? 'bg-light-subtle' : ''}`}
                        role="button"
                        onClick={() => setOpenBlock(expanded ? null : index)}>
                        <IconifyIcon icon={blockIcon(block.type)} className="fs-16 text-primary" />
                        <span className="fw-semibold fs-13 flex-grow-1">{blockLabel(block.type)}</span>
                        <Badge bg="light" className="text-muted border fs-11">{index + 1}</Badge>
                        <div className="d-flex align-items-center" onClick={(event) => event.stopPropagation()}>
                          <AppButton
                            variant="link"
                            className="p-1 text-muted"
                            icon="solar:alt-arrow-up-broken"
                            disabled={index === 0}
                            title="Move up"
                            onClick={() => moveBlock(index, -1)}
                          />
                          <AppButton
                            variant="link"
                            className="p-1 text-muted"
                            icon="solar:alt-arrow-down-broken"
                            disabled={index === blocks.length - 1}
                            title="Move down"
                            onClick={() => moveBlock(index, 1)}
                          />
                          <AppButton
                            variant="link"
                            className="p-1 text-danger"
                            icon="solar:trash-bin-trash-broken"
                            title="Remove block"
                            onClick={() => removeBlock(index)}
                          />
                        </div>
                        <IconifyIcon
                          icon={expanded ? 'solar:alt-arrow-up-broken' : 'solar:alt-arrow-down-broken'}
                          className="fs-16 text-muted"
                        />
                      </div>
                      {expanded && (
                        <div className="border-top p-3">
                          <BlockForm
                            block={block}
                            onChange={(next) => updateBlock(index, next)}
                            placeholders={placeholders}
                            requestFields={requestFields}
                            salaryFields={salaryFields}
                          />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </CardBody>
          </Card>
        </Col>

        {/* ── right pane: live preview ── */}
        <Col lg={7}>
          <Card className="sticky-top" style={{ top: '80px' }}>
            <CardBody className="p-3">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                  <h6 className="fw-bold mb-0">Live Preview</h6>
                  <span className="text-muted fs-12">
                    Sample data — rendered by the same code that prints the PDF.
                  </span>
                </div>
                {previewLoading && <div className="spinner-border spinner-border-sm text-primary" />}
              </div>

              {previewError ? (
                <div className="alert alert-danger d-flex align-items-start gap-2 fs-13">
                  <IconifyIcon icon="solar:danger-triangle-broken" className="fs-18" />
                  <div>
                    <div className="fw-semibold">This template will not save as it stands.</div>
                    <div style={{ whiteSpace: 'pre-line' }}>{previewError}</div>
                  </div>
                </div>
              ) : (
                <div style={{ maxHeight: '72vh', overflowY: 'auto', background: '#f4f5f7', padding: '16px', borderRadius: '6px' }}>
                  <ApplicationPreview preview={preview} loading={previewLoading} />
                </div>
              )}
            </CardBody>
          </Card>
        </Col>
      </Row>
    </>
  )
}

export default TemplateEditor
