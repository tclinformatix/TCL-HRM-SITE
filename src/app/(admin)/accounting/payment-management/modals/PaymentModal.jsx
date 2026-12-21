'use client';

import { useState, useEffect, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Form, Alert, Row, Col } from 'react-bootstrap';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import {
  CrudModal,
  GLPreviewPanel,
  GlobalDropdown,
  IconifyIcon,
  RHFCompanyField,
  RHFDatePicker,
  RHFDropdown,
  RHFNumberInput,
  RHFTextInput,
  RHFTextarea,
  UniversalSearchableDropdown,
  addMoney,
  formatAmount,
  handleFormError,
  readEventValue,
  subMoney,
  todayDhaka,
  useCompanySolver,
  zodResolver,
} from '@/core';
import AllocationModal from './AllocationModal';
import VendorSettlementPanel from '../components/VendorSettlementPanel';
import { paymentApi } from '../utils/paymentApi';
import { fmt, PAYMENT_TYPES, PAYMENT_METHODS } from '../utils/helper';

const PAYMENT_MODAL_SCHEMA = z
  .object({
    company: z.string().optional().default(''),
    payment_type: z.string().min(1, 'Payment type is required'),
    payment_method: z.string().min(1, 'Payment method is required'),
    bank_account: z.string().min(1, 'Bank account is required.'),
    payment_date: z.string().min(1, 'Payment date is required'),
    supplier: z.string().optional().default(''),
    payee_employee: z.string().optional().default(''),
    payee_name: z.string().optional().default(''),
    ap_account: z.string().optional().default(''),
    ait_account: z.string().optional().default(''),
    withheld_ait: z.union([z.number(), z.string()]).optional().default(''),
    cost_center: z.string().optional().default(''),
    cheque_book: z.string().optional().default(''),
    cheque_project: z.string().optional().default(''),
    cheque_date: z.string().optional().default(''),
    cheque_number: z.string().optional().default(''),
    amount: z.union([z.number(), z.string()]).optional().default(''),
    narration: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.payment_type === 'VENDOR' && !data.supplier) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Select a supplier for a vendor payment.',
        path: ['supplier'],
      });
    }
    if (data.payment_type === 'EMPLOYEE' && !data.payee_employee) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Select the employee being paid.',
        path: ['payee_employee'],
      });
    }
    if (data.payment_method === 'CHEQUE' && !data.cheque_book) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Select a cheque book to write the cheque on.',
        path: ['cheque_book'],
      });
    }
    if (data.payment_method === 'CHEQUE' && !data.cheque_project) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Select a project for the cheque.',
        path: ['cheque_project'],
      });
    }
  });

const getEmptyDefaults = (initialCompany = '') => ({
  company: initialCompany ? String(initialCompany) : '',
  payment_type: 'VENDOR',
  payment_method: 'EFT',
  bank_account: '',
  payment_date: todayDhaka(),
  supplier: '',
  payee_employee: '',
  payee_name: '',
  ap_account: '',
  ait_account: '',
  withheld_ait: '',
  cost_center: '',
  cheque_book: '',
  cheque_project: '',
  cheque_date: '',
  cheque_number: '',
  amount: '',
  narration: '',
});

/**
 * Create a payment. Built on Arch D `CrudModal` + RHF + Zod + autonomous `RHFCompanyField`
 * + `GLPreviewPanel` + exact fixed-point money helpers (`addMoney`/`subMoney`).
 */
