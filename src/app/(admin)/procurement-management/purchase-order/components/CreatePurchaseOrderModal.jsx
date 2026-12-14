'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Row, Col, Card, Form, Alert } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFCompanyField,
  RHFDatePicker,
  RHFNumberInput,
  RHFTextInput,
  RHFTextarea,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  todayDhaka,
  useCompanySolver,
  zodResolver,
} from '@/core';
import useCurrentEmployee from '@/hooks/useCurrentEmployee';
import {
  fetchAllPoUtilsBlock,
  purchaseOrderApi,
} from '../utils/purchaseOrderApi';
import {
  CREATE_PO_DEFAULTS,
  CREATE_PO_LINE_DEFAULT,
  CREATE_PO_SCHEMA,
  PO_CREATION_MODE_OPTIONS,
  SETTLE_EMPLOYEE,
  SETTLE_SUPPLIER,
  toCreatePoPayload,
} from '../config/form.config';
import {
  mapCurrencyOptions,
  mapEmployeeOptions,
  mapItemOptions,
  mapRequisitionSourceOptions,
  mapSupplierOptions,
  mapTermsOptions,
  mapUomOptions,
  normalizePoRequisitionLine,
  resolveBaseCurrencyId,
} from '../utils/poOptionMappers';
import { computeLine } from '../utils/poCalculations';
import ShopBillsEditor, { newShopBill } from './ShopBillsEditor';
import PurchaseOrderTermsCard from './PurchaseOrderTermsCard';
import PoLineArrayEditor from './PoLineArrayEditor';

const SETTLEMENT_MODE_CHOICES = [
  {
    value: SETTLE_SUPPLIER,
    title: 'Settle with Supplier',
    subtitle: 'Standard AP flow — credit supplier bill & track AIT',
    icon: 'solar:buildings-2-broken',
  },
  {
    value: SETTLE_EMPLOYEE,
    title: 'Employee Reimbursement (Shop Bills)',
    subtitle: 'Cash memo / multiple local shops settled with buyer',
    icon: 'solar:wallet-money-broken',
  },
];

