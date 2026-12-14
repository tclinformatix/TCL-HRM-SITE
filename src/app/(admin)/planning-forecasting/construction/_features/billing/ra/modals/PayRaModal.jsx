'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  GLPreviewPanel,
  RHFDatePicker,
  RHFDropdown,
  RHFNumberInput,
  RHFTextarea,
  handleFormError,
  showToast,
  todayDhaka,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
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
    formState: { isSubmitting },
  } = form;

  const amountVal = useWatch({ control, name: 'amount' });
  const modalCompanyId = show ? resolvedCompany : '';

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
          <RHFDropdown
            name="bank_account"
            type="construction_ra_bank_account"
            label="Bank Account"
            utilsApi={raBillApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="bank_account"
            valueKey="id"
            labelKey={(b) => `${b.account_number} — ${b.account_name}`}
            placeholder="Select bank account"
            showIcon={false}
            required
          />
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="ap_account"
            type="construction_ra_ap_account"
            label="AP Control Account (override)"
            utilsApi={raBillApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="account"
            valueKey="id"
            labelKey={(a) => `${a.code} — ${a.name}`}
            placeholder="Defaults to company config AP"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="payment_method"
            type="construction_ra_payment_method"
            label="Payment Method"
            utilsApi={raBillApi.getUtils}
            isStatic
            responseKey="payment_method"
            valueKey="id"
            labelKey="name"
            placeholder="Select payment method"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="currency"
            type="construction_ra_currency"
            label="Currency"
            utilsApi={raBillApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="currency"
            valueKey="id"
            labelKey={(c) => `${c.code} (${c.symbol})`}
            placeholder="Select currency"
            showIcon={false}
          />
        </Col>
        <Col md={6}>
          <RHFDropdown
            name="cost_center"
            type="construction_ra_cost_center"
            label="Cost Center (override)"
            utilsApi={raBillApi.getUtils}
            companyId={modalCompanyId}
            requiresCompany
            apiKey="cost_center"
            valueKey="id"
            labelKey="cost_center_name"
            placeholder="Defaults to package's cost center"
            showIcon={false}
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
