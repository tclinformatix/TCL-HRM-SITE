import { useState, useEffect, useMemo } from 'react'
import { Modal, Button, Form, Row, Col, Spinner, Alert, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import ChequePreview from '../components/ChequePreview'
import { chequePrintApi, openPdfBlob, PRINT_FIELD_LABELS } from '../utils/chequePrintApi'

const FIELD_KEYS = Object.keys(PRINT_FIELD_LABELS)

const DEFAULT_FIELDS = {
  date: { x_mm: 165, y_mm: 12, font_size: 11, align: 'left', enabled: true },
  payee_name: { x_mm: 28, y_mm: 28, font_size: 11, align: 'left', enabled: true },
  amount_words_line1: { x_mm: 35, y_mm: 40, font_size: 10, align: 'left', enabled: true },
  amount_words_line2: { x_mm: 12, y_mm: 48, font_size: 10, align: 'left', enabled: true },
  amount_figures: { x_mm: 165, y_mm: 44, font_size: 11, align: 'left', enabled: true },
  ac_payee_crossing: { x_mm: 20, y_mm: 8, font_size: 8, align: 'left', enabled: true },
  signatory: { x_mm: 160, y_mm: 72, font_size: 9, align: 'left', enabled: false },
  memo: { x_mm: 20, y_mm: 72, font_size: 8, align: 'left', enabled: false },
}

const SAMPLE = {
  date: '01   01   2026',
  payee_name: 'SAMPLE PAYEE NAME',
  amount_words_line1: 'Taka One Lakh Twenty Three Thousand Four Hundred',
  amount_words_line2: 'Fifty Six Only',
  amount_figures: '**123,456.00**',
  ac_payee_crossing: 'A/C PAYEE ONLY',
  signatory: 'Authorised Signatory',
  memo: 'Sample memo',
}

const emptyForm = () => ({
  name: '', bank: '', page_width_mm: 203, page_height_mm: 95,
  calibration_offset_x: 0, calibration_offset_y: 0, crossing_text: 'A/C PAYEE ONLY',
  is_default: false, is_active: true, fields: structuredClone(DEFAULT_FIELDS),
})

/** Visual designer for a cheque print template: drag fields, set calibration, test print. */
const ChequeTemplateModal = ({ show, template, companyId, banks = [], onHide, onSaved, showAlert }) => {
  const [form, setForm] = useState(emptyForm())
  const [selectedKey, setSelectedKey] = useState('date')
  const [submitting, setSubmitting] = useState(false)
  const [testing, setTesting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!show) return
    if (template) {
      setForm({
        name: template.name || '',
        bank: template.bank || '',
        page_width_mm: Number(template.page_width_mm) || 203,
        page_height_mm: Number(template.page_height_mm) || 95,
        calibration_offset_x: Number(template.calibration_offset_x) || 0,
        calibration_offset_y: Number(template.calibration_offset_y) || 0,
        crossing_text: template.crossing_text || 'A/C PAYEE ONLY',
        is_default: !!template.is_default,
        is_active: template.is_active !== false,
        fields: { ...structuredClone(DEFAULT_FIELDS), ...(template.fields || {}) },
      })
    } else {
      setForm(emptyForm())
    }
    setError('')
  }, [show, template])

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }))
  const setField = (key, attr, value) =>
    setForm((p) => ({ ...p, fields: { ...p.fields, [key]: { ...p.fields[key], [attr]: value } } }))
  const onDrag = (key, x_mm, y_mm) =>
    setForm((p) => ({ ...p, fields: { ...p.fields, [key]: { ...p.fields[key], x_mm, y_mm } } }))

  // Build preview fields (apply calibration so the designer reflects the real output).
  const previewFields = useMemo(() => {
    const ox = Number(form.calibration_offset_x) || 0
    const oy = Number(form.calibration_offset_y) || 0
    return FIELD_KEYS.filter((k) => form.fields[k]?.enabled).map((k) => ({
      key: k,
      x_mm: (form.fields[k].x_mm || 0) + ox,
      y_mm: (form.fields[k].y_mm || 0) + oy,
      font_size: form.fields[k].font_size || 10,
      align: form.fields[k].align || 'left',
      text: k === 'ac_payee_crossing' ? form.crossing_text : SAMPLE[k],
    }))
  }, [form])

  const save = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) { setError('Template name is required'); return }
    const payload = { ...form, bank: form.bank || null }
    try {
      setSubmitting(true); setError('')
      if (template) await chequePrintApi.templates.update(template.id, payload, companyId)
      else await chequePrintApi.templates.create(payload, companyId)
      showAlert?.(`Template ${template ? 'updated' : 'created'}`, 'success')
      onSaved?.()
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const testPrint = async () => {
    if (!template) { setError('Save the template first, then run a test print.'); return }
    try {
      setTesting(true); setError('')
      const blob = await chequePrintApi.templates.testPrint(template.id, companyId)
      openPdfBlob(blob)
    } catch (err) {
      setError(err.message)
    } finally {
      setTesting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} size="xl" centered scrollable>
      <Modal.Header closeButton>
        <Modal.Title><IconifyIcon icon="solar:ruler-pen-broken" className="me-2" />{template ? 'Edit' : 'New'} Print Template</Modal.Title>
      </Modal.Header>
      <Form onSubmit={save}>
        <Modal.Body>
          {error && <Alert variant="danger">{error}</Alert>}
          <Row>
            <Col lg={5}>
              <Row>
                <Col md={12}>
                  <Form.Group className="mb-2">
                    <Form.Label>Name <span className="text-danger">*</span></Form.Label>
                    <Form.Control value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="e.g., DBBL standard cheque" />
                  </Form.Group>
                </Col>
                <Col md={12}>
                  <Form.Group className="mb-2">
                    <Form.Label>Bank (optional)</Form.Label>
                    <Form.Select value={form.bank} onChange={(e) => set('bank', e.target.value)}>
                      <option value="">Company-wide</option>
                      {banks.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                    </Form.Select>
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-2">
                    <Form.Label>Width (mm)</Form.Label>
                    <Form.Control type="number" step="0.5" value={form.page_width_mm} onChange={(e) => set('page_width_mm', e.target.value)} />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-2">
                    <Form.Label>Height (mm)</Form.Label>
                    <Form.Control type="number" step="0.5" value={form.page_height_mm} onChange={(e) => set('page_height_mm', e.target.value)} />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-2">
                    <Form.Label>Calibrate X (mm)</Form.Label>
                    <Form.Control type="number" step="0.5" value={form.calibration_offset_x} onChange={(e) => set('calibration_offset_x', e.target.value)} />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Group className="mb-2">
                    <Form.Label>Calibrate Y (mm)</Form.Label>
                    <Form.Control type="number" step="0.5" value={form.calibration_offset_y} onChange={(e) => set('calibration_offset_y', e.target.value)} />
                  </Form.Group>
                </Col>
                <Col md={12}>
                  <Form.Group className="mb-2">
                    <Form.Label>Crossing text</Form.Label>
                    <Form.Control value={form.crossing_text} onChange={(e) => set('crossing_text', e.target.value)} />
                  </Form.Group>
                </Col>
                <Col md={6}>
                  <Form.Check type="switch" id="tmpl-default" className="mt-2" label="Default for this scope" checked={form.is_default} onChange={(e) => set('is_default', e.target.checked)} />
                </Col>
                <Col md={6}>
                  <Form.Check type="switch" id="tmpl-active" className="mt-2" label={form.is_active ? 'Active' : 'Inactive'} checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} />
                </Col>
              </Row>
            </Col>
            <Col lg={7}>
              <div className="text-muted small mb-1">Drag a field to position it. Selected field is editable below.</div>
              <div className="d-flex justify-content-start bg-light-subtle p-2 rounded" style={{ overflow: 'auto', maxHeight: 360 }}>
                <ChequePreview
                  page={{ page_width_mm: Number(form.page_width_mm), page_height_mm: Number(form.page_height_mm) }}
                  fields={previewFields}
                  onDrag={onDrag}
                  selectedKey={selectedKey}
                  onSelect={setSelectedKey}
                />
              </div>
            </Col>
          </Row>

          <h6 className="mt-3">Fields</h6>
          <Table size="sm" className="align-middle mb-0">
            <thead><tr><th>On</th><th>Field</th><th>X (mm)</th><th>Y (mm)</th><th>Font</th><th>Align</th></tr></thead>
            <tbody>
              {FIELD_KEYS.map((k) => {
                const f = form.fields[k] || {}
                return (
                  <tr key={k} className={selectedKey === k ? 'table-active' : ''} onClick={() => setSelectedKey(k)}>
                    <td><Form.Check checked={!!f.enabled} onChange={(e) => setField(k, 'enabled', e.target.checked)} /></td>
                    <td>{PRINT_FIELD_LABELS[k]}</td>
                    <td style={{ width: 90 }}><Form.Control size="sm" type="number" step="0.5" value={f.x_mm ?? 0} onChange={(e) => setField(k, 'x_mm', Number(e.target.value))} /></td>
                    <td style={{ width: 90 }}><Form.Control size="sm" type="number" step="0.5" value={f.y_mm ?? 0} onChange={(e) => setField(k, 'y_mm', Number(e.target.value))} /></td>
                    <td style={{ width: 80 }}><Form.Control size="sm" type="number" value={f.font_size ?? 10} onChange={(e) => setField(k, 'font_size', Number(e.target.value))} /></td>
                    <td style={{ width: 110 }}>
                      <Form.Select size="sm" value={f.align || 'left'} onChange={(e) => setField(k, 'align', e.target.value)}>
                        <option value="left">Left</option>
                        <option value="center">Center</option>
                        <option value="right">Right</option>
                      </Form.Select>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        </Modal.Body>
        <Modal.Footer className="justify-content-between">
          <Button variant="soft-secondary" onClick={testPrint} disabled={testing || !template}>
            {testing ? <Spinner animation="border" size="sm" /> : <><IconifyIcon icon="solar:printer-2-broken" className="me-1" />Test print</>}
          </Button>
          <div className="d-flex gap-2">
            <Button variant="secondary" onClick={onHide} disabled={submitting}>Cancel</Button>
            <Button variant="primary" type="submit" disabled={submitting}>
              {submitting ? <><Spinner animation="border" size="sm" className="me-1" />Saving…</> : 'Save Template'}
            </Button>
          </div>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ChequeTemplateModal