const CreatePurchaseOrderModal = ({
  show = false,
  onHide = () => {},
  onSuccess = null,
  onSubmit = null,
  companyId: propCompanyId = '',
  initialCompanyId = '',
  companies: propCompanies,
  guideId = 'purchase-order.create',
  initialCreationType = '',
  initialRaisedForPoId = '',
  initialRaisedForPoLabel = '',
  initialRequisitionId = '',
  initialRequisitionLabel = '',
}) => {
  const queryClient = useQueryClient();
  const { employee: currentEmployee } = useCurrentEmployee();
  const fixedCompanyId = propCompanyId || '';

  const form = useForm({
    resolver: zodResolver(CREATE_PO_SCHEMA),
    defaultValues: {
      ...CREATE_PO_DEFAULTS,
      company: fixedCompanyId || initialCompanyId || '',
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = form;

  const {
    companies,
    loading: companiesLoading,
    companyId: solvedCompanyId,
  } = useCompanySolver({
    utilsApi: () => purchaseOrderApi.getUtils({ static: 'true' }),
    companies: propCompanies,
    companyId: fixedCompanyId || initialCompanyId,
    setValue,
    name: 'company',
    autoSelectSingle: true,
    enabled: show,
  });

  const watchedCompany = useWatch({ control, name: 'company' }) || '';
  const companyId =
    watchedCompany || fixedCompanyId || initialCompanyId || solvedCompanyId || '';

  const poCreationType = useWatch({ control, name: 'po_creation_type' }) || '';
  const sourceId = useWatch({ control, name: 'source_id' }) || '';
  const settlementMode =
    useWatch({ control, name: 'settlement_mode' }) || SETTLE_SUPPLIER;
  const shopBills = useWatch({ control, name: 'shop_bills' }) || [];
  const lineItems = useWatch({ control, name: 'line_items' }) || [];
  const purchaseCurrencyId =
    useWatch({ control, name: 'purchase_currency_id' }) || '';
  const exchangeCurrencyId =
    useWatch({ control, name: 'exchange_currency_id' }) || '';
  const termsId = useWatch({ control, name: 'terms_and_conditions_id' }) || '';
  const termsText =
    useWatch({ control, name: 'terms_and_conditions_text' }) || '';

  const isDirect = poCreationType === 'direct';
  const isEmployeeSettled = isDirect && settlementMode === SETTLE_EMPLOYEE;

  const [sourceSearch, setSourceSearch] = useState('');
  const [debouncedSourceSearch, setDebouncedSourceSearch] = useState('');
  const [extraShops, setExtraShops] = useState([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSourceSearch(sourceSearch);
    }, 250);
    return () => clearTimeout(timer);
  }, [sourceSearch]);

  // Reset form cleanly whenever the modal opens
  useEffect(() => {
    if (!show) return;
    const prefilledType = initialRaisedForPoId
      ? 'from_raised_po'
      : initialRequisitionId
        ? 'from_requisition'
        : initialCreationType || '';
    const prefilledSource = initialRaisedForPoId
      ? String(initialRaisedForPoId)
      : initialRequisitionId
        ? String(initialRequisitionId)
        : '';

    reset({
      ...CREATE_PO_DEFAULTS,
      company: fixedCompanyId || initialCompanyId || getValues('company') || '',
      po_creation_type: prefilledType,
      source_id: prefilledSource,
      line_items: prefilledType === 'direct' ? [{ ...CREATE_PO_LINE_DEFAULT }] : [],
    });
    setSourceSearch('');
    setDebouncedSourceSearch('');
    setExtraShops([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    show,
    fixedCompanyId,
    initialCompanyId,
    initialCreationType,
    initialRaisedForPoId,
    initialRequisitionId,
    reset,
  ]);

  // Fetch company master dropdown blocks cleanly via MetadataBuilder pagination helper
  const { data: utilsData, isLoading: loadingUtils } = useQuery({
    queryKey: ['po-create-utils', companyId],
    enabled: Boolean(show && companyId),
    staleTime: 60_000,
    queryFn: async () => {
      const [suppliers, currencies, employees, terms, items, uoms] =
        await Promise.all([
          fetchAllPoUtilsBlock(companyId, 'suppliers'),
          fetchAllPoUtilsBlock(companyId, 'currencies'),
          fetchAllPoUtilsBlock(companyId, 'employees'),
          fetchAllPoUtilsBlock(companyId, 'terms_and_conditions'),
          fetchAllPoUtilsBlock(companyId, 'items'),
          fetchAllPoUtilsBlock(companyId, 'uom'),
        ]);
      return {
        supplierOptions: mapSupplierOptions(suppliers),
        currencyOptions: mapCurrencyOptions(currencies),
        employeeOptions: mapEmployeeOptions(employees),
        termsOptions: mapTermsOptions(terms),
        itemOptions: mapItemOptions(items),
        uomOptions: mapUomOptions(uoms),
      };
    },
  });

  const supplierOptions = useMemo(() => {
    const base = utilsData?.supplierOptions || [];
    const mergedExtra = extraShops.filter(
      (s) => !base.some((b) => String(b.value) === String(s.value))
    );
    return [...mergedExtra, ...base];
  }, [utilsData?.supplierOptions, extraShops]);

  const currencyOptions = useMemo(
    () => utilsData?.currencyOptions || [],
    [utilsData?.currencyOptions]
  );
  const employeeOptions = useMemo(
    () => utilsData?.employeeOptions || [],
    [utilsData?.employeeOptions]
  );
  const termsOptions = useMemo(
    () => utilsData?.termsOptions || [],
    [utilsData?.termsOptions]
  );
  const itemOptions = useMemo(
    () => utilsData?.itemOptions || [],
    [utilsData?.itemOptions]
  );
  const uomOptions = useMemo(
    () => utilsData?.uomOptions || [],
    [utilsData?.uomOptions]
  );

  // Auto-select base currency (BDT or first currency) on modal open
  useEffect(() => {
    if (!show || !currencyOptions.length) return;
    const baseCurId = resolveBaseCurrencyId(currencyOptions);
    if (!getValues('purchase_currency_id') && baseCurId) {
      setValue('purchase_currency_id', baseCurId, { shouldValidate: false });
    }
    if (!getValues('exchange_currency_id') && baseCurId) {
      setValue('exchange_currency_id', baseCurId, { shouldValidate: false });
    }
  }, [show, currencyOptions, getValues, setValue]);

  // Search Requisition / Raised PO source list
  const { data: sourceListRes, isFetching: loadingSourceList } = useQuery({
    queryKey: [
      'po-source-search',
      companyId,
      poCreationType,
      debouncedSourceSearch,
    ],
    enabled: Boolean(
      show &&
        companyId &&
        (poCreationType === 'from_requisition' ||
          poCreationType === 'from_raised_po')
    ),
    staleTime: 15_000,
    queryFn: () =>
      purchaseOrderApi.getRequisitionList({
        companyId,
        search: debouncedSourceSearch,
        poCreationType,
      }),
  });

  const sourceOptions = useMemo(() => {
    const rawRows =
      poCreationType === 'from_raised_po'
        ? sourceListRes?.raised_for_po || sourceListRes?.results || []
        : sourceListRes?.requisitions || sourceListRes?.results || [];
    const mapped = mapRequisitionSourceOptions(rawRows, poCreationType);

    if (
      poCreationType === 'from_raised_po' &&
      initialRaisedForPoId &&
      !mapped.some((o) => o.value === String(initialRaisedForPoId))
    ) {
      mapped.unshift({
        value: String(initialRaisedForPoId),
        label: initialRaisedForPoLabel || `Raised PO #${initialRaisedForPoId}`,
      });
    }
    if (
      poCreationType === 'from_requisition' &&
      initialRequisitionId &&
      !mapped.some((o) => o.value === String(initialRequisitionId))
    ) {
      mapped.unshift({
        value: String(initialRequisitionId),
        label:
          initialRequisitionLabel || `Requisition #${initialRequisitionId}`,
      });
    }
    return mapped;
  }, [
    sourceListRes,
    poCreationType,
    initialRaisedForPoId,
    initialRaisedForPoLabel,
    initialRequisitionId,
    initialRequisitionLabel,
  ]);

  // Fetch source requisition lines automatically when sourceId is picked
  const { data: sourceLinesRes, isFetching: loadingSourceLines } = useQuery({
    queryKey: ['po-source-lines', companyId, poCreationType, sourceId],
    enabled: Boolean(
      show &&
        companyId &&
        sourceId &&
        (poCreationType === 'from_requisition' ||
          poCreationType === 'from_raised_po')
    ),
    staleTime: 15_000,
    queryFn: () =>
      purchaseOrderApi.getUtils({
        company_id: companyId,
        po_creation_type: poCreationType,
        ...(poCreationType === 'from_raised_po'
          ? { raised_for_po_id: sourceId }
          : { requisition_pk: sourceId }),
      }),
  });

  useEffect(() => {
    if (!show || isDirect || !sourceId || !sourceLinesRes) return;
    const rawLines = Array.isArray(sourceLinesRes?.requisition_lines)
      ? sourceLinesRes.requisition_lines
      : [];
    const defaultVat = getValues('default_value_added_tax_percentage') || '15.000';
    const defaultAit = getValues('default_advance_income_tax_percentage') || '5.000';
    setValue(
      'line_items',
      rawLines.map((line) =>
        normalizePoRequisitionLine(line, defaultVat, defaultAit, false)
      ),
      { shouldValidate: false }
    );
  }, [show, isDirect, sourceId, sourceLinesRes, getValues, setValue]);

  // Keep employee settlement defaults synchronized
  const handleModeChange = useCallback(
    (nextMode) => {
      setValue('po_creation_type', nextMode, {
        shouldValidate: true,
        shouldDirty: true,
      });
      setValue('source_id', '');
      setSourceSearch('');
      setValue('settlement_mode', SETTLE_SUPPLIER);
      setValue('settlement_employee_id', '');
      setValue('shop_bills', []);
      setValue(
        'line_items',
        nextMode === 'direct' ? [{ ...CREATE_PO_LINE_DEFAULT }] : []
      );
    },
    [setValue]
  );

  const handleSettlementModeChange = useCallback(
    (nextSettlement) => {
      setValue('settlement_mode', nextSettlement, {
        shouldValidate: true,
        shouldDirty: true,
      });
      if (nextSettlement === SETTLE_EMPLOYEE) {
        setValue('supplier_id', '');
        setValue('advance_recovery_percent', '');
        setValue('default_advance_income_tax_percentage', '0.000');

        const currentEmpId =
          currentEmployee?.id || currentEmployee?.employee_id || '';
        if (!getValues('settlement_employee_id') && currentEmpId) {
          setValue('settlement_employee_id', String(currentEmpId));
        }

        const existingBills = getValues('shop_bills') || [];
        const ensuredBills =
          existingBills.length > 0 ? existingBills : [newShopBill()];
        if (existingBills.length === 0) {
          setValue('shop_bills', ensuredBills);
        }

        const currentLines = getValues('line_items') || [];
        setValue(
          'line_items',
          currentLines.map((line) => ({
            ...line,
            advance_income_tax_percentage: '0.000',
            shop_bill_ref:
              line.shop_bill_ref ||
              (ensuredBills.length === 1 ? ensuredBills[0].ref : ''),
          }))
        );
      } else {
        setValue('default_advance_income_tax_percentage', '5.000');
      }
    },
    [currentEmployee, getValues, setValue]
  );

  const selectedCurrencySymbol = useMemo(() => {
    const found = currencyOptions.find(
      (c) => String(c.value) === String(purchaseCurrencyId)
    );
    return found?.symbol || found?.code || '';
  }, [currencyOptions, purchaseCurrencyId]);

  const computeLineSubtotal = useCallback(
    (line) =>
      computeLine({
        qty: line?.ordered_quantity,
        unitPrice: line?.unit_price,
        vatPct: line?.value_added_tax_percentage,
        aitPct: 0,
        discount: line?.discount_amount,
      }).total,
    []
  );

  const handleValidSubmit = async (values) => {
    if (!companyId) {
      showToast('Company context is missing.', 'danger');
      return;
    }
    const payload = toCreatePoPayload(values, companyId);
    if (onSubmit) {
      await onSubmit(payload, form);
      return;
    }
    try {
      const created = await purchaseOrderApi.create(payload);
      showToast('Purchase Order created successfully.', 'success');
      onSuccess?.(created);
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to create Purchase Order.');
      throw err;
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Create Purchase Order"
      size="xl"
      dialogClassName="po-create-modal"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={isSubmitting}
      submitLabel="Create Purchase Order"
      guideId={guideId}
    >
      {!companyId && (
        <Alert variant="warning" className="mb-3">
          Please select a company before creating a Purchase Order.
        </Alert>
      )}

      {/* 1. Creation Mode & Settlement Switch */}
      <Card className="border shadow-none mb-3">
        <Card.Header className="bg-light-subtle py-2 px-3">
          <div className="fw-semibold text-dark d-flex align-items-center gap-1">
            <IconifyIcon
              icon="solar:clipboard-add-broken"
              className="text-primary fs-18"
            />
            Creation Mode & Source
          </div>
        </Card.Header>
        <Card.Body className="p-3">
          <Row className="g-3">
            {!fixedCompanyId && (
              <Col md={12}>
                <RHFCompanyField
                  name="company"
                  label="Company"
                  companies={companies}
                  loading={companiesLoading}
                  required
                  disabled={isSubmitting}
                  onCompanyChange={() => {
                    setValue('source_id', '');
                    setValue('supplier_id', '');
                    setValue('settlement_employee_id', '');
                    setValue('terms_and_conditions_id', '');
                    setValue('terms_and_conditions_text', '');
                    setValue('purchase_currency_id', '');
                    setValue('exchange_currency_id', '');
                    setExtraShops([]);
                  }}
                />
              </Col>
            )}
            <Col md={isDirect ? 12 : 5}>
              <Form.Label className="fw-semibold">
                PO Creation Mode <span className="text-danger">*</span>
              </Form.Label>
              <UniversalSearchableDropdown
                options={PO_CREATION_MODE_OPTIONS}
                value={poCreationType}
                onChange={(val) => handleModeChange(readEventValue(val) || '')}
                placeholder="Select creation mode..."
                isInvalid={Boolean(errors.po_creation_type)}
                searchable={false}
              />
              {errors.po_creation_type?.message && (
                <div className="text-danger fs-12 mt-1">
                  {errors.po_creation_type.message}
                </div>
              )}
            </Col>

            {!isDirect && poCreationType && (
              <Col md={7}>
                <Form.Label className="fw-semibold">
                  {poCreationType === 'from_raised_po'
                    ? 'Raised Requisition'
                    : 'Approved Requisition'}{' '}
                  <span className="text-danger">*</span>
                </Form.Label>
                <UniversalSearchableDropdown
                  options={sourceOptions}
                  value={sourceId}
                  onChange={(val) =>
                    setValue('source_id', val ? String(val) : '', {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
                  onSearchChange={setSourceSearch}
                  serverSearch
                  loading={loadingSourceList}
                  placeholder={
                    poCreationType === 'from_raised_po'
                      ? 'Search raised PO requisition...'
                      : 'Search requisition number...'
                  }
                  isInvalid={Boolean(errors.source_id)}
                />
                {errors.source_id?.message && (
                  <div className="text-danger fs-12 mt-1">
                    {errors.source_id.message}
                  </div>
                )}
              </Col>
            )}

            {isDirect && (
              <Col md={12}>
                <Form.Label className="fw-semibold d-block">
                  Settlement Flow
                </Form.Label>
                <Row className="g-2">
                  {SETTLEMENT_MODE_CHOICES.map((choice) => {
                    const active = settlementMode === choice.value;
                    return (
                      <Col md={6} key={choice.value}>
                        <button
                          type="button"
                          onClick={() => handleSettlementModeChange(choice.value)}
                          className={`w-100 text-start p-2 rounded border d-flex align-items-start gap-2 bg-white ${
                            active
                              ? 'border-primary bg-primary-subtle bg-opacity-25'
                              : 'border-secondary-subtle'
                          }`}
                        >
                          <IconifyIcon
                            icon={choice.icon}
                            className={`fs-20 mt-1 ${
                              active ? 'text-primary' : 'text-muted'
                            }`}
                          />
                          <div>
                            <div className="fw-semibold text-dark fs-13">
                              {choice.title}
                            </div>
                            <div className="text-muted fs-11">
                              {choice.subtitle}
                            </div>
                          </div>
                        </button>
                      </Col>
                    );
                  })}
                </Row>
              </Col>
            )}
          </Row>
        </Card.Body>
      </Card>

      {poCreationType && (
        <>
          {/* 2. Party, Delivery & Currency */}
          <Card className="border shadow-none mb-3">
            <Card.Header className="bg-light-subtle py-2 px-3">
              <div className="fw-semibold text-dark d-flex align-items-center gap-1">
                <IconifyIcon
                  icon="solar:buildings-broken"
                  className="text-primary fs-18"
                />
                Supplier, Delivery & Currency
              </div>
            </Card.Header>
            <Card.Body className="p-3">
              <Row className="g-3">
                {isEmployeeSettled ? (
                  <Col md={4}>
                    <Form.Label className="fw-semibold">
                      Settling Employee <span className="text-danger">*</span>
                    </Form.Label>
                    <Controller
                      control={control}
                      name="settlement_employee_id"
                      render={({ field }) => (
                        <UniversalSearchableDropdown
                          options={employeeOptions}
                          value={field.value || ''}
                          onChange={(val) =>
                            field.onChange(val ? String(val) : '')
                          }
                          loading={loadingUtils}
                          placeholder="Select employee..."
                          isInvalid={Boolean(errors.settlement_employee_id)}
                        />
                      )}
                    />
                    {errors.settlement_employee_id?.message && (
                      <div className="text-danger fs-12 mt-1">
                        {errors.settlement_employee_id.message}
                      </div>
                    )}
                  </Col>
                ) : (
                  <Col md={4}>
                    <Form.Label className="fw-semibold">
                      Supplier{' '}
                      {isDirect && <span className="text-danger">*</span>}
                    </Form.Label>
                    <Controller
                      control={control}
                      name="supplier_id"
                      render={({ field }) => (
                        <UniversalSearchableDropdown
                          options={supplierOptions}
                          value={field.value || ''}
                          onChange={(val) =>
                            field.onChange(val ? String(val) : '')
                          }
                          loading={loadingUtils}
                          placeholder={
                            isDirect
                              ? 'Select supplier...'
                              : 'Select supplier (or assign later)...'
                          }
                          isInvalid={Boolean(errors.supplier_id)}
                        />
                      )}
                    />
                    {errors.supplier_id?.message && (
                      <div className="text-danger fs-12 mt-1">
                        {errors.supplier_id.message}
                      </div>
                    )}
                  </Col>
                )}

                <Col md={4}>
                  <RHFDatePicker
                    name="expected_delivery_date"
                    label="Expected Delivery Date"
                    min={todayDhaka()}
                    required
                  />
                </Col>

                <Col md={4}>
                  <Form.Label className="fw-semibold">
                    Delivery Contact Person
                  </Form.Label>
                  <Controller
                    control={control}
                    name="delivery_contact_person"
                    render={({ field }) => (
                      <UniversalSearchableDropdown
                        options={employeeOptions}
                        value={field.value || ''}
                        onChange={(val) =>
                          field.onChange(val ? String(val) : '')
                        }
                        loading={loadingUtils}
                        placeholder="Select contact person..."
                      />
                    )}
                  />
                </Col>

                <Col md={4}>
                  <RHFTextInput
                    name="delivery_contact_person_contact_no"
                    label="Contact Phone No."
                    placeholder="e.g. +8801XXXXXXXXX"
                  />
                </Col>

                <Col md={8}>
                  <RHFTextInput
                    name="delivery_address"
                    label="Delivery Address"
                    placeholder="Enter warehouse / site delivery address"
                    required
                  />
                </Col>

                <Col md={4}>
                  <Form.Label className="fw-semibold">
                    Purchase Currency <span className="text-danger">*</span>
                  </Form.Label>
                  <Controller
                    control={control}
                    name="purchase_currency_id"
                    render={({ field }) => (
                      <UniversalSearchableDropdown
                        options={currencyOptions}
                        value={field.value || ''}
                        onChange={(val) => {
                          const next = val ? String(val) : '';
                          field.onChange(next);
                          if (!exchangeCurrencyId && next) {
                            setValue('exchange_currency_id', next);
                          }
                          if (next && next === String(exchangeCurrencyId)) {
                            setValue('exchange_rate', '1.000');
                          }
                        }}
                        loading={loadingUtils}
                        placeholder="Select currency..."
                        isInvalid={Boolean(errors.purchase_currency_id)}
                      />
                    )}
                  />
                  {errors.purchase_currency_id?.message && (
                    <div className="text-danger fs-12 mt-1">
                      {errors.purchase_currency_id.message}
                    </div>
                  )}
                </Col>

                <Col md={4}>
                  <Form.Label className="fw-semibold">
                    Exchange Currency <span className="text-danger">*</span>
                  </Form.Label>
                  <Controller
                    control={control}
                    name="exchange_currency_id"
                    render={({ field }) => (
                      <UniversalSearchableDropdown
                        options={currencyOptions}
                        value={field.value || ''}
                        onChange={(val) => {
                          const next = val ? String(val) : '';
                          field.onChange(next);
                          if (next && next === String(purchaseCurrencyId)) {
                            setValue('exchange_rate', '1.000');
                          }
                        }}
                        loading={loadingUtils}
                        placeholder="Select exchange currency..."
                        isInvalid={Boolean(errors.exchange_currency_id)}
                      />
                    )}
                  />
                  {errors.exchange_currency_id?.message && (
                    <div className="text-danger fs-12 mt-1">
                      {errors.exchange_currency_id.message}
                    </div>
                  )}
                </Col>

                <Col md={4}>
                  <RHFNumberInput
                    name="exchange_rate"
                    label="Exchange Rate"
                    step="0.001"
                    min="0.001"
                    required
                  />
                </Col>

                <Col md={isEmployeeSettled ? 6 : 4}>
                  <RHFNumberInput
                    name="default_value_added_tax_percentage"
                    label="Default VAT %"
                    step="0.001"
                    min="0"
                  />
                </Col>

                {!isEmployeeSettled && (
                  <>
                    <Col md={4}>
                      <RHFNumberInput
                        name="default_advance_income_tax_percentage"
                        label="Default AIT %"
                        step="0.001"
                        min="0"
                      />
                    </Col>
                    <Col md={4}>
                      <RHFNumberInput
                        name="advance_recovery_percent"
                        label="Advance Recovery %"
                        placeholder="Optional (0-100)"
                        step="0.01"
                        min="0"
                        max="100"
                      />
                    </Col>
                  </>
                )}

                <Col md={isEmployeeSettled ? 6 : 12}>
                  <RHFTextarea
                    name="remarks"
                    label="Remarks"
                    rows={2}
                    placeholder="Optional internal remarks or instructions..."
                  />
                </Col>
              </Row>
            </Card.Body>
          </Card>

          {/* 3. Shop Bills (Employee Reimbursement Flow 2) */}
          {isEmployeeSettled && (
            <Card className="border shadow-none mb-3">
              <Card.Header className="bg-light-subtle py-2 px-3">
                <div className="fw-semibold text-dark d-flex align-items-center gap-1">
                  <IconifyIcon
                    icon="solar:bill-list-broken"
                    className="text-primary fs-18"
                  />
                  Shop Bills & Cash Memos{' '}
                  <span className="text-danger">*</span>
                </div>
              </Card.Header>
              <Card.Body className="p-3">
                {errors.shop_bills?.message && (
                  <Alert variant="danger" className="py-2 mb-3 fs-13">
                    {errors.shop_bills.message}
                  </Alert>
                )}
                <ShopBillsEditor
                  bills={shopBills}
                  onChange={(nextBills) =>
                    setValue('shop_bills', nextBills, {
                      shouldValidate: true,
                      shouldDirty: true,
                    })
                  }
                  shopOptions={supplierOptions}
                  onShopCreated={(newShop) => {
                    if (newShop?.value) {
                      setExtraShops((prev) => [newShop, ...prev]);
                      queryClient.invalidateQueries({
                        queryKey: ['po-create-utils', companyId],
                      });
                    }
                  }}
                  lineItems={lineItems}
                  currencySymbol={selectedCurrencySymbol}
                  lineSubtotal={computeLineSubtotal}
                />
              </Card.Body>
            </Card>
          )}

          {/* 4. Line Items + Adjustments + Summary */}
          <PoLineArrayEditor
            isDirect={isDirect}
            isEmployeeSettled={isEmployeeSettled}
            itemOptions={itemOptions}
            uomOptions={uomOptions}
            currencyOptions={currencyOptions}
            employeeOptions={employeeOptions}
            loadingSourceLines={loadingSourceLines}
            companyId={companyId}
          />

          {/* 5. Terms & Conditions */}
          <Card className="border shadow-none">
            <Card.Header className="bg-light-subtle py-2 px-3">
              <div className="fw-semibold text-dark d-flex align-items-center gap-1">
                <IconifyIcon
                  icon="solar:document-text-broken"
                  className="text-primary fs-18"
                />
                Terms & Conditions
              </div>
            </Card.Header>
            <Card.Body className="p-3">
              <PurchaseOrderTermsCard
                asCard={false}
                required
                companyId={companyId}
                termsOptions={termsOptions}
                selectedTemplateId={termsId}
                termsText={termsText}
                isInvalidTemplate={Boolean(errors.terms_and_conditions_id)}
                isInvalidText={Boolean(errors.terms_and_conditions_text)}
                templateError={errors.terms_and_conditions_id?.message}
                textError={errors.terms_and_conditions_text?.message}
                onTemplateChange={(nextId, nextText) => {
                  setValue('terms_and_conditions_id', nextId, {
                    shouldValidate: true,
                    shouldDirty: true,
                  });
                  if (typeof nextText === 'string') {
                    setValue('terms_and_conditions_text', nextText, {
                      shouldValidate: true,
                      shouldDirty: true,
                    });
                  }
                }}
                onTextChange={(html) =>
                  setValue('terms_and_conditions_text', html, {
                    shouldValidate: true,
                    shouldDirty: true,
                  })
                }
                onTemplateCreated={() => {
                  queryClient.invalidateQueries({
                    queryKey: ['po-create-utils', companyId],
                  });
                }}
              />
            </Card.Body>
          </Card>
        </>
      )}
    </CrudModal>
  );
};

export default CreatePurchaseOrderModal;
