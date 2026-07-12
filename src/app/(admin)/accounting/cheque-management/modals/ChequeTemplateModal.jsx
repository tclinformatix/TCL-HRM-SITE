import { useState, useEffect, useMemo } from 'react'
import { Modal, Form, Row, Col, Spinner, Table } from 'react-bootstrap'
import IconifyIcon from '@/components/wrappers/IconifyIcon'
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown'
import useOpt from '@/hooks/useOpt'
import ChequePreview from '../components/ChequePreview'
import { chequePrintApi, openPdfBlob, PRINT_FIELD_LABELS } from '../utils/chequePrintApi'
import { chequeApi } from '../utils/chequeApi'
import { toArray } from '../utils/helper'
import { showToast } from '@/utils/toast'
import AppButton from '@/components/ui/AppButton'

const FIELD_KEYS = Object.keys(PRINT_FIELD_LABELS)

// Mirror of the backend DEFAULT_CHEQUE_FIELDS (Bangladeshi 191 x 90.5 mm cheque).
// Coordinates are measured from a real Trust Bank Limited cheque (see the
// engineering drawing); `date` carries box_* geometry that the preview's cell
// outline reads from. box_spacing = box_width + box_gap.
const DEFAULT_FIELDS = {
  date: {
    x_mm: 137,
    y_mm: 23,
    font_size: 11,
    align: 'left',
    enabled: true,
    box_spacing: 6.3,
    group_gap: 0,
    box_start_x: 135.8,
    box_width: 5.5,
    box_gap: 0.8,
    box_height: 7,
  },
  payee_name: {
 x_mm: 32,
y_mm: 36,
font_size: 11,
align: 'left',
enabled: true 
},
  amount_words_line1: {
 x_mm: 38,
y_mm: 46,
font_size: 10,
align: 'left',
enabled: true 
},
  amount_words_line2: {
 x_mm: 16,
y_mm: 54,
font_size: 10,
align: 'left',
enabled: true 
},
  amount_figures: {
 x_mm: 133,
y_mm: 49,
font_size: 12,
align: 'left',
enabled: true 
},
  ac_payee_crossing: {
 x_mm: 18,
y_mm: 14,
font_size: 8,
align: 'left',
enabled: true 
},
  signatory: {
 x_mm: 150,
y_mm: 72,
font_size: 9,
align: 'left',
enabled: false 
},
  memo: {
 x_mm: 18,
y_mm: 64,
font_size: 8,
align: 'left',
enabled: false 
},
}

// Static outlines of the pre-printed cheque (mm, top-left origin) drawn under the
// fields so the user can see content lands in place. The date cells outline is
// derived separately from the live `date` field geometry.
const STANDARD_GUIDES = [
  {
 type: 'rect',
x: 127.5,
y: 39.5,
w: 57.5,
h: 14 
}, // amount-in-figures (Tk) box
  {
 type: 'line',
x: 16,
y: 37,
len: 92.5 
}, // Pay-to line
  {
 type: 'line',
x: 16,
y: 46,
len: 119.5 
}, // Sum-of-Taka line 1
  {
 type: 'line',
x: 16,
y: 55,
len: 119.5 
}, // Sum-of-Taka line 2
]

const SAMPLE = {
  date: '01012026', // digits (boxed) — falls back to a plain string when box_spacing = 0
  payee_name: 'SAMPLE PAYEE NAME',
  amount_words_line1: 'Taka One Lakh Twenty Three Thousand Four Hundred',
  amount_words_line2: 'Fifty Six Only',
  amount_figures: '**123,456.00**',
  ac_payee_crossing: 'A/C PAYEE ONLY',
  signatory: 'Authorised Signatory',
  memo: 'Sample memo',
}

const emptyForm = () => ({
  name: '',
  bank: '',
  page_width_mm: 191,
  page_height_mm: 90.5,
  calibration_offset_x: 0,
  calibration_offset_y: 0,
  crossing_text: 'A/C PAYEE ONLY',
  is_default: false,
  is_active: true,
  fields: structuredClone(DEFAULT_FIELDS),
})

