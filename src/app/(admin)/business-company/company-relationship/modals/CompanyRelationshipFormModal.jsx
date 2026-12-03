'use client';

import React, { useEffect, useMemo } from 'react';
import { Row, Col, Badge, Alert } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFDropdown,
  RHFNumberInput,
  RHFDatePicker,
  RHFTextarea,
  zodResolver,
  subAnchor,
  useDropdownSource,
  IconifyIcon,
} from '@/core';

import {
  companyRelationshipApi,
  RELATIONSHIP_TYPES,
  getRelationshipTypeConfig,
} from '../utils/companyRelationshipApi';
import {
  companyRelationshipSchema,
  editCompanyRelationshipSchema,
  buildRelationshipPayload,
} from '../schemas/relationshipSchema';

const TYPE_OPTIONS = RELATIONSHIP_TYPES.map((t) => ({
  value: t.value,
  label: t.label,
}));

export default function CompanyRelationshipFormModal({
  show,
  onHide,
  onSubmit,
  record = null,
  isEdit = Boolean(record),
  defaultCompany = '',
  submitting = false,
  guideId,
}) {
  const schema = isEdit ? editCompanyRelationshipSchema : companyRelationshipSchema;

  const { options: companyOpts } = useDropdownSource('company', {
    utilsApi: companyRelationshipApi.getUtils,
    enabled: show && !isEdit,
  });

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      from_company: '',
      to_company: '',
      relationship_type: 'SUBSIDIARY',
      ownership_percentage: '',
      start_date: '',
      end_date: '',
      description: '',
    },
  });

  const { reset, watch } = form;
  const watchedFrom = watch('from_company');
  const watchedTo = watch('to_company');
  const watchedType = watch('relationship_type');
  const watchedOwnership = watch('ownership_percentage');
  const watchedStart = watch('start_date');
  const watchedEnd = watch('end_date');

  useEffect(() => {
    if (!show) return;
    if (isEdit && record) {
      reset({
        from_company: record.from_company ? String(record.from_company) : '',
        to_company: record.to_company ? String(record.to_company) : '',
        relationship_type: record.relationship_type || 'SUBSIDIARY',
        ownership_percentage:
          record.ownership_percentage !== null && record.ownership_percentage !== undefined
            ? String(record.ownership_percentage)
            : '',
        start_date: record.start_date || '',
        end_date: record.end_date || '',
        description: record.description || '',
      });
    } else {
      const initialFrom = defaultCompany
        ? String(defaultCompany)
        : companyOpts?.[0]?.value
        ? String(companyOpts[0].value)
        : '';
      reset({
        from_company: initialFrom,
        to_company: '',
        relationship_type: 'SUBSIDIARY',
        ownership_percentage: '',
        start_date: '',
        end_date: '',
        description: '',
      });
    }
  }, [show, isEdit, record, defaultCompany, companyOpts, reset]);

  const fromLabel = useMemo(() => {
    if (isEdit && record) return record.from_company_name || 'Source Company';
    const match = (companyOpts || []).find((c) => String(c.value) === String(watchedFrom));
    return match?.label || 'Select Source Company';
  }, [isEdit, record, companyOpts, watchedFrom]);

  const toLabel = useMemo(() => {
    if (isEdit && record) return record.to_company_name || 'Target Company';
    const match = (companyOpts || []).find((c) => String(c.value) === String(watchedTo));
    return match?.label || 'Select Target Company';
  }, [isEdit, record, companyOpts, watchedTo]);

  const relConfig = useMemo(() => getRelationshipTypeConfig(watchedType), [watchedType]);

  const validationWarnings = useMemo(() => {
    const warnings = [];
    if (!isEdit && watchedFrom && watchedTo && String(watchedFrom) === String(watchedTo)) {
      warnings.push(
        'A company cannot establish a relationship with itself. Please choose a different target company.'
      );
    }
    if (watchedStart && watchedEnd && watchedStart > watchedEnd) {
      warnings.push('End Date cannot be earlier than Start Date.');
    }
    if (watchedOwnership !== '' && watchedOwnership !== null && watchedOwnership !== undefined) {
      const pct = Number(watchedOwnership);
      if (Number.isNaN(pct) || pct < 0 || pct > 100) {
        warnings.push('Ownership percentage must be between 0.00% and 100.00%.');
      }
    }
    return warnings;
  }, [isEdit, watchedFrom, watchedTo, watchedStart, watchedEnd, watchedOwnership]);

  const handleValidSubmit = (values) => {
    const payload = buildRelationshipPayload(values, { isEdit });
    onSubmit(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Company Relationship' : 'Create Company Relationship'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Relationship'}
      guideId={guideId}
    >
      <Row className="g-3">
        {/* Visual Connection Flow Banner */}
        <Col md={12} {...subAnchor(guideId, 'field.preview')}>
          <div
            className="p-3.5 rounded-3 border"
            style={{
              background:
                'linear-gradient(135deg, rgba(var(--bs-primary-rgb), 0.04), rgba(var(--bs-info-rgb), 0.08))',
              borderColor: 'var(--bs-border-color)',
            }}
          >
            <div className="d-flex align-items-center justify-content-between mb-2.5">
              <div className="d-flex align-items-center gap-1.5 text-primary fw-semibold fs-12 text-uppercase tracking-wider">
                <IconifyIcon icon="solar:link-broken" className="fs-16" />
                Corporate Connection Visualizer
              </div>
              <Badge bg="primary-subtle" className="text-primary font-monospace fs-11 px-2 py-0.5">
                {isEdit ? 'Editing Relationship' : 'Live Map'}
              </Badge>
            </div>

            <div className="d-flex flex-wrap align-items-center justify-content-center gap-3 p-3 rounded-3 bg-body border shadow-sm">
              <div className="text-center px-2">
                <span className="text-muted fs-11 d-block">Source Company</span>
                <span className="fw-bold fs-14 text-body-emphasis">{fromLabel}</span>
              </div>

              <div className="d-flex align-items-center gap-1.5 text-primary">
                <IconifyIcon icon="solar:arrow-right-linear" className="fs-18" />
                <Badge
                  bg={`${relConfig.variant}-subtle`}
                  className={`text-${relConfig.variant} border border-${relConfig.variant}-subtle fs-12 px-2.5 py-1`}
                >
                  {relConfig.label}
                </Badge>
                <IconifyIcon icon="solar:arrow-right-linear" className="fs-18" />
              </div>

              <div className="text-center px-2">
                <span className="text-muted fs-11 d-block">Target Company</span>
                <span className="fw-bold fs-14 text-body-emphasis">{toLabel}</span>
              </div>
            </div>

            {watchedOwnership !== '' && watchedOwnership !== null && watchedOwnership !== undefined && (
              <div className="d-flex justify-content-center mt-2.5 pt-2 border-top">
                <span className="badge bg-primary-subtle text-primary border border-primary-subtle font-monospace px-2.5 py-1 fs-11">
                  Ownership Stake: {Number(watchedOwnership || 0).toFixed(2)}%
                </span>
              </div>
            )}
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

        {!isEdit && (
          <>
            <Col md={6} sm={12} {...subAnchor(guideId, 'field.from_company')}>
              <RHFDropdown
                name="from_company"
                label="From Company (Source)"
                options={companyOpts}
                placeholder="Select Source Company"
                required
              />
            </Col>

            <Col md={6} sm={12} {...subAnchor(guideId, 'field.to_company')}>
              <RHFDropdown
                name="to_company"
                label="To Company (Target)"
                options={companyOpts}
                placeholder="Select Target Company"
                required
              />
            </Col>
          </>
        )}

        <Col md={6} sm={12} {...subAnchor(guideId, 'field.relationship_type')}>
          <RHFDropdown
            name="relationship_type"
            label="Relationship Type"
            options={TYPE_OPTIONS}
            placeholder="Select Relationship Type..."
            required
          />
        </Col>

        <Col md={6} sm={12} {...subAnchor(guideId, 'field.ownership_percentage')}>
          <RHFNumberInput
            name="ownership_percentage"
            label="Ownership Percentage (%) (Optional)"
            min={0}
            max={100}
            step={0.01}
            placeholder="e.g. 51.00 or 100.00"
            className="font-monospace"
            helperText="Decimal equity share between 0.00 and 100.00%"
          />
        </Col>

        <Col md={6} sm={6} {...subAnchor(guideId, 'field.start_date')}>
          <RHFDatePicker
            name="start_date"
            label="Effective Start Date (Optional)"
            max={watchedEnd || undefined}
          />
        </Col>

        <Col md={6} sm={6} {...subAnchor(guideId, 'field.end_date')}>
          <RHFDatePicker
            name="end_date"
            label="Effective End Date (Optional)"
            min={watchedStart || undefined}
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.description')}>
          <RHFTextarea
            name="description"
            label="Description / Agreement Terms (Optional)"
            rows={3}
            placeholder="Describe ownership terms, agreement details, contractual scope, or special notes..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
