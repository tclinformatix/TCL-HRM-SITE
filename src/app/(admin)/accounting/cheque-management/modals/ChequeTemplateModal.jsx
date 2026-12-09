'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Col, Form, Row, Spinner, Table } from 'react-bootstrap';
import {
  AppButton,
  CrudModal,
  IconifyIcon,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFSwitch,
  RHFTextInput,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  zodResolver,
} from '@/core';
import ChequePreview from '../components/ChequePreview';
import {
  PRINT_FIELD_LABELS,
  chequePrintApi,
  openPdfBlob,
} from '../utils/chequePrintApi';
import { chequeApi } from '../utils/chequeApi';
import { toArray } from '../utils/helper';

const FIELD_KEYS = Object.keys(PRINT_FIELD_LABELS);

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
  payee_name: { x_mm: 32, y_mm: 36, font_size: 11, align: 'left', enabled: true },
  amount_words_line1: { x_mm: 38, y_mm: 46, font_size: 10, align: 'left', enabled: true },
  amount_words_line2: { x_mm: 16, y_mm: 54, font_size: 10, align: 'left', enabled: true },
  amount_figures: { x_mm: 133, y_mm: 49, font_size: 12, align: 'left', enabled: true },
  ac_payee_crossing: { x_mm: 18, y_mm: 14, font_size: 8, align: 'left', enabled: true },
  signatory: { x_mm: 150, y_mm: 72, font_size: 9, align: 'left', enabled: false },
  memo: { x_mm: 18, y_mm: 64, font_size: 8, align: 'left', enabled: false },
};

const STANDARD_GUIDES = [
  { type: 'rect', x: 127.5, y: 39.5, w: 57.5, h: 14 },
  { type: 'line', x: 16, y: 37, len: 92.5 },
  { type: 'line', x: 16, y: 46, len: 119.5 },
  { type: 'line', x: 16, y: 55, len: 119.5 },
];

const SAMPLE = {
  date: '01012026',
  payee_name: 'SAMPLE PAYEE NAME',
  amount_words_line1: 'Taka One Lakh Twenty Three Thousand Four Hundred',
  amount_words_line2: 'Fifty Six Only',
  amount_figures: '**123,456.00**',
  ac_payee_crossing: 'A/C PAYEE ONLY',
  signatory: 'Authorised Signatory',
  memo: 'Sample memo',
};

const ALIGN_OPTIONS = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
];

const numField = (fallback) =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => {
      if (v === '' || v == null) return fallback;
      const n = Number(v);
      return Number.isNaN(n) ? fallback : n;
    });

export const chequeTemplateSchema = z.object({
  name: z.string().trim().min(1, 'Template name is required.'),
  bank: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v).trim())),
  page_width_mm: numField(191).refine((v) => v > 0, 'Page width must be positive.'),
  page_height_mm: numField(90.5).refine((v) => v > 0, 'Page height must be positive.'),
  calibration_offset_x: numField(0),
  calibration_offset_y: numField(0),
  crossing_text: z.string().optional().default('A/C PAYEE ONLY'),
  is_default: z.boolean().optional().default(false),
  is_active: z.boolean().optional().default(true),
});

const EMPTY_META = {
  name: '',
  bank: '',
  page_width_mm: 191,
  page_height_mm: 90.5,
  calibration_offset_x: 0,
  calibration_offset_y: 0,
  crossing_text: 'A/C PAYEE ONLY',
  is_default: false,
  is_active: true,
};

