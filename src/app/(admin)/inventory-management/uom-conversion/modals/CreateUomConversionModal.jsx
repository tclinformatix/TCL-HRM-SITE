'use client';

import { useEffect, useMemo, useState } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  RHFCompanyField,
  RHFDropdown,
  RHFNumberInput,
  RHFSwitch,
  showToast,
  zodResolver,
} from '@/core';
import { uomConversionApi } from '../utils/uomConversionApi';
import {
  uomConversionCreateSchema,
  uomConversionEditSchema,
  getDefaultUomConversionValues,
  normalizeUomConversionPayload,
} from '../config/form.config';
import {
  evaluateFormula,
  extractSymbolFromLabel,
  isFormulaError,
} from '../utils/formulaEvaluator';
import UomFormulaBuilder from '../components/UomFormulaBuilder';

export default function CreateUomConversionModal({
  show,
  onHide,
  record = null,
  company = '',
  parentRecord = null,
  initialFilters = {},
  onSubmit,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record?.id);
  const resolvedCompanyId =
    company ||
    parentRecord?.company?.id ||
    parentRecord?.company_id ||
    parentRecord?.company ||
    '';

  const form = useForm({
    resolver: zodResolver(isEdit ? uomConversionEditSchema : uomConversionCreateSchema),
    defaultValues: getDefaultUomConversionValues(record, resolvedCompanyId, initialFilters),
  });

  const {
    watch,
    setValue,
    control,
    formState: { errors },
  } = form;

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
              col={12}
              isEdit={true}
              record={record}
              companyName={record?.company_name || record?.company?.company_name}
              utilsApi={uomConversionApi.getUtils}
            />
            <Col md={6}>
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
            <Col md={6}>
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
              col={12}
              utilsApi={uomConversionApi.getUtils}
              required
              disabled={submitting || Boolean(resolvedCompanyId)}
              resetFieldsOnChange={['from_uom', 'to_uom']}
            />
            <Col md={6}>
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
            <Col md={6}>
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
          <UomFormulaBuilder
            control={control}
            errors={errors}
            watchedFormula={watchedFormula}
            watchedInverse={watchedInverse}
            formulaTestResult={formulaTestResult}
            inverseTestResult={inverseTestResult}
            fromUomSymbol={fromUomSymbol}
            toUomSymbol={toUomSymbol}
            activeField={activeField}
            onSelectField={setActiveField}
            variableTypes={variableTypes}
            operatorTypes={operatorTypes}
            allowedFunctions={allowedFunctions}
            testValues={testValues}
            onChangeTestValue={(key, val) => setTestValues((prev) => ({ ...prev, [key]: val }))}
            onInsertToken={handleInsertToken}
            submitting={submitting}
          />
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
