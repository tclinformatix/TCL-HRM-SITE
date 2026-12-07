'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Col, Form, Row } from 'react-bootstrap';
import {
  AppButton,
  CrudModal,
  IconifyIcon,
  RHFCompanyField,
  RHFSearchableDropdown,
  RHFTextInput,
  UniversalSearchableDropdown,
  useCompanySolver,
  zodResolver,
} from '@/core';
import { voucherTypeApi } from '../utils/voucherTypeApi';

const EMPTY_FIELD = { name: '', type: 'string', value: '' };

const FIELD_TYPES = [
  { value: 'string', label: 'Text' },
  { value: 'int', label: 'Whole Number' },
  { value: 'float', label: 'Decimal' },
];

export const journalFormSchema = z.object({
  company: z.string().min(1, 'Company is required'),
  name: z.string().trim().min(1, 'Voucher type name is required').max(150),
  code: z.string().optional().default(''),
  type: z.string().min(1, 'Type is required'),
  default_currency: z.string().min(1, 'Default currency is required'),
});

const validateDynamicFields = (fields) => {
  const seen = new Set();
  for (const field of fields) {
    const trimmedName = field.name.trim();
    if (!trimmedName) {
      return 'Every custom required field must have a name (or remove the empty row).';
    }
    if (seen.has(trimmedName.toLowerCase())) {
      return `Duplicate custom field name "${trimmedName}".`;
    }
    seen.add(trimmedName.toLowerCase());

    const rawVal = String(field.value ?? '').trim();
    if (field.type === 'int' && rawVal !== '' && !/^-?\d+$/.test(rawVal)) {
      return `Field "${trimmedName}" must be a whole number.`;
    }
    if (field.type === 'float' && rawVal !== '' && Number.isNaN(Number(rawVal))) {
      return `Field "${trimmedName}" must be a valid decimal number.`;
    }
  }
  return '';
};

const toTitleCase = (val) => {
  const s = String(val || '').trim();
  if (!s) return '';
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
};

