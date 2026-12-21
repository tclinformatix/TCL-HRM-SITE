'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, Badge, Col, Row } from 'react-bootstrap';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import {
  CrudModal,
  RHFCompanyField,
  RHFDatePicker,
  RHFLineItemsGrid,
  RHFNumberInput,
  RHFTextInput,
  RHFTextarea,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  subMoney,
  sumMoney,
  todayDhaka,
  useCompanySolver,
  zodResolver,
} from '@/core';
import { receiptApi } from '../utils/receiptApi';
import {
  RECEIPT_METHODS,
  RECEIPT_TYPES,
  fmt,
  toArray,
  toOpt,
} from '../utils/helper';

const RECEIPT_MODAL_SCHEMA = z
  .object({
    company: z.string().optional().default(''),
    receipt_type: z.string().min(1, 'Receipt type is required'),
    receipt_method: z.string().min(1, 'Receipt method is required'),
    bank_account: z.string().min(1, 'Bank account is required.'),
    receipt_date: z.string().min(1, 'Receipt date is required'),
    payer_subsidiary_entity: z.string().optional().default(''),
    payer_name: z.string().optional().default(''),
    ar_account: z.string().optional().default(''),
    incoming_cheque: z.string().optional().default(''),
    cost_center: z.string().optional().default(''),
    fx_rate: z.union([z.number(), z.string()]).optional().default('1'),
    amount: z.union([z.number(), z.string()]).optional().default(''),
    narration: z.string().optional().default(''),
    allocations: z
      .array(
        z.object({
          reference: z.string().optional().default(''),
          allocated_amount: z.union([z.number(), z.string()]).optional().default(''),
        })
      )
      .optional()
      .default([]),
  })
  .superRefine((data, ctx) => {
    const amount = sumMoney([data.amount], 3);
    if (amount <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Receipt amount must be greater than zero.',
        path: ['amount'],
      });
    }
    if (data.receipt_method === 'CHEQUE' && !data.incoming_cheque) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Select a cheque for a cheque receipt.',
        path: ['incoming_cheque'],
      });
    }
    const allocTotal = sumMoney(
      (data.allocations || []).filter((a) => sumMoney([a?.allocated_amount], 3) > 0),
      3,
      (a) => a?.allocated_amount ?? 0
    );
    if (subMoney(amount, allocTotal, 3) < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Allocations exceed the receipt amount.',
        path: ['allocations'],
      });
    }
  });

const getEmptyDefaults = (initialCompany = '') => ({
  company: initialCompany ? String(initialCompany) : '',
  receipt_type: 'CUSTOMER',
  receipt_method: 'EFT',
  bank_account: '',
  receipt_date: todayDhaka(),
  payer_subsidiary_entity: '',
  payer_name: '',
  ar_account: '',
  incoming_cheque: '',
  cost_center: '',
  fx_rate: '1',
  amount: '',
  narration: '',
  allocations: [],
});

/**
 * Create a receipt (AR collection). Built on Arch D `CrudModal` + RHF + Zod +
 * autonomous `RHFCompanyField` + `RHFLineItemsGrid` + fixed-point `sumMoney`/`subMoney`.
 *
 * The full amount credits the AR control / advance / deposit account resolved from
 * Treasury config; optional reference-based allocations tag which receivable(s) the
 * receipt settles. Approval happens later via the maker-checker flow on the detail page.
 */
