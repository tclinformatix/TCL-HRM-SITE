'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Accordion, Alert, Col, Form, Row } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  IconifyIcon,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFSwitch,
  RHFTextInput,
  handleFormError,
  zodResolver,
} from '@/core';
import { accountingUtilityApi, currencyApi } from '../utils/accountingConfigApi';
import { normalizeChoices, toArray } from '../shared/normalize';

const intRange = (min, max, msg) =>
  z.preprocess(
    (v) => (v === '' || v === null || v === undefined ? NaN : Number(v)),
    z.number({ invalid_type_error: msg }).int(msg).min(min, msg).max(max, msg)
  );

export const accountingConfigSchema = z
  .object({
    coa_type: z.enum(['SINGLE', 'MULTIPLE']).default('SINGLE'),
    coa_entity_type: z.string().optional().default(''),
    sync_depth: intRange(0, 10, 'Sync depth must be between 0 and 10'),
    code_format: z.string().default('HIERARCHICAL'),
    spacing_strategy: z.string().default('INTELLIGENT'),
    max_hierarchy_depth: intRange(2, 10, 'Max hierarchy depth must be between 2 and 10'),
    allow_transactions_on_header: z.boolean().default(false),
    enforce_parent_type_match: z.boolean().default(true),
    fiscal_year_start_month: intRange(1, 12, 'Month must be between 1 and 12'),
    fiscal_year_start_day: intRange(1, 31, 'Day must be between 1 and 31'),
    currency: z.union([z.string(), z.number()]).optional().default(''),
    enable_multi_currency: z.boolean().default(false),
    industry_template: z.string().max(50).optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.coa_type === 'MULTIPLE' && !data.coa_entity_type) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['coa_entity_type'],
        message: 'Entity type is required for Multiple COA',
      });
    }
  });

const EMPTY = {
  coa_type: 'SINGLE',
  coa_entity_type: '',
  sync_depth: 0,
  code_format: 'HIERARCHICAL',
  spacing_strategy: 'INTELLIGENT',
  max_hierarchy_depth: 5,
  allow_transactions_on_header: false,
  enforce_parent_type_match: true,
  fiscal_year_start_month: 1,
  fiscal_year_start_day: 1,
  currency: '',
  enable_multi_currency: false,
  industry_template: '',
};

const CODE_FORMAT_OPTIONS = [
  { value: 'HIERARCHICAL', label: 'Hierarchical (1000, 1100, 1110)' },
  { value: 'SEQUENTIAL', label: 'Sequential (1000, 1001, 1002)' },
];

const SPACING_STRATEGY_OPTIONS = [
  { value: 'SMALL', label: 'Small Spacing (10)' },
  { value: 'MEDIUM', label: 'Medium Spacing (100)' },
  { value: 'LARGE', label: 'Large Spacing (1000)' },
  { value: 'INTELLIGENT', label: 'Intelligent (Auto-adjust)' },
];