const JournalModal = ({
  show,
  onHide,
  onSubmit,
  submitting = false,
  mode = 'create',
  record = null,
  journal = null,
  defaultCompany = '',
  utilsData = null,
}) => {
  const activeRecord = record || journal;
  const resolvedMode = mode || (activeRecord ? 'edit' : 'create');
  const isView = resolvedMode === 'view';
  const isEdit = resolvedMode === 'edit';

  const [currencies, setCurrencies] = useState([]);
  const [loadingCurrencies, setLoadingCurrencies] = useState(false);
  const [customFields, setCustomFields] = useState([]);
  const [fieldsError, setFieldsError] = useState('');

  const form = useForm({
    resolver: zodResolver(journalFormSchema),
    defaultValues: {
      company: '',
      name: '',
      code: '',
      type: '',
      default_currency: '',
    },
  });

  const { setValue, watch, reset } = form;
  const watchCompany = watch('company');
  const watchCurrency = watch('default_currency');

  const { companies, loading: loadingCompanies } = useCompanySolver({
    utilsApi: () => voucherTypeApi.getUtils({ static: 'true' }),
    companies: utilsData?.companies,
    companyId: isEdit || isView ? activeRecord?.company : defaultCompany,
    setValue,
    name: 'company',
    autoSelectSingle: true,
    enabled: show,
  });

  const journalCategories = useMemo(
    () => utilsData?.journal_categories || [],
    [utilsData]
  );

  const typeOptions = useMemo(
    () =>
      journalCategories.map((cat) => {
        const label = typeof cat === 'object' ? cat.label || cat.name || cat.value : String(cat);
        return { value: label, label };
      }),
    [journalCategories]
  );

  const fetchCurrencies = useCallback(async (companyId, existingId = null) => {
    if (!companyId) {
      setCurrencies([]);
      return;
    }
    setLoadingCurrencies(true);
    try {
      const { results } = await voucherTypeApi.getCompanyCurrencies(companyId);
      let nextList = results;
      if (existingId && !nextList.some((c) => String(c.id) === String(existingId))) {
        nextList = [
          {
            id: existingId,
            name: activeRecord?.default_currency_name || 'Current Currency',
            code: '',
          },
          ...nextList,
        ];
      }
      setCurrencies(nextList);
    } catch {
      setCurrencies([]);
    } finally {
      setLoadingCurrencies(false);
    }
  }, [activeRecord?.default_currency_name]);

  useEffect(() => {
    if (!show) return;
    setFieldsError('');
    if ((isEdit || isView) && activeRecord) {
      reset({
        company: String(activeRecord.company || defaultCompany || ''),
        name: activeRecord.name || '',
        code: activeRecord.code || '',
        type: toTitleCase(activeRecord.type),
        default_currency: String(activeRecord.default_currency || ''),
      });
      const entries = Object.entries(activeRecord.required_fields || {}).map(
        ([name, type]) => ({
          name,
          type: type || 'string',
          value: String(activeRecord.required_fields_values?.[name] ?? ''),
        })
      );
      setCustomFields(entries);
      if (activeRecord.company) {
        fetchCurrencies(activeRecord.company, activeRecord.default_currency);
      }
    } else {
      reset({
        company: String(defaultCompany || ''),
        name: '',
        code: '',
        type: '',
        default_currency: '',
      });
      setCustomFields([]);
      if (defaultCompany) {
        fetchCurrencies(defaultCompany);
      } else {
        setCurrencies([]);
      }
    }
  }, [show, activeRecord, isEdit, isView, defaultCompany, reset, fetchCurrencies]);

  useEffect(() => {
    if (!show || isView) return;
    if (watchCompany) {
      fetchCurrencies(watchCompany, isEdit ? activeRecord?.default_currency : null);
    } else {
      setCurrencies([]);
    }
  }, [show, isView, isEdit, watchCompany, activeRecord?.default_currency, fetchCurrencies]);

  const currencyOptions = useMemo(() => {
    const mapped = currencies.map((c) => ({
      value: String(c.id),
      label: c.code ? `${c.name} (${c.code})` : c.name,
    }));
    if (watchCurrency && !mapped.some((m) => m.value === String(watchCurrency))) {
      mapped.unshift({
        value: String(watchCurrency),
        label: activeRecord?.default_currency_name || String(watchCurrency),
      });
    }
    return mapped;
  }, [currencies, watchCurrency, activeRecord?.default_currency_name]);

  const handleValidatedSubmit = async (values) => {
    if (isView) return;
    const errMsg = validateDynamicFields(customFields);
    if (errMsg) {
      setFieldsError(errMsg);
      return;
    }
    setFieldsError('');

    const required_fields = {};
    const required_fields_values = {};
    customFields.forEach((f) => {
      const k = f.name.trim();
      required_fields[k] = f.type;
      const raw = String(f.value ?? '').trim();
      if (raw !== '') {
        required_fields_values[k] =
          f.type === 'int'
            ? parseInt(raw, 10)
            : f.type === 'float'
            ? parseFloat(raw)
            : raw;
      }
    });

    const payload = {
      company: values.company,
      name: values.name.trim(),
      type: values.type.toUpperCase(),
      default_currency: values.default_currency,
      required_fields,
      required_fields_values,
    };

    if (typeof onSubmit === 'function') {
      await onSubmit(payload, form);
    }
  };

  const title = isView
    ? 'View Voucher Type'
    : isEdit
    ? 'Edit Voucher Type'
    : 'Create Voucher Type';

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={title}
      size="lg"
      form={form}
      onSubmit={handleValidatedSubmit}
      submitting={submitting}
      showSubmit={!isView}
      submitLabel={isEdit ? 'Save Changes' : 'Save Voucher Type'}
      cancelLabel={isView ? 'Close' : 'Cancel'}
      submitDisabled={submitting || loadingCompanies || loadingCurrencies}
    >
      <Row className="g-3">
        <Col md={6}>
          <RHFCompanyField
            name="company"
            label="Company"
            options={companies}
            companyNameKey="company_name"
            disabled={isView || isEdit || loadingCompanies}
            required
          />
        </Col>

        <Col md={6}>
          <RHFTextInput
            name="name"
            label="Voucher Type Name"
            placeholder="e.g. Sales Journal"
            disabled={isView}
            required
          />
        </Col>

        {isEdit || isView ? (
          <Col md={6}>
            <RHFTextInput
              name="code"
              label="Voucher Type Code"
              disabled
            />
          </Col>
        ) : null}

        <Col md={6}>
          <RHFSearchableDropdown
            name="type"
            label="Type"
            options={typeOptions}
            placeholder="Select Type"
            disabled={isView}
            required
          />
        </Col>

        <Col md={6}>
          <RHFSearchableDropdown
            name="default_currency"
            label="Default Currency"
            options={currencyOptions}
            placeholder={
              !watchCompany
                ? 'Select a company first...'
                : loadingCurrencies
                ? 'Loading currencies...'
                : 'Select Currency'
            }
            disabled={isView || !watchCompany || loadingCurrencies}
            required
          />
        </Col>
      </Row>

      <div className="mt-4 pt-3 border-top">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <div>
            <h6 className="mb-0 fw-semibold">Custom Required Fields</h6>
            <small className="text-muted">
              Optional metadata keys enforced when vouchers of this type are posted.
            </small>
          </div>
          {!isView && (
            <AppButton
              type="button"
              variant="outline-primary"
              size="sm"
              icon="solar:add-circle-broken"
              onClick={() => setCustomFields((prev) => [...prev, { ...EMPTY_FIELD }])}
            >
              Add Field
            </AppButton>
          )}
        </div>

        {fieldsError && (
          <Alert variant="danger" className="py-2 fs-12 mb-2">
            {fieldsError}
          </Alert>
        )}

        {customFields.length === 0 ? (
          <p className="text-muted fs-12 mb-0">
            No custom required fields configured.
          </p>
        ) : (
          <div className="d-flex flex-column gap-2">
            {customFields.map((field, index) => (
              <Row key={index} className="g-2 align-items-end">
                <Col md={4}>
                  <Form.Group>
                    <Form.Label className="fs-12 mb-1">Field Name</Form.Label>
                    <Form.Control
                      size="sm"
                      placeholder="e.g. reference_no"
                      value={field.name}
                      disabled={isView}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCustomFields((prev) =>
                          prev.map((row, idx) => (idx === index ? { ...row, name: val } : row))
                        );
                      }}
                    />
                  </Form.Group>
                </Col>
                <Col md={3}>
                  <UniversalSearchableDropdown
                    label="Value Type"
                    options={FIELD_TYPES}
                    value={field.type}
                    disabled={isView}
                    showIcon={false}
                    onChange={(e) => {
                      const val = e.target.value;
                      setCustomFields((prev) =>
                        prev.map((row, idx) => (idx === index ? { ...row, type: val } : row))
                      );
                    }}
                  />
                </Col>
                <Col md={isView ? 5 : 4}>
                  <Form.Group>
                    <Form.Label className="fs-12 mb-1">Default Value</Form.Label>
                    <Form.Control
                      size="sm"
                      type={field.type === 'string' ? 'text' : 'number'}
                      step={field.type === 'float' ? 'any' : undefined}
                      placeholder={
                        field.type === 'int'
                          ? 'e.g. 100'
                          : field.type === 'float'
                          ? 'e.g. 10.5'
                          : 'e.g. Value'
                      }
                      value={field.value}
                      disabled={isView}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCustomFields((prev) =>
                          prev.map((row, idx) => (idx === index ? { ...row, value: val } : row))
                        );
                      }}
                    />
                  </Form.Group>
                </Col>
                {!isView && (
                  <Col md={1} className="d-flex justify-content-end">
                    <AppButton
                      type="button"
                      variant="outline-danger"
                      size="sm"
                      onClick={() =>
                        setCustomFields((prev) => prev.filter((_, idx) => idx !== index))
                      }
                      title="Remove field"
                    >
                      <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                    </AppButton>
                  </Col>
                )}
              </Row>
            ))}
          </div>
        )}
      </div>
    </CrudModal>
  );
};

export default JournalModal;
