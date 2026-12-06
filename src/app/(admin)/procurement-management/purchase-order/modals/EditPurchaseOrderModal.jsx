'use client';

import React, { useEffect, useMemo } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Row, Col, Card, Form } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFDatePicker,
  RHFNumberInput,
  RHFTextInput,
  RHFTextarea,
  UniversalSearchableDropdown,
  showToast,
} from '@/core';
import {
  fetchAllPoUtilsBlock,
  purchaseOrderApi,
} from '../utils/purchaseOrderApi';
import { round3 } from '../utils/poCalculations';
import {
  EDIT_PO_SCHEMA,
  SETTLE_EMPLOYEE,
  getEditPoDefaults,
  toEditPoPayload,
} from '../config/form.config';
import {
  mapCurrencyOptions,
  mapEmployeeOptions,
  mapSupplierOptions,
  mapTermsOptions,
} from '../utils/poOptionMappers';
import PoAdjustmentsEditor from './PoAdjustmentsEditor';
import PurchaseOrderTermsCard from './PurchaseOrderTermsCard';

const EditPurchaseOrderModal = ({
  show = false,
  onHide = () => {},
  record = null,
  onSubmit = null,
  submitting = false,
  onSuccess = null,
  guideId = 'purchase-order/detail.edit',
}) => {
  const queryClient = useQueryClient();
  const companyId =
    record?.company || record?.company_id || record?.company_obj?.id || '';
  const isEmployeeSettled = record?.settlement_mode === SETTLE_EMPLOYEE;
  const lineCount = Array.isArray(record?.line_items)
    ? record.line_items.length
    : 0;
  const linesEditable = Boolean(record?.can_edit && lineCount > 0);

  const form = useForm({
    resolver: zodResolver(EDIT_PO_SCHEMA),
    defaultValues: getEditPoDefaults(null),
    mode: 'onBlur',
  });

  const {
    control,
    register,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = form;

  useEffect(() => {
    if (!show || !record) return;
    reset(getEditPoDefaults(record));
  }, [show, record, reset]);

  const purchaseCurrencyId =
    useWatch({ control, name: 'purchase_currency_id' }) || '';
  const exchangeCurrencyId =
    useWatch({ control, name: 'exchange_currency_id' }) || '';
  const watchedAdjustments = useWatch({ control, name: 'adjustments' }) || [];
  const termsId = useWatch({ control, name: 'terms_and_conditions_id' }) || '';
  const termsText =
    useWatch({ control, name: 'terms_and_conditions_text' }) || '';

  const { data: utilsData, isLoading: loadingUtils } = useQuery({
    queryKey: ['po-edit-utils', companyId],
    enabled: Boolean(show && companyId),
    staleTime: 60_000,
    queryFn: async () => {
      const [suppliers, currencies, employees, terms] = await Promise.all([
        fetchAllPoUtilsBlock(companyId, 'suppliers'),
        fetchAllPoUtilsBlock(companyId, 'currencies'),
        fetchAllPoUtilsBlock(companyId, 'employees'),
        fetchAllPoUtilsBlock(companyId, 'terms_and_conditions'),
      ]);
      return {
        supplierOptions: mapSupplierOptions(suppliers),
        currencyOptions: mapCurrencyOptions(currencies),
        employeeOptions: mapEmployeeOptions(employees),
        termsOptions: mapTermsOptions(terms),
      };
    },
  });

  const supplierOptions = utilsData?.supplierOptions || [];
  const currencyOptions = utilsData?.currencyOptions || [];
  const employeeOptions = utilsData?.employeeOptions || [];
  const termsOptions = utilsData?.termsOptions || [];

  const selectedCurrencySymbol = useMemo(() => {
    const found = currencyOptions.find(
      (c) => String(c.value) === String(purchaseCurrencyId)
    );
    return (
      found?.symbol ||
      found?.code ||
      record?.purchase_currency_symbol ||
      record?.purchase_currency_code ||
      ''
    );
  }, [currencyOptions, purchaseCurrencyId, record]);

  const handleValidSubmit = async (values) => {
    if (!record?.id) return;

    // Optional propagation of default VAT / AIT rates onto existing editable lines
    if (linesEditable && (values.apply_vat_to_lines || values.apply_ait_to_lines)) {
      const linePatch = {};
      if (values.apply_vat_to_lines) {
        linePatch.value_added_tax_percentage = round3(
          values.default_value_added_tax_percentage || 0
        ).toFixed(3);
      }
      if (values.apply_ait_to_lines && !isEmployeeSettled) {
        linePatch.advance_income_tax_percentage = round3(
          values.default_advance_income_tax_percentage || 0
        ).toFixed(3);
      }
      if (Object.keys(linePatch).length > 0) {
        await Promise.all(
          (record.line_items || []).map((line) =>
            purchaseOrderApi.updateLineItem(line.id, linePatch)
          )
        );
      }
    }

    const payload = toEditPoPayload(values, record);
    if (onSubmit) {
      await onSubmit(payload);
    } else {
      await purchaseOrderApi.update(record.id, payload);
      showToast('Purchase Order updated successfully.', 'success');
      onSuccess?.();
      onHide?.();
    }
  };

  const busy = Boolean(submitting || isSubmitting);

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Edit Purchase Order ${record?.po_no ? `— ${record.po_no}` : ''}`}
      size="xl"
      dialogClassName="po-edit-modal"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={busy}
      submitLabel="Save Changes"
      guideId={guideId}
    >
      <Card className="border shadow-none mb-3">
        <Card.Header className="bg-light-subtle py-2 px-3">
          <div className="fw-semibold text-dark d-flex align-items-center gap-1">
            <IconifyIcon
              icon="solar:pen-new-square-broken"
              className="text-primary fs-18"
            />
            Header, Delivery & Financial Settings
          </div>
        </Card.Header>
        <Card.Body className="p-3">
          <Row className="g-3">
            {!isEmployeeSettled && (
              <Col md={4}>
                <Form.Label className="fw-semibold">Supplier</Form.Label>
                <Controller
                  control={control}
                  name="supplier_id"
                  render={({ field }) => (
                    <UniversalSearchableDropdown
                      options={supplierOptions}
                      value={field.value || ''}
                      onChange={(val) => field.onChange(val ? String(val) : '')}
                      loading={loadingUtils}
                      placeholder="Select supplier..."
                      isInvalid={Boolean(errors.supplier_id)}
                    />
                  )}
                />
              </Col>
            )}

            <Col md={4}>
              <RHFDatePicker
                name="expected_delivery_date"
                label="Expected Delivery Date"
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
                    onChange={(val) => field.onChange(val ? String(val) : '')}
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

            <Col md={isEmployeeSettled ? 12 : 8}>
              <RHFTextInput
                name="delivery_address"
                label="Delivery Address"
                placeholder="Enter warehouse / site delivery address"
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
              {linesEditable && (
                <Form.Check
                  type="checkbox"
                  id="po-edit-apply-vat"
                  className="mt-1 fs-12 text-muted"
                  label={`Apply this VAT % to all ${lineCount} line item${lineCount === 1 ? '' : 's'}`}
                  {...register('apply_vat_to_lines')}
                />
              )}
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
                  {linesEditable && (
                    <Form.Check
                      type="checkbox"
                      id="po-edit-apply-ait"
                      className="mt-1 fs-12 text-muted"
                      label={`Apply this AIT % to all ${lineCount} line item${lineCount === 1 ? '' : 's'}`}
                      {...register('apply_ait_to_lines')}
                    />
                  )}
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

      <div className="mb-3">
        <PoAdjustmentsEditor
          rows={watchedAdjustments}
          onChange={(nextRows) =>
            setValue('adjustments', nextRows, {
              shouldValidate: true,
              shouldDirty: true,
            })
          }
          linesTotal={
            record?.lines_total != null ? Number(record.lines_total) : null
          }
          currency={selectedCurrencySymbol}
        />
        {errors.adjustments?.message && (
          <div className="text-danger fs-12 mt-1">
            {errors.adjustments.message}
          </div>
        )}
      </div>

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
                queryKey: ['po-edit-utils', companyId],
              });
            }}
          />
        </Card.Body>
      </Card>
    </CrudModal>
  );
};

export default EditPurchaseOrderModal;