const START_MONTH_OPTIONS = [
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

const AccountingConfigModal = ({
  show,
  mode = 'create',
  config,
  onHide,
  onSave,
  submitting = false,
  companyId,
}) => {
  const isReadOnly = mode === 'view';
  const modalTitle =
    mode === 'create'
      ? 'Create Accounting Configuration'
      : mode === 'edit'
        ? 'Edit Configuration'
        : 'Configuration Details';

  const form = useForm({
    resolver: zodResolver(accountingConfigSchema),
    defaultValues: EMPTY,
  });

  const { reset, watch, setValue } = form;
  const coaType = watch('coa_type');

  const [modalError, setModalError] = useState('');

  const { data: lookupData } = useQuery({
    queryKey: ['accounting-config-modal-lookups', companyId],
    queryFn: async () => {
      const utilsData = await accountingUtilityApi.getUtils({
        company_id: companyId,
        static: 'true',
        currencies: 'true',
      });
      const utilCurrencies = toArray(utilsData?.currencies?.results ?? utilsData?.currencies);
      const currencies =
        utilCurrencies.length > 0
          ? utilCurrencies
          : toArray((await currencyApi.getAll(companyId, 100, 1))?.results);
      return {
        currencies,
        entityTypes: utilsData?.entity_types || [],
        codeFormats: normalizeChoices(utilsData?.code_formats, CODE_FORMAT_OPTIONS),
        spacingStrategies: normalizeChoices(utilsData?.spacing_strategies, SPACING_STRATEGY_OPTIONS),
      };
    },
    enabled: Boolean(show && companyId),
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const currencies = useMemo(() => lookupData?.currencies || [], [lookupData?.currencies]);
  const entityTypes = useMemo(() => lookupData?.entityTypes || [], [lookupData?.entityTypes]);
  const codeFormatOptions = useMemo(
    () => lookupData?.codeFormats || CODE_FORMAT_OPTIONS,
    [lookupData?.codeFormats]
  );
  const spacingStrategyOptions = useMemo(
    () => lookupData?.spacingStrategies || SPACING_STRATEGY_OPTIONS,
    [lookupData?.spacingStrategies]
  );

  useEffect(() => {
    if (!show) return;
    setModalError('');
    if (mode === 'create') {
      reset(EMPTY);
    } else if (config) {
      reset({
        coa_type: config.coa_type || 'SINGLE',
        coa_entity_type: config.coa_entity_type || '',
        sync_depth: config.sync_depth ?? 0,
        code_format: config.code_format || 'HIERARCHICAL',
        spacing_strategy: config.spacing_strategy || 'INTELLIGENT',
        max_hierarchy_depth: config.max_hierarchy_depth ?? 5,
        allow_transactions_on_header: Boolean(config.allow_transactions_on_header),
        enforce_parent_type_match:
          config.enforce_parent_type_match !== undefined
            ? Boolean(config.enforce_parent_type_match)
            : true,
        fiscal_year_start_month: String(config.fiscal_year_start_month || 1),
        fiscal_year_start_day: config.fiscal_year_start_day ?? 1,
        currency: config.currency ? String(config.currency) : '',
        enable_multi_currency: Boolean(config.enable_multi_currency),
        industry_template: config.industry_template || '',
      });
    }
  }, [show, mode, config, reset]);

  const entityTypeOptions = useMemo(
    () =>
      (entityTypes || []).map((entry) =>
        Array.isArray(entry)
          ? { value: String(entry[0]), label: entry[1] }
          : { value: String(entry.value ?? entry.id), label: entry.label ?? entry.name }
      ),
    [entityTypes]
  );

  const currencyOptions = useMemo(
    () =>
      (currencies || []).map((c) => ({
        value: String(c.id),
        label: `${c.code} - ${c.name}`,
      })),
    [currencies]
  );

  const handleCoaTypeChange = (nextType) => {
    setValue('coa_type', nextType, { shouldValidate: true });
    if (nextType === 'SINGLE') {
      setValue('coa_entity_type', '');
      setValue('sync_depth', 0);
    }
  };

  const handleValidatedSubmit = async (values) => {
    setModalError('');
    try {
      await onSave(
        {
          ...values,
          sync_depth: Number(values.sync_depth),
          max_hierarchy_depth: Number(values.max_hierarchy_depth),
          fiscal_year_start_month: Number(values.fiscal_year_start_month),
          fiscal_year_start_day: Number(values.fiscal_year_start_day),
        },
        form
      );
    } catch (err) {
      const msg = handleFormError(err, form, {
        fallbackMessage: 'An error occurred while saving the configuration',
        toast: false,
      });
      setModalError(msg);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="xl"
      scrollable
      form={form}
      onSubmit={isReadOnly ? undefined : handleValidatedSubmit}
      showSubmit={!isReadOnly}
      cancelLabel={isReadOnly ? 'Close' : 'Cancel'}
      submitting={submitting}
      submitLabel={mode === 'create' ? 'Create Configuration' : 'Update Configuration'}
      submitIcon={<IconifyIcon icon="solar:check-circle-broken" className="me-1" />}
      title={
        <span className="d-inline-flex align-items-center gap-2">
          <IconifyIcon
            icon={
              mode === 'create'
                ? 'solar:add-circle-broken'
                : mode === 'edit'
                  ? 'solar:pen-2-broken'
                  : 'solar:eye-broken'
            }
          />
          {modalTitle}
        </span>
      }
    >
      {modalError && (
        <Alert variant="danger" dismissible onClose={() => setModalError('')} className="mb-3">
          {modalError}
        </Alert>
      )}

      <Accordion defaultActiveKey="0">
        {/* COA Setup Section */}
        <Accordion.Item eventKey="0">
          <Accordion.Header>
            <IconifyIcon icon="solar:document-text-broken" className="me-2" />
            Chart of Accounts Setup
          </Accordion.Header>
          <Accordion.Body>
            <Row className="g-3">
              <Col md={12}>
                <Form.Group>
                  <Form.Label className="fs-13 fw-semibold">
                    COA Type <span className="text-danger">*</span>
                  </Form.Label>
                  <div>
                    <Form.Check
                      inline
                      type="radio"
                      id="coa-type-single"
                      label="Single COA"
                      name="coa_type_radio"
                      value="SINGLE"
                      checked={coaType === 'SINGLE'}
                      onChange={() => handleCoaTypeChange('SINGLE')}
                      disabled={isReadOnly}
                    />
                    <Form.Check
                      inline
                      type="radio"
                      id="coa-type-multiple"
                      label="Multiple COA"
                      name="coa_type_radio"
                      value="MULTIPLE"
                      checked={coaType === 'MULTIPLE'}
                      onChange={() => handleCoaTypeChange('MULTIPLE')}
                      disabled={isReadOnly}
                    />
                  </div>
                </Form.Group>
              </Col>

              {coaType === 'MULTIPLE' && (
                <>
                  <Col md={6}>
                    <RHFSearchableDropdown
                      name="coa_entity_type"
                      label="Entity Type"
                      required
                      options={entityTypeOptions}
                      placeholder="Select Entity Type"
                      showIcon={false}
                      disabled={isReadOnly}
                    />
                  </Col>
                  <Col md={6}>
                    <RHFNumberInput
                      name="sync_depth"
                      label="Sync Depth"
                      min={0}
                      max={10}
                      step={1}
                      disabled={isReadOnly}
                      helperText="Hierarchy depth to sync with mother COA (0 = no sync)"
                    />
                  </Col>
                </>
              )}
            </Row>
          </Accordion.Body>
        </Accordion.Item>

        {/* Code Generation Section */}
        <Accordion.Item eventKey="1">
          <Accordion.Header>
            <IconifyIcon icon="solar:code-broken" className="me-2" />
            Code Generation Settings
          </Accordion.Header>
          <Accordion.Body>
            <Row className="g-3">
              <Col md={6}>
                <RHFSearchableDropdown
                  name="code_format"
                  label="Code Format"
                  options={codeFormatOptions}
                  placeholder="Select Code Format"
                  showIcon={false}
                  disabled={isReadOnly}
                />
              </Col>
              <Col md={6}>
                <RHFSearchableDropdown
                  name="spacing_strategy"
                  label="Spacing Strategy"
                  options={spacingStrategyOptions}
                  placeholder="Select Spacing Strategy"
                  showIcon={false}
                  disabled={isReadOnly}
                />
              </Col>
              <Col md={12}>
                <RHFNumberInput
                  name="max_hierarchy_depth"
                  label="Max Hierarchy Depth"
                  min={2}
                  max={10}
                  step={1}
                  disabled={isReadOnly}
                  helperText="Maximum allowed hierarchy depth (2-10)"
                />
              </Col>
            </Row>
          </Accordion.Body>
        </Accordion.Item>

        {/* Account Settings Section */}
        <Accordion.Item eventKey="2">
          <Accordion.Header>
            <IconifyIcon icon="solar:bill-list-broken" className="me-2" />
            Account Settings
          </Accordion.Header>
          <Accordion.Body>
            <RHFSwitch
              name="allow_transactions_on_header"
              label="Allow Transactions on Header Accounts"
              description="Allow direct transactions on header (parent) accounts"
              disabled={isReadOnly}
            />
            <RHFSwitch
              name="enforce_parent_type_match"
              label="Enforce Parent Type Match"
              description="Child accounts must have same type as parent"
              disabled={isReadOnly}
            />
          </Accordion.Body>
        </Accordion.Item>

        {/* Fiscal Year Settings Section */}
        <Accordion.Item eventKey="3">
          <Accordion.Header>
            <IconifyIcon icon="solar:calendar-broken" className="me-2" />
            Fiscal Year Settings
          </Accordion.Header>
          <Accordion.Body>
            <Row className="g-3">
              <Col md={6}>
                <RHFSearchableDropdown
                  name="fiscal_year_start_month"
                  label="Fiscal Year Start Month"
                  options={START_MONTH_OPTIONS}
                  placeholder="Select Month"
                  showIcon={false}
                  disabled={isReadOnly}
                />
              </Col>
              <Col md={6}>
                <RHFNumberInput
                  name="fiscal_year_start_day"
                  label="Fiscal Year Start Day"
                  min={1}
                  max={31}
                  step={1}
                  disabled={isReadOnly}
                />
              </Col>
            </Row>
          </Accordion.Body>
        </Accordion.Item>

        {/* Currency Settings Section */}
        <Accordion.Item eventKey="4">
          <Accordion.Header>
            <IconifyIcon icon="solar:dollar-broken" className="me-2" />
            Currency Settings
          </Accordion.Header>
          <Accordion.Body>
            <Row className="g-3">
              <Col md={12}>
                <RHFSearchableDropdown
                  name="currency"
                  label="Base Currency"
                  options={currencyOptions}
                  placeholder="Select Currency"
                  showIcon={false}
                  disabled={isReadOnly}
                  isClearable
                />
              </Col>
              <Col md={12}>
                <RHFSwitch
                  name="enable_multi_currency"
                  label="Enable Multi-Currency Support"
                  description="Allow transactions in multiple currencies"
                  disabled={isReadOnly}
                />
              </Col>
            </Row>
          </Accordion.Body>
        </Accordion.Item>

        {/* Industry Template Section */}
        <Accordion.Item eventKey="5">
          <Accordion.Header>
            <IconifyIcon icon="solar:users-group-two-rounded-broken" className="me-2" />
            Industry Template
          </Accordion.Header>
          <Accordion.Body>
            <RHFTextInput
              name="industry_template"
              label="Industry Template (Optional)"
              placeholder="e.g., Construction, Retail, Manufacturing"
              disabled={isReadOnly}
              maxLength={50}
              helperText="Industry template used for initial COA setup"
            />
          </Accordion.Body>
        </Accordion.Item>
      </Accordion>
    </CrudModal>
  );
};

export default AccountingConfigModal;
