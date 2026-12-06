'use client';

import { useEffect, useMemo, useState } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import {
  AppButton,
  CrudModal,
  IconifyIcon,
  RHFCompanyField,
  RHFDropdown,
  RHFNumberInput,
  RHFSwitch,
  showToast,
} from '@/core';
import { uomConversionApi } from '../utils/uomConversionApi';
import {
  uomConversionCreateSchema,
  uomConversionEditSchema,
  getDefaultUomConversionValues,
  normalizeUomConversionPayload,
} from '../config/form.config';
import {
  applyMaxDecimals,
  evaluateFormula,
  extractSymbolFromLabel,
  isFormulaError,
  substituteTestValues,
} from '../utils/formulaEvaluator';

export default function CreateUomConversionModal({
  show,
  onHide,
  record = null,
  company = '',
  companyId = '',
  initialFilters = {},
  onSubmit,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record?.id);
  const resolvedCompanyId = companyId || company || '';

  const form = useForm({
    resolver: zodResolver(isEdit ? uomConversionEditSchema : uomConversionCreateSchema),
    defaultValues: getDefaultUomConversionValues(record, resolvedCompanyId, initialFilters),
  });

  const { watch, setValue, control, formState: { errors } } = form;

  const watchedCompany = watch('company');
  const watchedConversionType = watch('conversion_type');
  const watchedFormula = watch('formula');
  const watchedInverse = watch('inverse_formula');

  const [activeField, setActiveField] = useState('formula');
  const [testValues, setTestValues] = useState({});
  const [fromUomLabel, setFromUomLabel] = useState('');
  const [toUomLabel, setToUomLabel] = useState('');

  const { data: staticMeta } = useQuery({
    queryKey: ['uom-conversion-static-meta'],
    queryFn: () => uomConversionApi.getUtils({ static: 'true' }),
    enabled: Boolean(show),
    staleTime: 5 * 60 * 1000,
  });

  const variableTypes = useMemo(() => staticMeta?.variable_types || {}, [staticMeta]);
  const operatorTypes = useMemo(() => staticMeta?.operator_types || {}, [staticMeta]);
  const allowedFunctions = useMemo(() => staticMeta?.allowed_functions || {}, [staticMeta]);

  useEffect(() => {
    if (show) {
      form.reset(getDefaultUomConversionValues(record, resolvedCompanyId, initialFilters));
      setActiveField('formula');
      setFromUomLabel(
        record?.from_uom_name
          ? record?.from_uom_symbol
            ? `${record.from_uom_name} (${record.from_uom_symbol})`
            : record.from_uom_name
          : ''
      );
      setToUomLabel(
        record?.to_uom_name
          ? record?.to_uom_symbol
            ? `${record.to_uom_name} (${record.to_uom_symbol})`
            : record.to_uom_name
          : ''
      );
    }
  }, [show, record, resolvedCompanyId, initialFilters, form]);

  useEffect(() => {
    if (!show) return;
    const keys = Object.keys(variableTypes);
    if (keys.length === 0) return;
    setTestValues((prev) => {
      const next = { ...prev };
      keys.forEach((key) => {
        if (next[key] === undefined) {
          next[key] = key === 'x' ? '1' : '2';
        }
      });
      return next;
    });
  }, [show, variableTypes]);

  const fromUomSymbol = useMemo(
    () => record?.from_uom_symbol || extractSymbolFromLabel(fromUomLabel),
    [record?.from_uom_symbol, fromUomLabel]
  );
  const toUomSymbol = useMemo(
    () => record?.to_uom_symbol || extractSymbolFromLabel(toUomLabel),
    [record?.to_uom_symbol, toUomLabel]
  );

  const formulaTestResult = useMemo(
    () =>
      evaluateFormula(watchedFormula, {
        variableTypes,
        allowedFunctions,
        testValues,
      }),
    [watchedFormula, variableTypes, allowedFunctions, testValues]
  );

  const inverseTestResult = useMemo(
    () =>
      evaluateFormula(watchedInverse, {
        variableTypes,
        allowedFunctions,
        testValues,
      }),
    [watchedInverse, variableTypes, allowedFunctions, testValues]
  );

  const handleInsertToken = (token) => {
    if (!activeField) return;
    const inputId =
      activeField === 'formula' ? 'uom-conv-formula-input' : 'uom-conv-inverse-input';
    const input = typeof document !== 'undefined' ? document.getElementById(inputId) : null;
    const currentVal = form.getValues(activeField) || '';

    if (input) {
      const start = input.selectionStart ?? currentVal.length;
      const end = input.selectionEnd ?? currentVal.length;
      const nextVal = currentVal.substring(0, start) + token + currentVal.substring(end);
      setValue(activeField, nextVal, { shouldValidate: true, shouldDirty: true });
      setTimeout(() => {
        input.focus();
        input.setSelectionRange(start + token.length, start + token.length);
      }, 0);
    } else {
      setValue(activeField, `${currentVal}${token}`, { shouldValidate: true, shouldDirty: true });
    }
  };

  const handleValidSubmit = (values) => {
    if (values.conversion_type === 'FORMULA') {
      if (isFormulaError(formulaTestResult)) {
        showToast('The forward formula expression contains syntax or character errors.', 'warning');
        return;
      }
      if (isFormulaError(inverseTestResult)) {
        showToast('The inverse formula expression contains syntax or character errors.', 'warning');
        return;
      }
    }
    const payload = normalizeUomConversionPayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  const activeCompanyId = watchedCompany || resolvedCompanyId;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit UOM Conversion' : 'Create UOM Conversion'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:refresh-circle-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Conversion'}
      size={watchedConversionType === 'FORMULA' ? 'xl' : 'lg'}
      guideId={guideId}
    >
      <Row className="g-3">
        {isEdit ? (
          <>
            <RHFCompanyField
              name="company"
              col={4}
              isEdit={true}
              record={record}
              companyName={record?.company_name || record?.company?.company_name}
              utilsApi={uomConversionApi.getUtils}
            />
            <Col md={4}>
              <Form.Group>
                <Form.Label>From UOM</Form.Label>
                <Form.Control
                  type="text"
                  value={fromUomLabel || '—'}
                  disabled
                  className="bg-light"
                />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group>
                <Form.Label>To UOM</Form.Label>
                <Form.Control
                  type="text"
                  value={toUomLabel || '—'}
                  disabled
                  className="bg-light"
                />
              </Form.Group>
            </Col>
          </>
        ) : (
          <>
            <RHFCompanyField
              name="company"
              col={4}
              utilsApi={uomConversionApi.getUtils}
              required
              disabled={submitting}
              resetFieldsOnChange={['from_uom', 'to_uom']}
            />
            <Col md={4}>
              <RHFDropdown
                name="from_uom"
                type="erp_inv_from_uom"
                label="From UOM"
                required
                utilsApi={uomConversionApi.getUtils}
                companyId={activeCompanyId}
                disabled={submitting || !activeCompanyId}
                onValueChange={(_, opt) => setFromUomLabel(opt?.label || '')}
              />
            </Col>
            <Col md={4}>
              <RHFDropdown
                name="to_uom"
                type="erp_inv_to_uom"
                label="To UOM"
                required
                utilsApi={uomConversionApi.getUtils}
                companyId={activeCompanyId}
                disabled={submitting || !activeCompanyId}
                onValueChange={(_, opt) => setToUomLabel(opt?.label || '')}
              />
            </Col>
          </>
        )}

        <Col md={6}>
          <RHFDropdown
            name="conversion_type"
            type="erp_inv_conversion_type"
            label="Conversion Type"
            required
            utilsApi={uomConversionApi.getUtils}
            disabled={submitting}
          />
        </Col>

        {watchedConversionType === 'FACTOR' ? (
          <Col md={6}>
            <RHFNumberInput
              control={control}
              name="factor"
              label="Conversion Factor"
              required
              min={0.001}
              step="any"
              placeholder="e.g. 1000"
              disabled={submitting}
              helpText={
                fromUomSymbol && toUomSymbol
                  ? `1 ${fromUomSymbol} = factor × ${toUomSymbol}`
                  : 'Multiplier from source unit to target unit.'
              }
            />
          </Col>
        ) : (
          <>
            <Col lg={7}>
              <div className="d-flex flex-column gap-3">
                {/* Forward Formula */}
                <div
                  className={`p-3 rounded border ${
                    activeField === 'formula' ? 'border-primary bg-white shadow-sm' : 'bg-light'
                  }`}
                  onClick={() => setActiveField('formula')}
                >
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <Form.Label className="mb-0 fw-semibold">
                      Forward Formula <span className="text-danger">*</span>
                      {fromUomSymbol && toUomSymbol ? (
                        <span className="text-muted fw-normal fs-12 ms-2">
                          ({fromUomSymbol} → {toUomSymbol})
                        </span>
                      ) : null}
                    </Form.Label>
                    <span
                      className={`badge ${
                        isFormulaError(formulaTestResult)
                          ? 'bg-danger-subtle text-danger'
                          : 'bg-primary-subtle text-primary'
                      } font-monospace`}
                    >
                      Result: {formulaTestResult}
                    </span>
                  </div>
                  <Controller
                    name="formula"
                    control={control}
                    render={({ field }) => (
                      <Form.Control
                        {...field}
                        id="uom-conv-formula-input"
                        type="text"
                        className="font-monospace"
                        placeholder="e.g. x * 1000"
                        onFocus={() => setActiveField('formula')}
                        isInvalid={Boolean(errors.formula)}
                        disabled={submitting}
                      />
                    )}
                  />
                  {errors.formula?.message && (
                    <div className="text-danger small mt-1">{errors.formula.message}</div>
                  )}
                  {watchedFormula ? (
                    <div className="text-muted fs-11 font-monospace mt-1">
                      Preview: {substituteTestValues(watchedFormula, testValues)} ={' '}
                      <strong>{formulaTestResult}</strong>
                    </div>
                  ) : null}
                </div>

                {/* Inverse Formula */}
                <div
                  className={`p-3 rounded border ${
                    activeField === 'inverse_formula'
                      ? 'border-primary bg-white shadow-sm'
                      : 'bg-light'
                  }`}
                  onClick={() => setActiveField('inverse_formula')}
                >
                  <div className="d-flex justify-content-between align-items-center mb-1">
                    <Form.Label className="mb-0 fw-semibold">
                      Inverse Formula <span className="text-danger">*</span>
                      {fromUomSymbol && toUomSymbol ? (
                        <span className="text-muted fw-normal fs-12 ms-2">
                          ({toUomSymbol} → {fromUomSymbol})
                        </span>
                      ) : null}
                    </Form.Label>
                    <span
                      className={`badge ${
                        isFormulaError(inverseTestResult)
                          ? 'bg-danger-subtle text-danger'
                          : 'bg-success-subtle text-success'
                      } font-monospace`}
                    >
                      Result: {inverseTestResult}
                    </span>
                  </div>
                  <Controller
                    name="inverse_formula"
                    control={control}
                    render={({ field }) => (
                      <Form.Control
                        {...field}
                        id="uom-conv-inverse-input"
                        type="text"
                        className="font-monospace"
                        placeholder="e.g. x / 1000"
                        onFocus={() => setActiveField('inverse_formula')}
                        isInvalid={Boolean(errors.inverse_formula)}
                        disabled={submitting}
                      />
                    )}
                  />
                  {errors.inverse_formula?.message && (
                    <div className="text-danger small mt-1">{errors.inverse_formula.message}</div>
                  )}
                  {watchedInverse ? (
                    <div className="text-muted fs-11 font-monospace mt-1">
                      Preview: {substituteTestValues(watchedInverse, testValues)} ={' '}
                      <strong>{inverseTestResult}</strong>
                    </div>
                  ) : null}
                </div>

                {/* Live Test Values */}
                {Object.keys(variableTypes).length > 0 && (
                  <div className="p-2 px-3 rounded border bg-light-subtle">
                    <div className="fs-11 fw-semibold text-muted text-uppercase mb-2">
                      Test Variable Inputs (Live Sandbox)
                    </div>
                    <Row className="g-2">
                      {Object.entries(variableTypes).map(([key, label]) => (
                        <Col xs={6} sm={4} key={key}>
                          <Form.Label className="fs-11 mb-1">
                            <span className="font-monospace fw-bold text-primary">{key}</span>{' '}
                            <span className="text-muted">({label})</span>
                          </Form.Label>
                          <Form.Control
                            size="sm"
                            type="number"
                            step="any"
                            value={testValues[key] ?? ''}
                            onChange={(e) =>
                              setTestValues((prev) => ({
                                ...prev,
                                [key]: applyMaxDecimals(e.target.value),
                              }))
                            }
                          />
                        </Col>
                      ))}
                    </Row>
                  </div>
                )}
              </div>
            </Col>

            {/* Interactive Token Keypad */}
            <Col lg={5}>
              <div className="p-3 rounded border bg-light h-100 d-flex flex-column gap-3">
                <div className="d-flex align-items-center justify-content-between">
                  <span className="fw-semibold fs-13 d-inline-flex align-items-center gap-1">
                    <IconifyIcon icon="solar:calculator-broken" className="fs-16 text-primary" />
                    Formula Builder
                  </span>
                  <span className="badge bg-secondary-subtle text-secondary fs-11">
                    Target: {activeField === 'formula' ? 'Forward' : 'Inverse'}
                  </span>
                </div>

                {Object.keys(variableTypes).length > 0 && (
                  <div>
                    <div className="text-muted fw-semibold fs-11 text-uppercase mb-1">
                      Variables
                    </div>
                    <div className="d-flex flex-wrap gap-1">
                      {Object.entries(variableTypes).map(([key, label]) => (
                        <AppButton
                          key={key}
                          size="sm"
                          variant="outline-primary"
                          type="button"
                          onClick={() => handleInsertToken(key)}
                          title={String(label)}
                          className="font-monospace py-1 px-2"
                        >
                          {key}
                        </AppButton>
                      ))}
                    </div>
                  </div>
                )}

                <div>
                  <div className="text-muted fw-semibold fs-11 text-uppercase mb-1">Operators</div>
                  <div className="d-flex flex-wrap gap-1">
                    {Object.entries(operatorTypes).map(([key, label]) => (
                      <AppButton
                        key={key}
                        size="sm"
                        variant="outline-secondary"
                        type="button"
                        onClick={() => handleInsertToken(` ${key} `)}
                        title={String(label)}
                        className="font-monospace py-1 px-2"
                      >
                        {key}
                      </AppButton>
                    ))}
                    <AppButton
                      size="sm"
                      variant="outline-secondary"
                      type="button"
                      onClick={() => handleInsertToken('(')}
                      className="font-monospace py-1 px-2"
                    >
                      (
                    </AppButton>
                    <AppButton
                      size="sm"
                      variant="outline-secondary"
                      type="button"
                      onClick={() => handleInsertToken(')')}
                      className="font-monospace py-1 px-2"
                    >
                      )
                    </AppButton>
                    <AppButton
                      size="sm"
                      variant="outline-secondary"
                      type="button"
                      onClick={() => handleInsertToken(', ')}
                      className="font-monospace py-1 px-2"
                    >
                      ,
                    </AppButton>
                  </div>
                </div>

                {Object.keys(allowedFunctions).length > 0 && (
                  <div>
                    <div className="text-muted fw-semibold fs-11 text-uppercase mb-1">
                      Allowed Functions
                    </div>
                    <div className="d-flex flex-wrap gap-1">
                      {Object.entries(allowedFunctions).map(([key, label]) => (
                        <AppButton
                          key={key}
                          size="sm"
                          variant="outline-info"
                          type="button"
                          onClick={() => handleInsertToken(`${key}(`)}
                          title={String(label)}
                          className="font-monospace py-1 px-2"
                        >
                          {key}()
                        </AppButton>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </Col>
          </>
        )}

        <Col md={12}>
          <RHFSwitch
            control={control}
            name="is_active"
            label="Active Status"
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}