const PaymentModal = ({
  show,
  companyId: propCompanyId,
  companies: propCompanies,
  onHide,
  onSaved,
  onSubmit,
  submitting: externalSubmitting = false,
  guideId,
}) => {
  const form = useForm({
    resolver: zodResolver(PAYMENT_MODAL_SCHEMA),
    defaultValues: getEmptyDefaults(propCompanyId),
  });

  const { control, reset, setValue } = form;
  const watchedCompany = useWatch({ control, name: 'company' });
  const paymentType = useWatch({ control, name: 'payment_type' });
  const paymentMethod = useWatch({ control, name: 'payment_method' });
  const bankAccount = useWatch({ control, name: 'bank_account' });
  const paymentDate = useWatch({ control, name: 'payment_date' });
  const watchedAmount = useWatch({ control, name: 'amount' });
  const watchedAit = useWatch({ control, name: 'withheld_ait' });

  const { companies, loading: companiesLoading, companyId: solvedCompanyId } = useCompanySolver({
    utilsApi: () => paymentApi.lookups.companies(),
    companies: propCompanies,
    companyId: propCompanyId,
    setValue,
    name: 'company',
    autoSelectSingle: true,
    enabled: show,
  });

  const companyId = watchedCompany || propCompanyId || solvedCompanyId || '';

  const [supplier, setSupplier] = useState(null);
  const [employee, setEmployee] = useState(null);
  const [relatedPo, setRelatedPo] = useState(null);
  const [allocations, setAllocations] = useState([]);
  const [showAlloc, setShowAlloc] = useState(false);
  const [settlement, setSettlement] = useState(null);
  const [settleMeta, setSettleMeta] = useState({});
  const [internalBusy, setInternalBusy] = useState(false);
  const [error, setError] = useState('');

  const busy = externalSubmitting || internalBusy;
  const isVendor = paymentType === 'VENDOR';
  const isEmployee = paymentType === 'EMPLOYEE';
  const isCheque = paymentMethod === 'CHEQUE';

  useEffect(() => {
    if (!show) return;
    reset(getEmptyDefaults(propCompanyId || form.getValues('company') || ''));
    setSupplier(null);
    setAllocations([]);
    setSettlement(null);
    setSettleMeta({});
    setError('');
    setEmployee(null);
    setRelatedPo(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  const bankAccountDeps = useMemo(
    () => ({ bank_account: bankAccount || '' }),
    [bankAccount]
  );
  const employeeDeps = useMemo(
    () => ({ employee: employee?.id || '' }),
    [employee?.id]
  );

  const { data: employeeBalance = null } = useQuery({
    queryKey: ['payment-employee-balance', companyId, employee?.id],
    queryFn: () => paymentApi.lookups.employeeBalance(companyId, employee.id).catch(() => null),
    enabled: Boolean(show && isEmployee && companyId && employee?.id),
  });

  const effectiveAmount = isVendor ? Number(settlement?.amount || 0) : Number(watchedAmount || 0);
  const advanceAmount = isVendor ? Number(settlement?.advance_amount || 0) : 0;
  const billsAmount = isVendor ? subMoney(effectiveAmount, advanceAmount, 3) : 0;
  const withheldAit = Number(watchedAit || 0);
  const netAmount = subMoney(effectiveAmount, withheldAit, 3);
  const billsWithAit = useMemo(
    () => (isVendor ? settlement?.billsWithAit || [] : []),
    [isVendor, settlement]
  );

  // Build Arch D GLPreviewPanel double-entry preview lines
  const glPreviewLines = useMemo(() => {
    if (!isVendor) return [];
    const gross = addMoney(billsAmount, advanceAmount, 2);
    if (gross <= 0) return [];
    const lines = [];
    if (billsAmount > 0) {
      lines.push({
        account_name: 'Accounts Payable (per bill cost center)',
        debit: billsAmount,
        credit: 0,
      });
    }
    if (advanceAmount > 0) {
      lines.push({
        account_name: 'Advance to Suppliers',
        debit: advanceAmount,
        credit: 0,
      });
    }
    lines.push({
      account_name: 'Bank',
      debit: 0,
      credit: subMoney(gross, withheldAit, 2),
    });
    if (withheldAit > 0) {
      lines.push({
        account_name: 'AIT Payable',
        debit: 0,
        credit: withheldAit,
      });
    }
    return lines;
  }, [isVendor, billsAmount, advanceAmount, withheldAit]);

  const handleValidSubmit = async (values) => {
    setError('');
    if (
      isVendor &&
      settleMeta.mode === 'FIFO' &&
      settleMeta.leftover > 0 &&
      settleMeta.leftoverChoice !== 'ADVANCE'
    ) {
      setError('Decide what happens to the leftover: pay it as an advance, or reduce the amount.');
      return;
    }
    if (isVendor && !settlement?.allocations?.length && !(settlement?.advance_amount > 0)) {
      setError('Allocate the payment to vendor bills, or pay it as an advance.');
      return;
    }
    if (isVendor && advanceAmount > 0 && settlement?.allocations?.length && withheldAit > 0) {
      setError(
        'AIT cannot be split between bills and an advance. Pay the advance as its own payment.'
      );
      return;
    }
    if (billsWithAit.length && withheldAit > 0) {
      setError(
        `AIT was already withheld on ${billsWithAit.join(', ')}. Do not withhold it again on the payment.`
      );
      return;
    }
    if (effectiveAmount <= 0) {
      setError('Payment amount must be greater than zero.');
      return;
    }
    if (withheldAit >= effectiveAmount) {
      setError('Withheld AIT must be less than the payment amount.');
      return;
    }
    if (isCheque && Math.abs(netAmount * 100 - Math.round(netAmount * 100)) > 1e-6) {
      setError(`A cheque carries at most 2 decimals, but the net amount is ${netAmount.toFixed(3)}.`);
      return;
    }

    const payload = {
      payment_type: values.payment_type,
      payment_method: values.payment_method,
      bank_account: values.bank_account,
      payment_date: values.payment_date,
      narration: values.narration || '',
      cost_center: values.cost_center || null,
      withheld_ait: values.withheld_ait || 0,
      ait_account: values.ait_account || null,
      amount: effectiveAmount,
    };

    if (isCheque) {
      payload.cheque_book = values.cheque_book;
      payload.cheque_project = values.cheque_project;
      payload.cheque_date = values.cheque_date || values.payment_date;
      if (values.cheque_number) payload.cheque_number = values.cheque_number;
    }

    if (isVendor) {
      payload.supplier = supplier?.id || values.supplier;
      payload.allocations = settlement.allocations;
      payload.advance_amount = settlement.advance_amount || 0;
      payload.advance_purchase_order = settlement.advance_purchase_order;
      payload.advance_project = settlement.advance_project;
      payload.advance_over_cap_reason = settlement.advance_over_cap_reason;
      payload.allocation_strategy = settlement.allocation_strategy;
      payload.allocation_criteria = settlement.allocation_criteria;
    } else if (isEmployee) {
      payload.payee_employee = employee?.id || values.payee_employee;
      payload.related_purchase_order = relatedPo?.id || null;
      payload.payee_name = values.payee_name || employee?.name || '';
      payload.ap_account = values.ap_account || null;
    } else {
      payload.payee_name = values.payee_name || '';
      payload.ap_account = values.ap_account || null;
    }

    try {
      setInternalBusy(true);
      if (typeof onSubmit === 'function') {
        await onSubmit(payload, form);
      } else {
        const created = await paymentApi.payments.create(payload);
        onSaved?.(created?.data ?? created);
      }
    } catch (err) {
      setError(err?.message || 'Failed to create payment');
      handleFormError(err, form, 'Failed to create payment.');
    } finally {
      setInternalBusy(false);
    }
  };

  return (
    <>
      <CrudModal
        show={show}
        onHide={() => !busy && onHide?.()}
        title="New Payment"
        size="xl"
        form={form}
        onSubmit={handleValidSubmit}
        submitting={busy}
        submitLabel="Create Payment"
        submitIcon="solar:diskette-broken"
        submitDisabled={!companyId}
        guideId={guideId}
        extraFooterContent={
          <span className="fw-semibold font-monospace">Total: {fmt(effectiveAmount)}</span>
        }
      >
        {error && <Alert variant="danger">{error}</Alert>}

        <Row className="g-3">
          {!propCompanyId && (
            <RHFCompanyField
              name="company"
              col={12}
              companies={companies}
              loading={companiesLoading}
              resetFieldsOnChange={[
                'bank_account',
                'supplier',
                'payee_employee',
                'ap_account',
                'ait_account',
                'cost_center',
                'cheque_book',
                'cheque_project',
              ]}
              onValueChange={() => {
                setSupplier(null);
                setAllocations([]);
                setSettlement(null);
                setEmployee(null);
                setRelatedPo(null);
              }}
              disabled={busy}
            />
          )}

          <Col md={4}>
            <Controller
              name="payment_type"
              control={control}
              render={({ field, fieldState: { error: fe } }) => (
                <UniversalSearchableDropdown
                  label="Payment Type"
                  required
                  name="payment_type"
                  value={field.value}
                  options={PAYMENT_TYPES}
                  onChange={(e) => field.onChange(readEventValue(e))}
                  isClearable={false}
                  showIcon={false}
                  isInvalid={Boolean(fe)}
                  errorMessage={fe?.message}
                />
              )}
            />
          </Col>

          <Col md={4}>
            <Controller
              name="payment_method"
              control={control}
              render={({ field, fieldState: { error: fe } }) => (
                <UniversalSearchableDropdown
                  label="Method"
                  required
                  name="payment_method"
                  value={field.value}
                  options={PAYMENT_METHODS}
                  onChange={(e) => {
                    field.onChange(readEventValue(e));
                    setValue('cheque_book', '');
                    setValue('cheque_project', '');
                    setValue('cheque_number', '');
                  }}
                  isClearable={false}
                  showIcon={false}
                  isInvalid={Boolean(fe)}
                  errorMessage={fe?.message}
                />
              )}
            />
          </Col>

          <Col md={4}>
            <RHFDatePicker name="payment_date" label="Payment Date" required />
          </Col>

          <Col md={6}>
            <RHFDropdown
              name="bank_account"
              type="erp_acc_cash_bank_account"
              label="Bank Account"
              utilsApi={paymentApi.lookups.getUtils}
              companyId={companyId}
              required
              resetFieldsOnChange={['cheque_book']}
              placeholder="Select bank account"
              emptyPlaceholder="No active bank accounts"
            />
          </Col>

          {isCheque && (
            <Col xs={12}>
              <div className="border rounded p-3 bg-light-subtle">
                <div className="small text-muted mb-2">
                  <IconifyIcon icon="solar:bill-check-broken" className="me-1" />
                  The cheque is written on the next available leaf of the chosen book — no need to
                  pre-create it.
                </div>
                {effectiveAmount > 0 && (
                  <div className="small mb-2">
                    Cheque amount:{' '}
                    <strong className="font-monospace">{formatAmount(netAmount)}</strong>
                    {withheldAit > 0 && (
                      <span className="text-muted">
                        {' '}
                        (payment {formatAmount(effectiveAmount)} less {formatAmount(withheldAit)}{' '}
                        AIT withheld)
                      </span>
                    )}
                  </div>
                )}
                <Row className="g-3">
                  <Col md={6}>
                    <RHFDropdown
                      name="cheque_book"
                      type="erp_acc_cheque_book"
                      label="Cheque Book"
                      utilsApi={paymentApi.lookups.getUtils}
                      companyId={companyId}
                      dependencies={bankAccountDeps}
                      required
                      disabled={!bankAccount}
                      placeholder={
                        bankAccount ? 'Select a cheque book' : 'Select a bank account first'
                      }
                      emptyPlaceholder="No active cheque books with free leaves"
                    />
                  </Col>
                  <Col md={6}>
                    <RHFDropdown
                      name="cheque_project"
                      type="erp_acc_project"
                      label="Project"
                      utilsApi={paymentApi.lookups.getUtils}
                      companyId={companyId}
                      required
                      placeholder="Select a project"
                    />
                  </Col>
                  <Col md={6}>
                    <RHFDatePicker
                      name="cheque_date"
                      label="Cheque Date"
                      placeholder={paymentDate || todayDhaka()}
                    />
                  </Col>
                  <Col md={6}>
                    <RHFTextInput
                      name="cheque_number"
                      label="Cheque Number"
                      placeholder="Auto from next leaf if blank"
                    />
                  </Col>
                </Row>
              </div>
            </Col>
          )}

          {isVendor ? (
            <>
              <Col md={6}>
                <RHFDropdown
                  name="supplier"
                  type="erp_acc_supplier"
                  label="Supplier"
                  utilsApi={paymentApi.lookups.getUtils}
                  companyId={companyId}
                  required
                  placeholder="Select a supplier"
                  emptyPlaceholder="No active vendors"
                  onValueChange={(val, opt) => {
                    setSupplier(val ? { id: val, name: opt?.label } : null);
                    setAllocations([]);
                  }}
                />
              </Col>
              <Col xs={12}>
                <VendorSettlementPanel
                  companyId={companyId}
                  supplier={supplier}
                  manualAllocations={allocations}
                  onOpenManualPicker={() => setShowAlloc(true)}
                  onChange={(result, meta) => {
                    setSettlement(result);
                    setSettleMeta(meta || {});
                  }}
                />
              </Col>
            </>
          ) : isEmployee ? (
            <>
              <Col md={6}>
                <RHFDropdown
                  name="payee_employee"
                  type="erp_acc_employee"
                  label="Employee"
                  utilsApi={paymentApi.lookups.getUtils}
                  companyId={companyId}
                  required
                  placeholder="Select the employee"
                  emptyPlaceholder="No employees found"
                  onValueChange={(val, opt) => {
                    setEmployee(val ? { id: val, name: opt?.label } : null);
                    setRelatedPo(null);
                  }}
                />
              </Col>
              <Col md={6}>
                <GlobalDropdown
                  name="related_purchase_order"
                  type="erp_acc_employee_po"
                  label="Related purchase (optional)"
                  utilsApi={paymentApi.lookups.getUtils}
                  companyId={companyId}
                  dependencies={employeeDeps}
                  value={relatedPo?.id || ''}
                  onChange={(val, opt) => {
                    setRelatedPo(val ? { id: val, name: opt?.label } : null);
                  }}
                  disabled={!companyId || !employee?.id}
                  placeholder={employee?.id ? 'Link a cash purchase' : 'Pick the employee first'}
                  emptyPlaceholder="No employee-paid purchases"
                />
                <Form.Text className="text-muted">
                  Traceability only — the balance below is what settles.
                </Form.Text>
              </Col>
              {employeeBalance && (
                <Col xs={12}>
                  <Alert
                    variant={
                      employeeBalance.company_owes_employee
                        ? 'danger'
                        : employeeBalance.employee_holds_advance
                          ? 'info'
                          : 'success'
                    }
                    className="py-2 mb-0 fs-13"
                  >
                    <IconifyIcon icon="solar:wallet-money-broken" className="me-1" />
                    {employeeBalance.company_owes_employee && (
                      <>
                        The company owes <b>{employee?.name}</b>{' '}
                        {fmt(employeeBalance.amount_to_settle)} — this payment reimburses them.
                      </>
                    )}
                    {employeeBalance.employee_holds_advance && (
                      <>
                        <b>{employee?.name}</b> already holds an advance of{' '}
                        {fmt(employeeBalance.amount_to_settle)}. A further payment adds to it.
                      </>
                    )}
                    {!employeeBalance.company_owes_employee &&
                      !employeeBalance.employee_holds_advance && (
                        <>
                          <b>{employee?.name}</b> is settled — nothing is owed either way, so this
                          payment is an advance for a purchase still to come.
                        </>
                      )}
                    {employeeBalance.note && (
                      <span className="d-block text-muted mt-1">{employeeBalance.note}</span>
                    )}
                  </Alert>
                </Col>
              )}
              <Col md={6}>
                <RHFDropdown
                  name="ap_account"
                  type="erp_acc_account"
                  label="Debit account"
                  utilsApi={paymentApi.lookups.getUtils}
                  companyId={companyId}
                  placeholder="Employee purchase account (default)"
                  emptyPlaceholder="No accounts"
                />
                <Form.Text className="text-muted">
                  Left blank, the company&apos;s employee purchase account is used.
                </Form.Text>
              </Col>
              <Col md={6}>
                <RHFNumberInput
                  name="amount"
                  label="Amount"
                  required
                  step="0.001"
                  min={0}
                  placeholder="0.000"
                />
              </Col>
            </>
          ) : (
            <>
              <Col md={6}>
                <RHFTextInput
                  name="payee_name"
                  label="Payee Name"
                  placeholder="e.g. NBR / Utility provider"
                />
              </Col>
              <Col md={6}>
                <RHFDropdown
                  name="ap_account"
                  type="erp_acc_account"
                  label="Debit (AP / Expense) Account"
                  utilsApi={paymentApi.lookups.getUtils}
                  companyId={companyId}
                  placeholder="Resolve from config…"
                />
              </Col>
              <Col md={6}>
                <RHFNumberInput
                  name="amount"
                  label="Amount"
                  required
                  step="0.001"
                  min={0}
                  placeholder="0.000"
                />
              </Col>
            </>
          )}

          <Col md={4}>
            <RHFNumberInput
              name="withheld_ait"
              label="Withheld AIT"
              step="0.001"
              min={0}
              placeholder="0.000"
              disabled={billsWithAit.length > 0}
            />
            {billsWithAit.length > 0 && (
              <Form.Text className="text-muted">
                Already withheld on {billsWithAit.join(', ')}.
              </Form.Text>
            )}
          </Col>

          <Col md={4}>
            <RHFDropdown
              name="ait_account"
              type="erp_acc_account"
              label="AIT Account"
              utilsApi={paymentApi.lookups.getUtils}
              companyId={companyId}
              placeholder="Resolve from config…"
            />
          </Col>

          <Col md={4}>
            <RHFDropdown
              name="cost_center"
              type="erp_acc_cost_center"
              label="Cost Center"
              utilsApi={paymentApi.lookups.getUtils}
              companyId={companyId}
              placeholder="—"
            />
          </Col>

          <Col xs={12}>
            <RHFTextarea name="narration" label="Narration" rows={2} />
          </Col>

          {glPreviewLines.length > 0 && (
            <Col xs={12}>
              <GLPreviewPanel
                title="Voucher Preview (Supplier-Tagged)"
                lines={glPreviewLines}
              />
            </Col>
          )}
        </Row>
      </CrudModal>

      <AllocationModal
        show={showAlloc}
        companyId={companyId}
        supplierId={supplier?.id}
        supplierName={supplier?.name}
        initialAllocations={allocations}
        onHide={() => setShowAlloc(false)}
        onApply={({ supplierId, supplierName, allocations: allocs }) => {
          setSupplier({ id: supplierId, name: supplierName });
          setValue('supplier', String(supplierId || ''), { shouldValidate: true });
          setAllocations(allocs);
          setShowAlloc(false);
        }}
      />
    </>
  );
};

export default PaymentModal;