/** Drag-and-drop designer for cheque templates. */
const ChequeTemplateModal = ({ show, template, companyId, onHide, onSaved, showAlert }) => {
  const [form, setForm] = useState(emptyForm())
  const [banks, setBanks] = useState([])
  const [selectedKey, setSelectedKey] = useState('date')
  const [submitting, setSubmitting] = useState(false)
  const [testing, setTesting] = useState(false)

  const baseOptions = useOpt(banks, 'id', 'name')

  const bankOptions = useMemo(() => {
    return [{
 value: '',
label: 'Company-wide' 
}, ...baseOptions]
  }, [baseOptions])

  const alignOptions = [
    {
 value: 'left',
label: 'Left' 
},
    {
 value: 'center',
label: 'Center' 
},
    {
 value: 'right',
label: 'Right' 
},
  ]

  useEffect(() => {
    if (!show || !companyId) {
      setBanks([])
      return
    }
    chequeApi.lookups
      .banks(companyId)
      .then((res) => {
        setBanks(toArray(res?.results ?? res?.data ?? res))
      })
      .catch(() => {
        setBanks([])
      })
  }, [show, companyId])

  useEffect(() => {
    if (!show) return
    if (template) {
      setForm({
        name: template.name || '',
        bank: template.bank || '',
        page_width_mm: Number(template.page_width_mm) || 191,
        page_height_mm: Number(template.page_height_mm) || 90.5,
        calibration_offset_x: Number(template.calibration_offset_x) || 0,
        calibration_offset_y: Number(template.calibration_offset_y) || 0,
        crossing_text: template.crossing_text || 'A/C PAYEE ONLY',
        is_default: !!template.is_default,
        is_active: template.is_active !== false,
        fields: {
 ...structuredClone(DEFAULT_FIELDS),
...(template.fields || {}) 
},
      })
    } else {
      setForm(emptyForm())
    }
  }, [show, template])

  const set = (k, v) => setForm((p) => ({
 ...p,
[k]: v 
}))
  const setField = (key, attr, value) => setForm((p) => ({
 ...p,
fields: {
 ...p.fields,
[key]: {
 ...p.fields[key],
[attr]: value 
} 
} 
}))
  const onDrag = (key, x_mm, y_mm) => setForm((p) => ({
 ...p,
fields: {
 ...p.fields,
[key]: {
 ...p.fields[key],
x_mm,
y_mm 
} 
} 
}))

  // Set a date-box dimension and keep box_spacing (the digit pitch) = width + gap.
  const setDateBox = (attr, value) =>
    setForm((p) => {
      const d = {
 ...p.fields.date,
[attr]: value 
}
      d.box_spacing = (Number(d.box_width) || 0) + (Number(d.box_gap) || 0)
      return {
 ...p,
fields: {
 ...p.fields,
date: d 
} 
}
    })

  // One-click back to the known-good standard cheque layout.
  const resetToStandard = () => setForm((p) => ({
 ...p,
fields: structuredClone(DEFAULT_FIELDS),
page_width_mm: 191,
page_height_mm: 90.5 
}))

  const dateField = form.fields.date || {}

  // Preview fields (apply calibration so the designer reflects the real output).
  const previewFields = useMemo(() => {
    const ox = Number(form.calibration_offset_x) || 0
    const oy = Number(form.calibration_offset_y) || 0
    return FIELD_KEYS.filter((k) => form.fields[k]?.enabled).map((k) => {
      const f = form.fields[k]
      const isDateBoxes = k === 'date' && Number(f.box_spacing) > 0
      return {
        key: k,
        x_mm: (f.x_mm || 0) + ox,
        y_mm: (f.y_mm || 0) + oy,
        font_size: f.font_size || 10,
        align: f.align || 'left',
        text: k === 'ac_payee_crossing' ? form.crossing_text : SAMPLE[k],
        box_spacing: isDateBoxes ? Number(f.box_spacing) : 0,
        group_gap: isDateBoxes ? Number(f.group_gap || 0) : 0,
      }
    })
  }, [form])

  // Light outlines of the pre-printed cheque, shifted by the calibration offset
  // so they track the same coordinate space as the fields above.
  const guides = useMemo(() => {
    const ox = Number(form.calibration_offset_x) || 0
    const oy = Number(form.calibration_offset_y) || 0
    const d = form.fields.date || {}
    const cells =
      d.enabled && Number(d.box_width) > 0
        ? [
            {
              type: 'cells',
              x: (Number(d.box_start_x) || d.x_mm || 0) + ox,
              y: (Number(d.y_mm) || 0) - (Number(d.box_height) || 0) + 1.5 + oy,
              count: 8,
              box_w: Number(d.box_width) || 0,
              gap: Number(d.box_gap) || 0,
              box_h: Number(d.box_height) || 0,
            },
          ]
        : []
    return [...STANDARD_GUIDES.map((g) => ({
 ...g,
x: g.x + ox,
y: g.y + oy 
})), ...cells]
  }, [form])

  const save = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) {
      showToast('Template name is required', 'danger')
      return
    }
    const payload = {
 ...form,
bank: form.bank || null 
}
    try {
      setSubmitting(true)
      if (template) await chequePrintApi.templates.update(template.id, payload, companyId)
      else await chequePrintApi.templates.create(payload, companyId)
      showAlert?.(`Template ${template ? 'updated' : 'created'}`, 'success')
      onSaved?.()
    } catch (err) {
      showToast(err.message || 'An error occurred', 'danger')
    } finally {
      setSubmitting(false)
    }
  }

  const testPrint = async () => {
    if (!template) {
      showToast('Save the template first, then run a test print.', 'danger')
      return
    }
    try {
      setTesting(true)
      const blob = await chequePrintApi.templates.testPrint(template.id, companyId)
      openPdfBlob(blob)
    } catch (err) {
      showToast(err.message || 'An error occurred', 'danger')
    } finally {
      setTesting(false)
    }
  }

  return (
    <Modal show={show} onHide={onHide} size="xl">
      <Modal.Header closeButton>
        <Modal.Title>
          <IconifyIcon icon="solar:ruler-pen-broken" className="me-2" />
          {template ? 'Edit' : 'New'} Print Template
        </Modal.Title>
      </Modal.Header>
      <Form onSubmit={save}>
        {/* Explicit height cap so the body always scrolls internally (some themes
            override Bootstrap's .modal-dialog-scrollable height). */}
        <Modal.Body style={{
 maxHeight: '68vh',
overflowY: 'auto' 
}}>
          {/* Preview on top so it stays visible while editing fields below */}
          <div className="text-muted small mb-1">
            Drag a field to position it on the cheque. Pre-printed parts (bank name, account no, MICR) come from the paper — you only place the
            variable fields.
          </div>
          <div className="d-flex justify-content-start bg-light-subtle p-2 rounded mb-3" style={{
 overflow: 'auto',
maxHeight: 260 
}}>
            <ChequePreview
              page={{
 page_width_mm: Number(form.page_width_mm),
page_height_mm: Number(form.page_height_mm) 
}}
              fields={previewFields}
              guides={guides}
              onDrag={onDrag}
              selectedKey={selectedKey}
              onSelect={setSelectedKey}
            />
          </div>

          {/* Template settings */}
          <Row>
            <Col md={5}>
              <Form.Group className="mb-2">
                <Form.Label>
                  Name <span className="text-danger">*</span>
                </Form.Label>
                <Form.Control
                  value={form.name}
                  onChange={(e) => set('name', e.target.value)}
                  placeholder="e.g., Trust Bank Limited standard cheque"
                />
              </Form.Group>
            </Col>
            <Col md={4}>
              <UniversalSearchableDropdown
                label="Bank (optional)"
                options={bankOptions}
                value={form.bank}
                onChange={(e) => set('bank', e.target.value)}
                placeholder="Company-wide"
                showIcon={false}
              />
            </Col>
            <Col md={3} className="d-flex align-items-end gap-3">
              <Form.Check
                type="switch"
                id="tmpl-default"
                label="Default"
                checked={form.is_default}
                onChange={(e) => set('is_default', e.target.checked)}
              />
              <Form.Check
                type="switch"
                id="tmpl-active"
                label="Active"
                checked={form.is_active}
                onChange={(e) => set('is_active', e.target.checked)}
              />
            </Col>

            <Col md={3}>
              <Form.Group className="mb-2">
                <Form.Label>Page width (mm)</Form.Label>
                <Form.Control type="number" step="0.5" value={form.page_width_mm} onChange={(e) => set('page_width_mm', e.target.value)} />
              </Form.Group>
            </Col>
            <Col md={3}>
              <Form.Group className="mb-2">
                <Form.Label>Page height (mm)</Form.Label>
                <Form.Control type="number" step="0.5" value={form.page_height_mm} onChange={(e) => set('page_height_mm', e.target.value)} />
              </Form.Group>
            </Col>
            <Col md={3}>
              <Form.Group className="mb-2">
                <Form.Label>Calibrate X (mm)</Form.Label>
                <Form.Control
                  type="number"
                  step="0.5"
                  value={form.calibration_offset_x}
                  onChange={(e) => set('calibration_offset_x', e.target.value)}
                />
              </Form.Group>
            </Col>
            <Col md={3}>
              <Form.Group className="mb-2">
                <Form.Label>Calibrate Y (mm)</Form.Label>
                <Form.Control
                  type="number"
                  step="0.5"
                  value={form.calibration_offset_y}
                  onChange={(e) => set('calibration_offset_y', e.target.value)}
                />
              </Form.Group>
            </Col>

            <Col md={6}>
              <Form.Group className="mb-2">
                <Form.Label>Crossing text</Form.Label>
                <Form.Control value={form.crossing_text} onChange={(e) => set('crossing_text', e.target.value)} />
              </Form.Group>
            </Col>
          </Row>

          {/* Boxed-date controls (DD MM YYYY cells) */}
          <div className="border rounded p-2 mb-3 bg-light-subtle">
            <div className="fw-semibold small mb-2">
              <IconifyIcon icon="solar:calendar-broken" className="" />
              Date boxes (DD&nbsp;MM&nbsp;YYYY)
            </div>
            <Row className="g-3 align-items-start">
              <Col md={3}>
                <Form.Label className="small mb-1">Box width (mm)</Form.Label>
                <Form.Control
                  type="number"
                  step="0.1"
                  value={dateField.box_width ?? 0}
                  onChange={(e) => setDateBox('box_width', Number(e.target.value))}
                />
                <Form.Text className="text-muted d-block">Width of one printed cell. Set 0 to print the date as one plain string.</Form.Text>
              </Col>
              <Col md={3}>
                <Form.Label className="small mb-1">Gap between boxes (mm)</Form.Label>
                <Form.Control
                  type="number"
                  step="0.1"
                  value={dateField.box_gap ?? 0}
                  onChange={(e) => setDateBox('box_gap', Number(e.target.value))}
                />
                <Form.Text className="text-muted d-block">
                  Space between cells. Digit pitch = width + gap = {(Number(dateField.box_spacing) || 0).toFixed(1)} mm.
                </Form.Text>
              </Col>
              <Col md={3}>
                <Form.Label className="small mb-1">Box height (mm)</Form.Label>
                <Form.Control
                  type="number"
                  step="0.1"
                  value={dateField.box_height ?? 0}
                  onChange={(e) => setField('date', 'box_height', Number(e.target.value))}
                />
                <Form.Text className="text-muted d-block">Cell height — only affects the on-screen guide.</Form.Text>
              </Col>
              <Col md={3}>
                <Form.Label className="small mb-1">Group gap (mm)</Form.Label>
                <Form.Control
                  type="number"
                  step="0.1"
                  value={dateField.group_gap ?? 0}
                  onChange={(e) => setField('date', 'group_gap', Number(e.target.value))}
                />
                <Form.Text className="text-muted d-block">Extra mm after DD and after MM (advanced).</Form.Text>
              </Col>
            </Row>
          </div>

          {/* Per-field positions */}
          <div className="d-flex justify-content-between align-items-center mt-1">
            <h6 className="mb-0">Fields</h6>
            <AppButton variant="soft-secondary" size="sm" onClick={resetToStandard}>
              <IconifyIcon icon="solar:restart-broken" className="" />
              Reset to standard cheque
            </AppButton>
          </div>
          <Table size="sm" className="align-middle mb-0">
            <thead>
              <tr>
                <th>On</th>
                <th>Field</th>
                <th>X (mm)</th>
                <th>Y (mm)</th>
                <th>Font</th>
                <th>Align</th>
              </tr>
            </thead>
            <tbody>
              {FIELD_KEYS.map((k) => {
                const f = form.fields[k] || {}
                return (
                  <tr key={k} className={selectedKey === k ? 'table-active' : ''} onClick={() => setSelectedKey(k)}>
                    <td>
                      <Form.Check checked={!!f.enabled} onChange={(e) => setField(k, 'enabled', e.target.checked)} />
                    </td>
                    <td>{PRINT_FIELD_LABELS[k]}</td>
                    <td style={{ width: 90 }}>
                      <Form.Control
                        size="sm"
                        type="number"
                        step="0.5"
                        value={f.x_mm ?? 0}
                        onChange={(e) => setField(k, 'x_mm', Number(e.target.value))}
                      />
                    </td>
                    <td style={{ width: 90 }}>
                      <Form.Control
                        size="sm"
                        type="number"
                        step="0.5"
                        value={f.y_mm ?? 0}
                        onChange={(e) => setField(k, 'y_mm', Number(e.target.value))}
                      />
                    </td>
                    <td style={{ width: 80 }}>
                      <Form.Control
                        size="sm"
                        type="number"
                        value={f.font_size ?? 10}
                        onChange={(e) => setField(k, 'font_size', Number(e.target.value))}
                      />
                    </td>
                    <td style={{ width: 140 }}>
                      <UniversalSearchableDropdown
                        options={alignOptions}
                        value={f.align || 'left'}
                        onChange={(e) => setField(k, 'align', e.target.value)}
                        placeholder="Select..."
                        showIcon={false}
                        compact
                      />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        </Modal.Body>
        <Modal.Footer className="justify-content-between">
          <AppButton variant="soft-secondary" onClick={testPrint} disabled={testing || !template}>
            {testing ? (
              <Spinner animation="border" size="sm" />
            ) : (
              <>
                <IconifyIcon icon="solar:printer-2-broken" className="" />
                Test print
              </>
            )}
          </AppButton>
          <div className="d-flex gap-2">
            <AppButton variant="outline-secondary" onClick={onHide} disabled={submitting}>
              Cancel
            </AppButton>
            <AppButton variant="primary" type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Spinner animation="border" size="sm" className="" />
                  Saving…
                </>
              ) : (
                'Save Template'
              )}
            </AppButton>
          </div>
        </Modal.Footer>
      </Form>
    </Modal>
  )
}

export default ChequeTemplateModal
