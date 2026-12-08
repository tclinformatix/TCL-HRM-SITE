'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  GLPreviewPanel,
  RHFDatePicker,
  RHFNumberInput,
  RHFTextarea,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  todayDhaka,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import useDependencyDropdowns from '@/hooks/useDependencyDropdowns';
import { raBillApi } from '../../../../utils/constructionApi';
import { buildRaPaymentGlLines } from '../../../../_shared/constructionGl';
import { payRaSchema } from '../../../../ra/[id]/config/form.config';

const PayRaModal = ({
  show = false,
  onHide = () => {},
  company = '',
  companyId = '',
  ra = null,
  onSaved,
}) => {
  const { companyId: scopeCompanyId } = useWorkspaceScope();
  const resolvedCompany = company || companyId || scopeCompanyId || ra?.company || '';

  const form = useForm({
    resolver: zodResolver(payRaSchema),
    defaultValues: {
      bank_account: '',
      ap_account: '',
      payment_method: 'EFT',
      currency: '',
      cost_center: '',
      amount: '',
      payment_date: todayDhaka(),
      narration: '',
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const bankAccountVal = useWatch({ control, name: 'bank_account' }) || '';
  const apAccountVal = useWatch({ control, name: 'ap_account' }) || '';
  const currencyVal = useWatch({ control, name: 'currency' }) || '';
  const costCenterVal = useWatch({ control, name: 'cost_center' }) || '';
  const paymentMethodVal = useWatch({ control, name: 'payment_method' }) || 'EFT';
  const amountVal = useWatch({ control, name: 'amount' });

  const { options, fetchers } = useDependencyDropdowns(
    raBillApi.getUtils,
    {
      company: {
        value: show ? resolvedCompany : '',
        queryParamKey: 'company_id',
      },
      bank_account: {
        dependsOn: 'company',
        apiKey: 'bank_account',
        value: bankAccountVal,
        valueKey: 'id',
        labelKey: (b) => `${b.account_number} — ${b.account_name}`,
      },
      ap_account: {
        dependsOn: 'company',
        apiKey: 'account',
        value: apAccountVal,
        valueKey: 'id',
        labelKey: (a) => `${a.code} — ${a.name}`,
      },
      currency: {
        dependsOn: 'company',
        apiKey: 'currency',
        value: currencyVal,
        valueKey: 'id',
        labelKey: (c) => `${c.code} (${c.symbol})`,
      },
      cost_center: {
        dependsOn: 'company',
        apiKey: 'cost_center',
        value: costCenterVal,
        valueKey: 'id',
        labelKey: 'cost_center_name',
      },
      payment_method: {
        apiKey: 'static',
        responseKey: 'payment_method',
        value: paymentMethodVal,
        valueKey: 'id',
        labelKey: 'name',
      },
    },
    { syncUrl: false }
  );

  const initializedKeyRef = useRef(null);
  useEffect(() => {
    if (!show || !ra?.id) {
      initializedKeyRef.current = null;
      return;
    }
    const key = `pay:${ra.id}`;
    if (initializedKeyRef.current === key) return;
    initializedKeyRef.current = key;

    reset({
      amount: ra.net_payable_amount != null ? String(ra.net_payable_amount) : '',
      payment_date: todayDhaka(),
      payment_method: 'EFT',
      bank_account: '',
      ap_account: '',
      currency: '',
      cost_center: '',
      narration: '',
    });
  }, [show, ra, reset]);

  const glLines = useMemo(() => buildRaPaymentGlLines(amountVal), [amountVal]);

  const handleValidSubmit = async (vals) => {
    try {
      await raBillApi.pay(ra.id, {
        bank_account: vals.bank_account,
        payment_date: vals.payment_date,
        amount: vals.amount ? Number(vals.amount) : null,
        ap_account: vals.ap_account || null,
        payment_method: vals.payment_method || 'EFT',
        currency: vals.currency || null,
        cost_center: vals.cost_center || null,
        narration: vals.narration || null,
      });
      showToast('Payment posted — RA bill paid successfully.', 'success');
      onSaved?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to post payment.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Pay Subcontractor RA Bill"
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Pay"
      submitVariant="success"
      submitting={isSubmitting}
    >
      <GLPreviewPanel
        lines={glLines}
        title="GL Preview — payment"
        note="Creates a real payment ledger entry (Dr AP / Cr Cash or Bank Account)."
      />
      <Row className="g-3 mt-1">
        <Col md={6}>
          <Form.Label className="fs-12 fw-semibold mb-1">
            Bank Account <span className="text-danger">*</span>
          </Form.Label>
          <Controller
            control={control}
            name="bank_account"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.bank_account || []}
                fetchOptions={fetchers.bank_account}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select bank account"
                showIcon={false}
              />
            )}
          />
          {errors.bank_account?.message && (
            <div className="text-danger fs-11 mt-1">
              {errors.bank_account.message}
            </div>
          )}
        </Col>
        <Col md={6}>
          <Form.Label className="fs-12 fw-semibold mb-1">
            AP Control Account (override)
          </Form.Label>
          <Controller
            control={control}
            name="ap_account"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.ap_account || []}
                fetchOptions={fetchers.ap_account}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Defaults to company config AP"
                showIcon={false}
              />
            )}
          />
        </Col>
        <Col md={6}>
          <Form.Label className="fs-12 fw-semibold mb-1">
            Payment Method
          </Form.Label>
          <Controller
            control={control}
            name="payment_method"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.payment_method || []}
                fetchOptions={fetchers.payment_method}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select payment method"
                showIcon={false}
              />
            )}
          />
        </Col>
        <Col md={6}>
          <Form.Label className="fs-12 fw-semibold mb-1">Currency</Form.Label>
          <Controller
            control={control}
            name="currency"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.currency || []}
                fetchOptions={fetchers.currency}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Select currency"
                showIcon={false}
              />
            )}
          />
        </Col>
        <Col md={6}>
          <Form.Label className="fs-12 fw-semibold mb-1">
            Cost Center (override)
          </Form.Label>
          <Controller
            control={control}
            name="cost_center"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={options.cost_center || []}
                fetchOptions={fetchers.cost_center}
                value={field.value || ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Defaults to package's cost center"
                showIcon={false}
              />
            )}
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput name="amount" label="Amount" required step="0.001" />
        </Col>
        <Col md={6}>
          <RHFDatePicker name="payment_date" label="Payment Date" required />
        </Col>
        <Col md={12}>
          <RHFTextarea
            name="narration"
            label="Narration"
            rows={2}
            placeholder="Payment description..."
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default PayRaModal;
