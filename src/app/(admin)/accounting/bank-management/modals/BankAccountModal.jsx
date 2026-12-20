'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Alert, Col, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  RHFSearchableDropdown,
  RHFTextInput,
  RHFTextarea,
  zodResolver,
} from '@/core';
import AssetAccountPicker from '../components/AssetAccountPicker';
import QuickAccountForm from '../components/QuickAccountForm';
import { bankApi } from '../utils/bankApi';
import { ACCOUNT_TYPE_OPTIONS, toArray } from '../utils/helper';

export const bankAccountFormSchema = z
  .object({
    bank: z.string().min(1, 'Bank is required'),
    branch: z.string().optional().default(''),
    branch_name: z.string().max(100).optional().default(''),
    account_number: z.string().trim().min(1, 'Account number is required').max(35),
    account_name: z.string().max(150).optional().default(''),
    iban: z.string().max(40).optional().default(''),
    account_type: z.string().min(1, 'Account type is required').default('current_account'),
    currency: z.string().optional().default(''),
    tagged_ledger_account: z.string().min(1, 'Tagged ledger (ASSET) account is required'),
    city: z.string().trim().min(1, 'City is required').max(50),
    zip_code: z.string().trim().min(1, 'Zip code is required').max(50),
    opening_date: z.string().optional().default(''),
    address: z.string().trim().min(1, 'Address is required'),
  })
  .superRefine((data, ctx) => {
    if (!data.branch && !String(data.branch_name || '').trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['branch_name'],
        message: 'Branch name is required when no registered branch is selected',
      });
    }
  });

const EMPTY = {
  bank: '',
  branch: '',
  branch_name: '',
  account_number: '',
  account_name: '',
  iban: '',
  account_type: 'current_account',
  currency: '',
  tagged_ledger_account: '',
  city: '',
  zip_code: '',
  opening_date: '',
  address: '',
};

/**
 * Create / edit a Bank Account.
 * - `tagged_ledger_account` is REQUIRED and must be an ASSET account (enforced
 *   server-side) → uses AssetAccountPicker.
 * - banks + currencies are loaded for the selected company; branches load per bank.
 */