/** Interactive drag-and-drop Cheque Print Template Calibrator (Arch H interior: CrudModal + RHF + Zod + TanStack Query). */
export default function ChequeTemplateModal({
  show,
  template,
  companyId,
  onHide,
  onSaved,
  showAlert,
}) {
  const [fields, setFields] = useState(() => structuredClone(DEFAULT_FIELDS));
  const [selectedKey, setSelectedKey] = useState('date');
  const [testing, setTesting] = useState(false);

  const form = useForm({
    resolver: zodResolver(chequeTemplateSchema),
    defaultValues: EMPTY_META,
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    formState: { isSubmitting },
  } = form;

  const pageWidth = useWatch({ control, name: 'page_width_mm' }) ?? 191;
  const pageHeight = useWatch({ control, name: 'page_height_mm' }) ?? 90.5;
  const offsetX = useWatch({ control, name: 'calibration_offset_x' }) ?? 0;
  const offsetY = useWatch({ control, name: 'calibration_offset_y' }) ?? 0;
  const crossingText = useWatch({ control, name: 'crossing_text' }) ?? 'A/C PAYEE ONLY';

  const { data: banks = [] } = useQuery({
    queryKey: ['cheque-template-banks', companyId],
    queryFn: async () => {
      const res = await chequeApi.lookups.banks(companyId);
      return toArray(res?.banks ?? res?.results ?? res?.data ?? res);
    },
    enabled: Boolean(show && companyId),
    staleTime: 60_000,
  });

  const bankOptions = useMemo(
    () => [
      { value: '', label: 'Company-wide' },
      ...(banks || []).map((b) => ({ value: String(b.id), label: b.name })),
    ],
    [banks]
  );

  const initKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initKeyRef.current = null;
      return;
    }
    const key = template?.id ? `edit:${template.id}:${template.updated_at || ''}` : 'create';
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;

    if (template) {
      reset({
        name: template.name || '',
        bank: template.bank ? String(template.bank) : '',
        page_width_mm: Number(template.page_width_mm) || 191,
        page_height_mm: Number(template.page_height_mm) || 90.5,
        calibration_offset_x: Number(template.calibration_offset_x) || 0,
        calibration_offset_y: Number(template.calibration_offset_y) || 0,
        crossing_text: template.crossing_text || 'A/C PAYEE ONLY',
        is_default: Boolean(template.is_default),
        is_active: template.is_active !== false,
      });
      setFields({ ...structuredClone(DEFAULT_FIELDS), ...(template.fields || {}) });
    } else {
      reset(EMPTY_META);
      setFields(structuredClone(DEFAULT_FIELDS));
    }
  }, [show, template, reset]);

  const setField = (key, attr, value) =>
    setFields((prev) => ({
      ...prev,
      [key]: { ...prev[key], [attr]: value },
    }));

  const onDrag = (key, x_mm, y_mm) =>
    setFields((prev) => ({
      ...prev,
      [key]: { ...prev[key], x_mm, y_mm },
    }));

  const setDateBox = (attr, value) =>
    setFields((prev) => {
      const d = { ...prev.date, [attr]: value };
      d.box_spacing = (Number(d.box_width) || 0) + (Number(d.box_gap) || 0);
      return { ...prev, date: d };
    });

  const resetToStandard = () => {
    setValue('page_width_mm', 191);
    setValue('page_height_mm', 90.5);
    setFields(structuredClone(DEFAULT_FIELDS));
  };

  const dateField = fields.date || {};

  const previewFields = useMemo(() => {
    const ox = Number(offsetX) || 0;
    const oy = Number(offsetY) || 0;
    return FIELD_KEYS.filter((k) => fields[k]?.enabled).map((k) => {
      const f = fields[k];
      const isDateBoxes = k === 'date' && Number(f.box_spacing) > 0;
      return {
        key: k,
        x_mm: (f.x_mm || 0) + ox,
        y_mm: (f.y_mm || 0) + oy,
        font_size: f.font_size || 10,
        align: f.align || 'left',
        text: k === 'ac_payee_crossing' ? crossingText : SAMPLE[k],
        box_spacing: isDateBoxes ? Number(f.box_spacing) : 0,
        group_gap: isDateBoxes ? Number(f.group_gap || 0) : 0,
      };
    });
  }, [fields, offsetX, offsetY, crossingText]);

  const guides = useMemo(() => {
    const ox = Number(offsetX) || 0;
    const oy = Number(offsetY) || 0;
    const d = fields.date || {};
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
        : [];
    return [
      ...STANDARD_GUIDES.map((g) => ({ ...g, x: g.x + ox, y: g.y + oy })),
      ...cells,
    ];
  }, [fields, offsetX, offsetY]);

  const onValidSubmit = async (data) => {
    const payload = {
      ...data,
      bank: data.bank || null,
      fields,
    };
    try {
      if (template) {
        await chequePrintApi.templates.update(template.id, payload, companyId);
      } else {
        await chequePrintApi.templates.create(payload, companyId);
      }
      const msg = `Template ${template ? 'updated' : 'created'}`;
      if (showAlert) showAlert(msg, 'success');
      else showToast(msg, 'success');
      onSaved?.();
    } catch (err) {
      handleFormError(err, form, { fallback: 'An error occurred' });
    }
  };

  const testPrint = async () => {
    if (!template) {
      showToast('Save the template first, then run a test print.', 'danger');
      return;
    }
    try {
      setTesting(true);
      const blob = await chequePrintApi.templates.testPrint(template.id, companyId);
      openPdfBlob(blob);
    } catch (err) {
      showToast(err?.message || 'An error occurred', 'danger');
    } finally {
      setTesting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="xl"
      form={form}
      onSubmit={onValidSubmit}
      submitting={isSubmitting}
      submitLabel={isSubmitting ? 'Saving…' : 'Save Template'}
      bodyStyle={{ maxHeight: '68vh', overflowY: 'auto' }}
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon icon="solar:ruler-pen-broken" />
          {template ? 'Edit' : 'New'} Print Template
        </span>
      }
      extraFooterContent={
        <AppButton
          variant="soft-secondary"
          type="button"
          onClick={testPrint}
          disabled={testing || !template}
        >
          {testing ? (
            <Spinner animation="border" size="sm" />
          ) : (
            <>
              <IconifyIcon icon="solar:printer-2-broken" className="me-1" />
              Test print
            </>
          )}
        </AppButton>
      }
    >
      <div className="text-muted small mb-1">
        Drag a field to position it on the cheque. Pre-printed parts (bank name, account no, MICR)
        come from the paper — you only place the variable fields.
      </div>
      <div
        className="d-flex justify-content-start bg-light-subtle p-2 rounded mb-3"
        style={{ overflow: 'auto', maxHeight: 260 }}
      >
        <ChequePreview
          page={{
            page_width_mm: Number(pageWidth) || 191,
            page_height_mm: Number(pageHeight) || 90.5,
          }}
          fields={previewFields}
          guides={guides}
          onDrag={onDrag}
          selectedKey={selectedKey}
          onSelect={setSelectedKey}
        />
      </div>

      {/* Template settings */}
      <Row className="g-2 mb-2">
        <Col md={5}>
          <RHFTextInput
            name="name"
            label="Name"
            required
            placeholder="e.g., Trust Bank Limited standard cheque"
          />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="bank"
            label="Bank (optional)"
            options={bankOptions}
            placeholder="Company-wide"
            showIcon={false}
          />
        </Col>
        <Col md={3} className="d-flex align-items-end gap-3 pb-1">
          <RHFSwitch name="is_default" label="Default" />
          <RHFSwitch name="is_active" label="Active" />
        </Col>

        <Col md={3}>
          <RHFNumberInput name="page_width_mm" label="Page width (mm)" step="0.5" />
        </Col>
        <Col md={3}>
          <RHFNumberInput name="page_height_mm" label="Page height (mm)" step="0.5" />
        </Col>
        <Col md={3}>
          <RHFNumberInput name="calibration_offset_x" label="Calibrate X (mm)" step="0.5" />
        </Col>
        <Col md={3}>
          <RHFNumberInput name="calibration_offset_y" label="Calibrate Y (mm)" step="0.5" />
        </Col>

        <Col md={6}>
          <RHFTextInput name="crossing_text" label="Crossing text" />
        </Col>
      </Row>

      {/* Boxed-date controls (DD MM YYYY cells) */}
      <div className="border rounded p-2 mb-3 bg-light-subtle">
        <div className="fw-semibold small mb-2">
          <IconifyIcon icon="solar:calendar-broken" className="me-1" />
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
            <Form.Text className="text-muted d-block">
              Width of one printed cell. Set 0 to print the date as one plain string.
            </Form.Text>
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
              Space between cells. Digit pitch = width + gap ={' '}
              {(Number(dateField.box_spacing) || 0).toFixed(1)} mm.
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
            <Form.Text className="text-muted d-block">
              Cell height — only affects the on-screen guide.
            </Form.Text>
          </Col>
          <Col md={3}>
            <Form.Label className="small mb-1">Group gap (mm)</Form.Label>
            <Form.Control
              type="number"
              step="0.1"
              value={dateField.group_gap ?? 0}
              onChange={(e) => setField('date', 'group_gap', Number(e.target.value))}
            />
            <Form.Text className="text-muted d-block">
              Extra mm after DD and after MM (advanced).
            </Form.Text>
          </Col>
        </Row>
      </div>

      {/* Per-field positions */}
      <div className="d-flex justify-content-between align-items-center mt-1">
        <h6 className="mb-0">Fields</h6>
        <AppButton variant="soft-secondary" size="sm" type="button" onClick={resetToStandard}>
          <IconifyIcon icon="solar:restart-broken" className="me-1" />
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
            const f = fields[k] || {};
            return (
              <tr
                key={k}
                className={selectedKey === k ? 'table-active' : ''}
                onClick={() => setSelectedKey(k)}
              >
                <td>
                  <Form.Check
                    checked={Boolean(f.enabled)}
                    onChange={(e) => setField(k, 'enabled', e.target.checked)}
                  />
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
                    options={ALIGN_OPTIONS}
                    value={f.align || 'left'}
                    onChange={(e) => setField(k, 'align', readEventValue(e))}
                    placeholder="Select..."
                    showIcon={false}
                    compact
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </Table>
    </CrudModal>
  );
}