const ReceiptModal = ({
  show,
  companyId: propCompanyId,
  companies: propCompanies,
  bankAccounts = [],
  onHide,
  onSaved,
  onSubmit,
  showAlert,
  submitting: externalSubmitting = false,
  guideId,
}) => {
  const form = useForm({
    resolver: zodResolver(RECEIPT_MODAL_SCHEMA),
    defaultValues: getEmptyDefaults(propCompanyId),
  });

  const { control, reset, setValue } = form;
  const watchedCompany = useWatch({ control, name: 'company' });
  const receiptMethod = useWatch({ control, name: 'receipt_method' });
  const watchedAmount = useWatch({ control, name: 'amount' });
  const watchedAllocations = useWatch({ control, name: 'allocations' });

  const {
    companies,
    loading: companiesLoading,
    companyId: solvedCompanyId,
  } = useCompanySolver({
    utilsApi: () => receiptApi.lookups.companies(),
    companies: propCompanies,
    companyId: propCompanyId,
    setValue,
    name: 'company',
    autoSelectSingle: true,
    enabled: show,
  });

  const companyId = watchedCompany || propCompanyId || solvedCompanyId || '';

  const [internalBusy, setInternalBusy] = useState(false);
  const [error, setError] = useState('');

  const busy = externalSubmitting || internalBusy;
  const isCheque = receiptMethod === 'CHEQUE';

  useEffect(() => {
    if (!show) return;
    reset(getEmptyDefaults(propCompanyId || form.getValues('company') || ''));
    setError('');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  const { data: lookupData } = useQuery({
    queryKey: ['receipt-modal-lookups', companyId],
    queryFn: async () => {
      const [chq, ent, banks] = await Promise.all([
        receiptApi.lookups.cheques(companyId).catch(() => []),
        receiptApi.lookups.subsidiaryEntities(companyId).catch(() => []),
        receiptApi.lookups.bankAccounts(companyId).catch(() => null),
      ]);
      const fetchedBanks = banks ? toArray(banks?.results ?? banks?.data ?? banks) : [];
      return {
        cheques: toArray(chq?.results ?? chq?.data ?? chq),
        entities: toArray(ent?.results ?? ent?.data ?? ent),
        bankAccounts: fetchedBanks.length > 0 ? fetchedBanks : null,
      };
    },
    enabled: Boolean(show && companyId),
  });

  const cheques = useMemo(() => lookupData?.cheques || [], [lookupData]);
  const entities = useMemo(() => lookupData?.entities || [], [lookupData]);
  const bankAccountsList = useMemo(
    () => (lookupData?.bankAccounts?.length ? lookupData.bankAccounts : (bankAccounts || [])),
    [lookupData, bankAccounts]
  );

  const allocationsList = useMemo(
    () => (Array.isArray(watchedAllocations) ? watchedAllocations : []),
    [watchedAllocations]
  );

  const amount = useMemo(() => sumMoney([watchedAmount], 3), [watchedAmount]);
  const allocTotal = useMemo(
    () => sumMoney(allocationsList, 3, (a) => a?.allocated_amount ?? 0),
    [allocationsList]
  );

  const bankOptions = useMemo(
    () =>
      toOpt(
        bankAccountsList,
        (a) => String(a.id),
        (a) =>
          `${a.account_number || a.account_name || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}`
      ),
    [bankAccountsList]
  );

  const fetchAccounts = useCallback(
    (search) => receiptApi.lookups.accounts(companyId, search),
    [companyId]
  );
  const fetchCostCenters = useCallback(
    (search) => receiptApi.lookups.costCenters(companyId, search),
    [companyId]
  );

  const chequeOptions = useMemo(
    () =>
      toOpt(
        cheques,
        (c) => String(c.id),
        (c) => `${c.cheque_number}${c.amount ? ` — ${fmt(c.amount)}` : ''}`
      ),
    [cheques]
  );

  const entityOptions = useMemo(
    () =>
      toOpt(
        entities,
        (e) => String(e.id),
        (e) => `${e.code ? `${e.code} · ` : ''}${e.display_name || e.name || e.id}`
      ),
    [entities]
  );

  const allocationColumns = useMemo(
    () => [
      {
        name: 'reference',
        label: 'Reference (invoice / IPC no.)',
        type: 'text',
        placeholder: 'e.g. IPC-003',
      },
      {
        name: 'allocated_amount',
        label: 'Amount',
        type: 'currency',
        step: '0.001',
        min: 0,
        width: 170,
        align: 'end',
        placeholder: '0.000',
      },
    ],
    []
  );

  const handleValidSubmit = async (values) => {
    setError('');
    const cleanAllocations = (values.allocations || [])
      .filter((a) => sumMoney([a?.allocated_amount], 3) > 0)
      .map((a) => ({
        reference: a.reference || '',
        allocated_amount: sumMoney([a.allocated_amount], 3),
      }));

    const payload = {
      receipt_type: values.receipt_type,
      receipt_method: values.receipt_method,
      bank_account: values.bank_account,
      receipt_date: values.receipt_date,
      payer_subsidiary_entity: values.payer_subsidiary_entity || null,
      payer_name: values.payer_name || '',
      ar_account: values.ar_account || null,
      incoming_cheque: values.receipt_method === 'CHEQUE' ? values.incoming_cheque : null,
      cost_center: values.cost_center || null,
      fx_rate: values.fx_rate || 1,
      amount: sumMoney([values.amount], 3),
      narration: values.narration || '',
      allocations: cleanAllocations,
    };

    try {
      setInternalBusy(true);
      if (typeof onSubmit === 'function') {
        await onSubmit(payload, form);
      } else {
        const created = await receiptApi.receipts.create(payload);
        showAlert?.('Receipt created', 'success');
        onSaved?.(created?.data ?? created);
      }
    } catch (err) {
      setError(err?.message || 'Failed to create receipt');
      handleFormError(err, form, 'Failed to create receipt');
    } finally {
      setInternalBusy(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="New Receipt"
      subtitle={`Total: ${fmt(amount)}`}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      loading={busy}
      submitLabel="Create"
      guideId={guideId}
    >
      {error && (
        <Alert variant="danger" dismissible onClose={() => setError('')}>
          {error}
        </Alert>
      )}

      <Row className="g-3">
        {!propCompanyId && (
          <Col md={12}>
            <RHFCompanyField
              name="company"
              label="Company"
              companies={companies}
              loading={companiesLoading}
              required
              onCompanyChange={() => {
                setValue('bank_account', '');
                setValue('incoming_cheque', '');
                setValue('payer_subsidiary_entity', '');
                setValue('ar_account', '');
                setValue('cost_center', '');
              }}
            />
          </Col>
        )}

        <Col md={4}>
          <Controller
            name="receipt_type"
            control={control}
            render={({ field, fieldState }) => (
              <UniversalSearchableDropdown
                label="Receipt Type"
                name="receipt_type"
                options={RECEIPT_TYPES}
                value={field.value}
                onChange={(e) => field.onChange(readEventValue(e))}
                isClearable={false}
                showIcon={false}
                required
                error={fieldState.error?.message}
              />
            )}
          />
        </Col>

        <Col md={4}>
          <Controller
            name="receipt_method"
            control={control}
            render={({ field, fieldState }) => (
              <UniversalSearchableDropdown
                label="Method"
                name="receipt_method"
                options={RECEIPT_METHODS}
                value={field.value}
                onChange={(e) => {
                  const next = readEventValue(e);
                  field.onChange(next);
                  if (next !== 'CHEQUE') {
                    setValue('incoming_cheque', '');
                  }
                }}
                isClearable={false}
                showIcon={false}
                required
                error={fieldState.error?.message}
              />
            )}
          />
        </Col>

        <Col md={4}>
          <RHFDatePicker name="receipt_date" label="Receipt Date" required />
        </Col>

        <Col md={6}>
          <Controller
            name="bank_account"
            control={control}
            render={({ field, fieldState }) => (
              <UniversalSearchableDropdown
                label="Bank Account"
                name="bank_account"
                options={bankOptions}
                value={field.value}
                onChange={(e) => field.onChange(readEventValue(e))}
                disabled={!companyId}
                placeholder="Select bank account…"
                showIcon={false}
                required
                error={fieldState.error?.message}
              />
            )}
          />
        </Col>

        {isCheque && (
          <Col md={6}>
            <Controller
              name="incoming_cheque"
              control={control}
              render={({ field, fieldState }) => (
                <UniversalSearchableDropdown
                  label="Incoming Cheque"
                  name="incoming_cheque"
                  options={chequeOptions}
                  value={field.value}
                  onChange={(e) => field.onChange(readEventValue(e))}
                  disabled={!companyId}
                  placeholder="Select a received cheque…"
                  showIcon={false}
                  required
                  error={fieldState.error?.message}
                />
              )}
            />
          </Col>
        )}

        <Col md={6}>
          <Controller
            name="payer_subsidiary_entity"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                label="Payer (Customer)"
                name="payer_subsidiary_entity"
                options={entityOptions}
                value={field.value}
                onChange={(e) => field.onChange(readEventValue(e))}
                disabled={!companyId}
                placeholder="Select a customer / entity…"
                showIcon={false}
              />
            )}
          />
        </Col>

        <Col md={6}>
          <RHFTextInput
            name="payer_name"
            label="Payer Name (free text)"
            placeholder="e.g. ABC Ltd."
          />
        </Col>

        <Col md={6}>
          <RHFNumberInput
            name="amount"
            label="Amount"
            step="0.001"
            min={0}
            placeholder="0.000"
            required
          />
        </Col>

        <Col md={isCheque ? 6 : 4}>
          <RHFNumberInput
            name="fx_rate"
            label="FX Rate"
            step="0.000001"
            min={0}
          />
        </Col>

        <Col md={isCheque ? 6 : 4}>
          <Controller
            name="ar_account"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                label="Credit (AR / Liability) Account"
                name="ar_account"
                value={field.value}
                valueKey="id"
                labelKey="label"
                fetchOptions={fetchAccounts}
                onChange={(e) => field.onChange(readEventValue(e))}
                disabled={!companyId}
                placeholder="Resolve from config…"
                showIcon={false}
              />
            )}
          />
        </Col>

        <Col md={isCheque ? 6 : 4}>
          <Controller
            name="cost_center"
            control={control}
            render={({ field }) => (
              <UniversalSearchableDropdown
                label="Cost Center"
                name="cost_center"
                value={field.value}
                valueKey="id"
                labelKey="label"
                fetchOptions={fetchCostCenters}
                onChange={(e) => field.onChange(readEventValue(e))}
                disabled={!companyId}
                placeholder="—"
                showIcon={false}
              />
            )}
          />
        </Col>

        <Col xs={12}>
          <RHFTextarea name="narration" label="Narration" rows={2} />
        </Col>

        {/* Optional reference-based AR allocations */}
        <Col xs={12}>
          <RHFLineItemsGrid
            control={control}
            setValue={setValue}
            name="allocations"
            mode="editable"
            title="Allocations (optional)"
            titleIcon="solar:bill-list-broken"
            addLabel="Add allocation"
            emptyText="Tag which receivable(s) this receipt settles."
            emptyRow={{ reference: '', allocated_amount: '' }}
            columns={allocationColumns}
            showIndex={false}
            headerActions={
              allocationsList.length > 0 ? (
                <span className="small fw-semibold">
                  <Badge bg="info" className="me-1">
                    {allocationsList.length} row(s)
                  </Badge>
                  <span className="font-monospace">
                    {fmt(allocTotal)} of {fmt(amount)}
                  </span>
                </span>
              ) : null
            }
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default ReceiptModal;