const BankAccountModal = ({
  show,
  mode = 'create',
  account,
  companyId,
  onHide,
  onSave,
  submitting = false,
  error = '',
  showAlert,
}) => {
  const form = useForm({
    resolver: zodResolver(bankAccountFormSchema),
    defaultValues: EMPTY,
  });

  const {
    reset,
    watch,
    setValue,
    formState: { errors },
  } = form;

  const selectedBank = watch('bank');
  const selectedBranch = watch('branch');

  const [tagged, setTagged] = useState(null);
  const [creating, setCreating] = useState(false);

  // Load banks + currencies for the company when the modal opens.
  const { data: utilsData, error: utilsError } = useQuery({
    queryKey: ['bank-account-modal-utils', companyId],
    queryFn: async () => {
      const [utilsRes, curRes] = await Promise.all([
        bankApi.getBankAccountUtils(companyId),
        bankApi.getCompanyCurrencies(companyId),
      ]);
      return {
        banks: toArray(utilsRes?.banks),
        currencies: toArray(curRes?.company_currency),
      };
    },
    enabled: Boolean(show && companyId),
  });

  useEffect(() => {
    if (utilsError) {
      showAlert?.(utilsError.message || 'Failed to load form data', 'danger');
    }
  }, [utilsError, showAlert]);

  const banks = useMemo(() => utilsData?.banks || [], [utilsData]);
  const currencies = useMemo(() => utilsData?.currencies || [], [utilsData]);

  // Prefill on open.
  useEffect(() => {
    if (!show) return;
    setCreating(false);
    if (mode === 'edit' && account) {
      reset({
        bank: account.bank ? String(account.bank) : '',
        branch: account.branch ? String(account.branch) : '',
        branch_name: account.branch_name || '',
        account_number: account.account_number || '',
        account_name: account.account_name || '',
        iban: account.iban || '',
        account_type: account.account_type || 'current_account',
        currency: account.currency ? String(account.currency) : '',
        tagged_ledger_account: account.tagged_ledger_account
          ? String(account.tagged_ledger_account)
          : '',
        address: account.address || '',
        city: account.city || '',
        zip_code: account.zip_code || '',
        opening_date: account.opening_date || '',
      });
      setTagged(
        account.tagged_ledger_account
          ? {
              id: account.tagged_ledger_account,
              code: account.tagged_account_code || '',
              name: account.tagged_account_name || '',
            }
          : null
      );
    } else {
      reset(EMPTY);
      setTagged(null);
    }
  }, [show, mode, account, reset]);

  const { data: branches = [] } = useQuery({
    queryKey: ['bank-account-modal-branches', companyId, selectedBank],
    queryFn: async () => {
      const res = await bankApi.getBranches(companyId, selectedBank);
      return toArray(res?.branches?.results ?? res?.branches ?? res);
    },
    enabled: Boolean(show && companyId && selectedBank),
    retry: false,
  });

  const bankOptions = useMemo(
    () =>
      banks.map((b) => ({
        value: String(b.id),
        label: `${b.name}${b.short_name ? ` (${b.short_name})` : ''}`,
      })),
    [banks]
  );

  const branchOptions = useMemo(
    () =>
      branches.map((br) => ({
        value: String(br.id),
        label: `${br.branch_name}${br.branch_code ? ` (${br.branch_code})` : ''}${br.bank_routing ? ` · Routing ${br.bank_routing}` : ''}`,
      })),
    [branches]
  );

  const currencyOptions = useMemo(
    () =>
      currencies.map((c) => ({
        value: String(c.id),
        label: c.code || c.currency_code || c.name,
      })),
    [currencies]
  );

  const handleBankChange = () => {
    setValue('branch', '');
  };

  const handleBranchChange = (branchId) => {
    const br = branches.find((b) => String(b.id) === String(branchId));
    if (branchId && br?.branch_name) {
      setValue('branch_name', br.branch_name, { shouldValidate: true });
    }
  };

  const handleTaggedChange = (acc) => {
    setTagged(acc);
    setValue('tagged_ledger_account', acc?.id ? String(acc.id) : '', { shouldValidate: true });
  };

  const handleValidatedSubmit = async (values) => {
    const payload = { ...values, tagged_ledger_account: tagged?.id || values.tagged_ledger_account };
    if (!payload.branch) delete payload.branch;
    if (!payload.currency) delete payload.currency;
    if (!payload.opening_date) delete payload.opening_date;
    await onSave(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={mode === 'edit' ? 'Edit Bank Account' : 'Add Bank Account'}
      size="lg"
      form={form}
      onSubmit={handleValidatedSubmit}
      submitting={submitting}
      submitLabel={mode === 'edit' ? 'Save Changes' : 'Create Account'}
    >
      {error && (
        <Alert variant="danger" className="py-2 mb-3">
          {error}
        </Alert>
      )}
      <Row className="g-3">
        <Col md={6}>
          <RHFSearchableDropdown
            name="bank"
            label="Bank"
            options={bankOptions}
            placeholder="Select bank…"
            onValueChange={handleBankChange}
            required
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="branch"
            label="Branch (registered)"
            options={branchOptions}
            placeholder="— None —"
            disabled={!selectedBank}
            onValueChange={handleBranchChange}
            isClearable
          />
        </Col>
        <Col md={6}>
          <RHFTextInput
            name="branch_name"
            label="Branch Name"
            required={!selectedBranch}
            readOnly={Boolean(selectedBranch)}
            maxLength={100}
            placeholder={selectedBranch ? 'Auto-filled from the selected branch' : 'Enter branch name'}
          />
        </Col>
        <Col md={6}>
          <RHFTextInput
            name="account_number"
            label="Account Number"
            maxLength={35}
            required
          />
        </Col>
        <Col md={6}>
          <RHFTextInput name="account_name" label="Account Name" maxLength={150} />
        </Col>
        <Col md={6}>
          <RHFTextInput name="iban" label="IBAN" maxLength={40} />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="account_type"
            label="Account Type"
            options={ACCOUNT_TYPE_OPTIONS}
            required
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="currency"
            label="Currency"
            options={currencyOptions}
            placeholder="— None —"
            isClearable
          />
        </Col>
        <Col md={12}>
          <AssetAccountPicker
            companyId={companyId}
            value={tagged}
            required
            onChange={handleTaggedChange}
            allowCreate={!creating}
            onRequestCreate={() => setCreating(true)}
          />
          {errors.tagged_ledger_account && (
            <div className="text-danger mt-1 small fw-semibold">
              {errors.tagged_ledger_account.message}
            </div>
          )}
          {creating && (
            <QuickAccountForm
              companyId={companyId}
              showAlert={showAlert}
              onCancel={() => setCreating(false)}
              onCreated={(acc) => {
                handleTaggedChange(acc);
                setCreating(false);
              }}
            />
          )}
        </Col>
        <Col md={4}>
          <RHFTextInput name="city" label="City" maxLength={50} required />
        </Col>
        <Col md={4}>
          <RHFTextInput name="zip_code" label="Zip Code" maxLength={50} required />
        </Col>
        <Col md={4}>
          <RHFDatePicker name="opening_date" label="Opening Date" />
        </Col>
        <Col md={12}>
          <RHFTextarea name="address" label="Address" rows={2} required />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default BankAccountModal;
