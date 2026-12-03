'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Row, Col, Form, Badge, Alert } from 'react-bootstrap';
import { useForm, Controller } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFNumberInput,
  RHFTextInput,
  RHFSwitch,
  zodResolver,
  subAnchor,
  useDropdownSource,
  IconifyIcon,
} from '@/core';
import CopyButton from '@/components/ui/CopyButton';
import UniversalSearchableDropdown from '@/components/form/UniversalSearchableDropdown';

import {
  employeeIdSettingsApi,
  ID_FORMAT_CHOICES,
  PADDING_CHOICES,
  CASE_FORMAT_CHOICES,
  simulateEmployeeIdPreview,
} from '../utils/employeeIdSettingsApi';
import {
  employeeIdSettingsSchema,
  editEmployeeIdSettingsSchema,
  buildEmployeeIdSettingsPayload,
} from '../schemas/employeeIdSettingsSchema';

export default function EmployeeIdSettingsFormModal({
  show,
  onHide,
  onSubmit,
  record = null,
  isEdit = Boolean(record),
  defaultCompany = '',
  submitting = false,
  guideId,
}) {
  const [isCustomFormat, setIsCustomFormat] = useState(false);
  const schema = isEdit ? editEmployeeIdSettingsSchema : employeeIdSettingsSchema;

  const { options: companyOpts } = useDropdownSource('company', {
    utilsApi: employeeIdSettingsApi.getUtils,
    enabled: show && !isEdit,
  });

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      company: '',
      use_company_prefix: true,
      use_location_prefix: true,
      use_department_prefix: false,
      id_format: '{company_prefix}{location_prefix}{id_number}',
      id_length: 4,
      padding_type: '0',
      starting_number: 1,
      separator: '',
      case_format: 'upper',
      analyze_existing_ids: true,
      allow_duplicates: false,
      is_active: true,
    },
  });

  const { reset, watch, setValue, control, getValues } = form;
  const watchedValues = watch();

  useEffect(() => {
    if (!show) return;
    if (isEdit && record) {
      const fmt = record.id_format || '{company_prefix}{location_prefix}{id_number}';
      const isStandard = ID_FORMAT_CHOICES.some((c) => c.value === fmt);
      setIsCustomFormat(!isStandard);
      reset({
        company: record.company ? String(record.company) : '',
        use_company_prefix: record.use_company_prefix ?? true,
        use_location_prefix: record.use_location_prefix ?? true,
        use_department_prefix: record.use_department_prefix ?? false,
        id_format: fmt,
        id_length: record.id_length ?? 4,
        padding_type: record.padding_type || '0',
        starting_number: record.starting_number ?? 1,
        separator: record.separator || '',
        case_format: record.case_format || 'upper',
        analyze_existing_ids: record.analyze_existing_ids ?? true,
        allow_duplicates: record.allow_duplicates ?? false,
        is_active: record.is_active ?? true,
      });
    } else {
      setIsCustomFormat(false);
      reset({
        company: defaultCompany ? String(defaultCompany) : '',
        use_company_prefix: true,
        use_location_prefix: true,
        use_department_prefix: false,
        id_format: '{company_prefix}{location_prefix}{id_number}',
        id_length: 4,
        padding_type: '0',
        starting_number: 1,
        separator: '',
        case_format: 'upper',
        analyze_existing_ids: true,
        allow_duplicates: false,
        is_active: true,
      });
    }
  }, [show, isEdit, record, defaultCompany, reset]);

  const sampleCompanyPrefix = useMemo(() => {
    if (isEdit && record) {
      return record.company_prefix || record.company_name?.slice(0, 3) || 'CMP';
    }
    const found = (companyOpts || []).find(
      (o) => String(o.value) === String(watchedValues.company)
    );
    const raw = found?.raw;
    return raw?.employee_id_prefix || raw?.name?.slice(0, 3) || 'CMP';
  }, [isEdit, record, companyOpts, watchedValues.company]);

  const livePreview = useMemo(
    () =>
      simulateEmployeeIdPreview(watchedValues, {
        companyPrefix: sampleCompanyPrefix,
        locationPrefix: 'LOC',
        departmentPrefix: 'DEP',
      }),
    [watchedValues, sampleCompanyPrefix]
  );

  const validationWarnings = useMemo(() => {
    const warnings = [];
    const format = watchedValues.id_format || '';
    if (!format.includes('{id_number}')) {
      warnings.push("Format template must contain '{id_number}'.");
    }
    if (format.includes('{company_prefix}') && !watchedValues.use_company_prefix) {
      warnings.push("Format template includes '{company_prefix}' but 'Use Company Prefix' is disabled.");
    }
    if (format.includes('{location_prefix}') && !watchedValues.use_location_prefix) {
      warnings.push("Format template includes '{location_prefix}' but 'Use Location Prefix' is disabled.");
    }
    if (format.includes('{department_prefix}') && !watchedValues.use_department_prefix) {
      warnings.push(
        "Format template includes '{department_prefix}' but 'Use Department Prefix' is disabled."
      );
    }
    return warnings;
  }, [watchedValues]);

  const formatDropdownOptions = useMemo(
    () => [
      ...ID_FORMAT_CHOICES.map((opt) => ({
        value: opt.value,
        label: `${opt.label} (${opt.value})`,
      })),
      { value: 'CUSTOM', label: 'Custom Format Template...' },
    ],
    []
  );

  const syncStandardFormat = (overrides = {}) => {
    if (isCustomFormat) return;
    const curr = { ...getValues(), ...overrides };
    const parts = [];
    if (curr.use_company_prefix) parts.push('{company_prefix}');
    if (curr.use_location_prefix) parts.push('{location_prefix}');
    if (curr.use_department_prefix) parts.push('{department_prefix}');
    parts.push('{id_number}');
    setValue('id_format', parts.join(curr.separator || ''), { shouldValidate: true });
  };

  const handleValidSubmit = (values) => {
    const payload = buildEmployeeIdSettingsPayload(values, { isEdit });
    onSubmit(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={
        isEdit
          ? `Edit ID Settings (${record?.company_name || ''})`
          : 'Create Employee ID Settings'
      }
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Settings'}
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={12} {...subAnchor(guideId, 'field.company')}>
          <Row>
            <RHFCompanyField
              name="company"
              label="Company"
              utilsApi={employeeIdSettingsApi.getUtils}
              isEdit={isEdit}
              record={record}
              required
              colProps={{ md: 12 }}
            />
          </Row>
        </Col>

        {/* Interactive Live Preview Banner */}
        <Col md={12} {...subAnchor(guideId, 'field.preview')}>
          <div
            className="p-3 rounded-3 border"
            style={{
              background:
                'linear-gradient(135deg, rgba(var(--bs-primary-rgb), 0.04), rgba(var(--bs-info-rgb), 0.08))',
              borderColor: 'var(--bs-border-color)',
            }}
          >
            <div className="d-flex align-items-center justify-content-between mb-2">
              <div className="d-flex align-items-center gap-2 text-primary fw-semibold fs-12 text-uppercase tracking-wider">
                <IconifyIcon icon="solar:magic-stick-3-bold-duotone" className="fs-16" />
                Interactive Live Sample Preview
              </div>
              <Badge bg="primary" className="font-monospace fs-11 px-2 py-1">
                Live Simulation
              </Badge>
            </div>

            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 p-3 rounded-3 bg-body border shadow-sm">
              <div className="d-flex align-items-center gap-2">
                <span className="text-muted fs-12 fw-medium">Generated Format:</span>
                <span className="fs-16 fw-bold font-monospace text-primary tracking-wide">
                  {livePreview || '—'}
                </span>
              </div>
              <CopyButton text={livePreview} label="Sample ID" />
            </div>

            <div className="d-flex flex-wrap gap-2 mt-2 pt-2 border-top fs-11 text-muted">
              <span className="fw-medium">Segments:</span>
              {watchedValues.use_company_prefix && (
                <span className="badge bg-primary-subtle text-primary border border-primary-subtle font-monospace px-2 py-1">
                  Company: {sampleCompanyPrefix}
                </span>
              )}
              {watchedValues.use_location_prefix && (
                <span className="badge bg-info-subtle text-info border border-info-subtle font-monospace px-2 py-1">
                  Location: LOC
                </span>
              )}
              {watchedValues.use_department_prefix && (
                <span className="badge bg-warning-subtle text-warning border border-warning-subtle font-monospace px-2 py-1">
                  Dept: DEP
                </span>
              )}
              <span className="badge bg-secondary-subtle text-secondary border border-secondary-subtle font-monospace px-2 py-1">
                Number:{' '}
                {watchedValues.padding_type === '0'
                  ? String(watchedValues.starting_number || 1).padStart(
                      Number(watchedValues.id_length || 4),
                      '0'
                    )
                  : watchedValues.starting_number}
              </span>
            </div>
          </div>
        </Col>

        {validationWarnings.length > 0 && (
          <Col md={12}>
            <Alert variant="warning" className="p-3 mb-0 fs-12 rounded-3">
              <div className="fw-semibold mb-1 d-flex align-items-center gap-1">
                <IconifyIcon icon="solar:danger-triangle-bold" className="fs-14" />
                Configuration Notice
              </div>
              <ul className="mb-0 ps-3">
                {validationWarnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </Alert>
          </Col>
        )}

        {/* Prefix Segments */}
        <Col md={12} {...subAnchor(guideId, 'field.prefixes')}>
          <Form.Label className="fs-13 fw-semibold text-body-emphasis mb-1">
            Prefix Segments to Include
          </Form.Label>
          <div className="d-flex flex-wrap gap-4 p-3 rounded-3 bg-body-tertiary border">
            <Controller
              name="use_company_prefix"
              control={control}
              render={({ field }) => (
                <Form.Check
                  type="checkbox"
                  id={`${guideId || 'id-settings'}-use-company`}
                  label="Use Company Prefix"
                  checked={Boolean(field.value)}
                  onChange={(e) => {
                    field.onChange(e.target.checked);
                    syncStandardFormat({ use_company_prefix: e.target.checked });
                  }}
                  className="fs-13 fw-medium"
                />
              )}
            />
            <Controller
              name="use_location_prefix"
              control={control}
              render={({ field }) => (
                <Form.Check
                  type="checkbox"
                  id={`${guideId || 'id-settings'}-use-location`}
                  label="Use Location Prefix"
                  checked={Boolean(field.value)}
                  onChange={(e) => {
                    field.onChange(e.target.checked);
                    syncStandardFormat({ use_location_prefix: e.target.checked });
                  }}
                  className="fs-13 fw-medium"
                />
              )}
            />
            <Controller
              name="use_department_prefix"
              control={control}
              render={({ field }) => (
                <Form.Check
                  type="checkbox"
                  id={`${guideId || 'id-settings'}-use-department`}
                  label="Use Department Prefix"
                  checked={Boolean(field.value)}
                  onChange={(e) => {
                    field.onChange(e.target.checked);
                    syncStandardFormat({ use_department_prefix: e.target.checked });
                  }}
                  className="fs-13 fw-medium"
                />
              )}
            />
          </div>
        </Col>

        {/* ID Format Template */}
        <Col md={12} {...subAnchor(guideId, 'field.id_format')}>
          <Controller
            name="id_format"
            control={control}
            render={({ field, fieldState }) => (
              <>
                <UniversalSearchableDropdown
                  label="ID Format Template"
                  required={true}
                  options={formatDropdownOptions}
                  value={isCustomFormat ? 'CUSTOM' : field.value}
                  onChange={(e) => {
                    const val = e?.target ? e.target.value : e;
                    if (!val) return;
                    if (val === 'CUSTOM') {
                      setIsCustomFormat(true);
                    } else {
                      setIsCustomFormat(false);
                      field.onChange(val);
                      setValue('use_company_prefix', val.includes('{company_prefix}'));
                      setValue('use_location_prefix', val.includes('{location_prefix}'));
                      setValue('use_department_prefix', val.includes('{department_prefix}'));
                    }
                  }}
                  placeholder="Select ID Format Template..."
                  showIcon={false}
                  isClearable={false}
                  isInvalid={Boolean(fieldState.error)}
                />
                {isCustomFormat && (
                  <Form.Control
                    type="text"
                    value={field.value || ''}
                    onChange={(e) => field.onChange(e.target.value)}
                    placeholder="e.g. {company_prefix}_{location_prefix}_{id_number}"
                    className="font-monospace fs-13 mt-2"
                    isInvalid={Boolean(fieldState.error)}
                  />
                )}
                {fieldState.error?.message && (
                  <div className="text-danger fs-11 mt-1">{fieldState.error.message}</div>
                )}
                <Form.Text className="text-muted fs-11 mt-1 d-block">
                  Available tags: <code className="text-primary">{'{company_prefix}'}</code>,{' '}
                  <code className="text-primary">{'{location_prefix}'}</code>,{' '}
                  <code className="text-primary">{'{department_prefix}'}</code>,{' '}
                  <code className="text-danger">{'{id_number}'}</code>
                </Form.Text>
              </>
            )}
          />
        </Col>

        <Col md={6} sm={6} {...subAnchor(guideId, 'field.id_length')}>
          <RHFNumberInput
            name="id_length"
            label="Numeric Length (1 - 10)"
            min={1}
            max={10}
            step={1}
            integerOnly
            helperText="Zero padding target digits count (e.g. 4 -> 0001)"
          />
        </Col>

        <Col md={6} sm={6} {...subAnchor(guideId, 'field.padding_type')}>
          <RHFDropdown
            name="padding_type"
            label="Padding Style"
            options={PADDING_CHOICES}
            isClearable={false}
          />
        </Col>

        <Col md={4} sm={6} {...subAnchor(guideId, 'field.starting_number')}>
          <RHFNumberInput
            name="starting_number"
            label="Starting Sequence Number"
            min={1}
            step={1}
            integerOnly
            className="font-monospace"
          />
        </Col>

        <Col md={4} sm={6} {...subAnchor(guideId, 'field.separator')}>
          <RHFTextInput
            name="separator"
            label="Separator (Optional)"
            maxLength={5}
            placeholder="e.g. - or _ or empty"
            className="font-monospace"
            onChange={(val) => syncStandardFormat({ separator: val })}
          />
        </Col>

        <Col md={4} sm={12} {...subAnchor(guideId, 'field.case_format')}>
          <RHFDropdown
            name="case_format"
            label="Prefix Case Format"
            options={CASE_FORMAT_CHOICES}
            isClearable={false}
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.toggles')}>
          <div className="d-flex flex-wrap gap-4 p-3 rounded-3 bg-body-tertiary border">
            <RHFSwitch
              name="analyze_existing_ids"
              label="Auto-Analyze Existing IDs"
              helperText="Avoid conflicts with legacy IDs"
              inline
            />
            <RHFSwitch
              name="allow_duplicates"
              label="Allow Duplicates"
              helperText="Disable strict uniqueness check"
              inline
            />
            <RHFSwitch
              name="is_active"
              label="Active Setting"
              helperText="Enable ID generation for this company"
              inline
            />
          </div>
        </Col>
      </Row>
    </CrudModal>
  );
}
