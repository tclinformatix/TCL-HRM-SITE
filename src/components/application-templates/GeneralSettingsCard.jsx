'use client';

import React, { useEffect, useMemo } from 'react';
import { Card, CardBody, Col, Row } from 'react-bootstrap';
import { FormProvider, useForm, useWatch } from 'react-hook-form';
import { useMutation } from '@tanstack/react-query';
import { AppButton, IconifyIcon, RHFSearchableDropdown, RHFSwitch, showToast } from '@/core';
import applicationTemplateApi from '@/utils/applicationTemplateApi';

/**
 * GeneralSettingsCard — the document rules for one module, for one company.
 *
 * Deliberately says nothing about approvals. Who signs a loan or an advance is
 * owned by the signatory engine and configured there.
 *
 * An unconfigured company gets the model defaults back from the read endpoint,
 * so the card never has a meaningless empty state — what it shows is what the
 * system is already doing.
 */

const SHARED_FIELDS = [
  {
    key: 'enforce_default_template',
    label: 'Enforce the default application template',
    help: 'On, every download uses the default template. Off, whoever downloads may pick any active template.',
    icon: 'solar:document-add-broken',
  },
];

/** A field is a switch unless its config says `type: 'select'`. */
const isSelect = (field) => field.type === 'select';

const readField = (field, source) =>
  isSelect(field) ? source?.[field.key] || field.defaultValue : Boolean(source?.[field.key]);

const readFields = (fields, source) =>
  Object.fromEntries(fields.map((field) => [field.key, readField(field, source)]));

const GeneralSettingsCard = ({ moduleConfig, companyId, settings, canUpdate, onSaved }) => {
  // Module-specific switches come from the config rather than from a branch on
  // the module string, so Salary Advance is untouched by anything Loan adds.
  const fields = useMemo(
    () => [...SHARED_FIELDS, ...(moduleConfig.extraFields || [])],
    [moduleConfig.extraFields]
  );

  const defaultValues = useMemo(() => readFields(fields, settings), [fields, settings]);

  const form = useForm({ defaultValues });
  const { reset, control, handleSubmit } = form;
  const watchedValues = useWatch({ control });

  useEffect(() => {
    if (!settings) return;
    reset(readFields(fields, settings));
  }, [settings, fields, reset]);

  const dirty = Boolean(
    settings &&
      fields.some(
        (field) => readField(field, settings) !== readField(field, watchedValues)
      )
  );

  const saveMutation = useMutation({
    mutationFn: (values) =>
      applicationTemplateApi.saveSettings(moduleConfig.module, settings, {
        company: companyId,
        ...values,
      }),
    onSuccess: (saved) => {
      showToast(
        saved?.detail || saved?.message || `${moduleConfig.noun} settings saved.`,
        'success'
      );
      onSaved?.(saved);
    },
    onError: (err) => {
      showToast(err?.message || 'Failed to save the settings.', 'danger');
    },
  });

  const onSubmit = (values) => {
    saveMutation.mutate(readFields(fields, values));
  };

  return (
    <Card className="border-0 shadow-none mb-0 bg-transparent">
      <CardBody className="p-0 p-sm-1">
        <FormProvider {...form}>
          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 gap-sm-3 mb-3">
              <div className="min-w-0 flex-grow-1" style={{ flexBasis: '220px' }}>
                <h6 className="fw-bold mb-1">Application Document Rules</h6>
                <p className="text-muted fs-12 mb-0">
                  How a {moduleConfig.noun.toLowerCase()} application prints for this company.
                  Approval routing is configured in the signatory engine, not here.
                </p>
              </div>
              {canUpdate && (
                <AppButton
                  type="submit"
                  variant="primary"
                  icon="solar:diskette-broken"
                  className="flex-shrink-0"
                  loading={saveMutation.isPending}
                  disabled={!dirty || saveMutation.isPending}
                >
                  Save Changes
                </AppButton>
              )}
            </div>

            {settings && !settings.configured && (
              <div className="bg-body-tertiary text-body border rounded-2 py-2 px-3 fs-12 d-flex align-items-start gap-2 mb-3">
                <IconifyIcon icon="solar:info-circle-broken" className="fs-16 text-primary flex-shrink-0 mt-1" />
                <span>
                  This company has never been configured — the values below are the defaults already
                  in effect. Saving records them explicitly.
                </span>
              </div>
            )}

            <Row className="g-3">
              {fields
                .filter((field) => !field.dependsOn || Boolean(watchedValues?.[field.dependsOn]))
                .map((field) => (
                  <Col md={6} xl={4} key={field.key}>
                    <div className="border rounded h-100 p-3">
                      <div className="d-flex align-items-start justify-content-between gap-2">
                        <span
                          className="d-inline-flex align-items-center justify-content-center rounded flex-shrink-0"
                          style={{
                            width: '34px',
                            height: '34px',
                            background: 'rgba(96,75,235,0.10)',
                            color: 'var(--bs-primary, #604beb)',
                          }}
                        >
                          <IconifyIcon icon={field.icon} className="fs-18" />
                        </span>
                        {!isSelect(field) && (
                          <RHFSwitch
                            name={field.key}
                            id={`setting-${field.key}`}
                            className="mb-0"
                            disabled={!canUpdate || saveMutation.isPending}
                          />
                        )}
                      </div>
                      <div className="fw-semibold fs-13 mt-2">{field.label}</div>
                      <div className="text-muted fs-12">{field.help}</div>
                      {isSelect(field) && (
                        <RHFSearchableDropdown
                          name={field.key}
                          aria-label={field.label}
                          className="mt-2"
                          options={field.options}
                          isClearable={false}
                          showIcon={false}
                          disabled={!canUpdate || saveMutation.isPending}
                        />
                      )}
                      {/* Shown only while the switch is on, and only where turning it
                          on changes more than a document — see `warn` on the field. */}
                      {field.warn && Boolean(watchedValues?.[field.key]) && (
                        <div className="text-warning fs-12 mt-2 d-flex align-items-start gap-1">
                          <IconifyIcon
                            icon="solar:danger-triangle-broken"
                            className="fs-14 flex-shrink-0 mt-1"
                          />
                          <span>{field.warn}</span>
                        </div>
                      )}
                    </div>
                  </Col>
                ))}
            </Row>
          </form>
        </FormProvider>
      </CardBody>
    </Card>
  );
};

export default GeneralSettingsCard;
