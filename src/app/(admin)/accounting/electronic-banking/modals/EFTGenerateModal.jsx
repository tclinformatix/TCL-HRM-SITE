'use client';

import React, { useEffect, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Col, Form, Row, Spinner, Table } from 'react-bootstrap';
import {
  CrudModal,
  RHFSearchableDropdown,
  getDropdownConfig,
  unwrapUtilsList,
  zodResolver,
} from '@/core';
import { formatAmount } from '@/utils/numberFormatter';
import { eftApi } from '../utils/eftApi';

export const eftGenerateSchema = z.object({
  bank_account: z.string().min(1, 'Pick a source bank account'),
  channel: z.string().min(1, 'Pick an EFT channel'),
  file_format: z.string().min(1, 'Pick an output file format'),
  payments: z.array(z.string()).min(1, 'Pick at least one released payment'),
});

const unwrapList = (res) => {
  if (Array.isArray(res)) return res;
  if (Array.isArray(res?.results)) return res.results;
  if (Array.isArray(res?.data)) return res.data;
  return [];
};

const normalizeChoices = (items = []) =>
  items.map((item) => {
    if (Array.isArray(item)) return { value: String(item[0]), label: String(item[1] ?? item[0]) };
    if (item && typeof item === 'object') {
      return {
        value: String(item.value ?? item.id ?? item.key ?? ''),
        label: String(item.label ?? item.name ?? item.value ?? ''),
      };
    }
    return { value: String(item), label: String(item) };
  });

const EFTGenerateModal = ({
  show,
  onHide,
  onSubmit,
  submitting = false,
  companyId,
  channels = [],
  formats = [],
}) => {
  const form = useForm({
    resolver: zodResolver(eftGenerateSchema),
    defaultValues: {
      bank_account: '',
      channel: '',
      file_format: '',
      payments: [],
    },
  });

  const { watch, setValue, reset } = form;
  const chosen = watch('payments') || [];

  const channelOptions = useMemo(() => {
    if (channels?.length) return normalizeChoices(channels);
    return getDropdownConfig('erp_acc_eft_channel')?.options || [];
  }, [channels]);

  const formatOptions = useMemo(() => {
    if (formats?.length) return normalizeChoices(formats);
    return getDropdownConfig('erp_acc_eft_format')?.options || [];
  }, [formats]);

  const { data: bankAccounts = [], isFetching: loadingBanks } = useQuery({
    queryKey: ['eft-generate-bank-accounts', companyId],
    enabled: Boolean(show && companyId),
    staleTime: 60_000,
    queryFn: async () => unwrapList(await eftApi.lookups.bankAccounts(companyId)),
  });

  const { data: payments = [], isFetching: loadingPayments } = useQuery({
    queryKey: ['eft-generate-released-payments', companyId],
    enabled: Boolean(show && companyId),
    staleTime: 15_000,
    queryFn: async () =>
      unwrapList(await eftApi.lookups.payments(companyId, 'RELEASED')),
  });

  const bankAccountOptions = useMemo(
    () =>
      bankAccounts.map((b) => ({
        value: String(b.id),
        label: b.account_number
          ? `${b.account_name || b.bank_name || 'Bank'} (${b.account_number})`
          : b.account_name || b.bank_name || String(b.id),
      })),
    [bankAccounts]
  );

  useEffect(() => {
    if (!show) return;
    reset({
      bank_account: bankAccountOptions[0]?.value || '',
      channel: channelOptions[0]?.value || '',
      file_format: formatOptions[0]?.value || '',
      payments: [],
    });
  }, [show, reset, bankAccountOptions, channelOptions, formatOptions]);

  const togglePayment = (id) => {
    const key = String(id);
    const exists = chosen.includes(key);
    const next = exists ? chosen.filter((x) => x !== key) : [...chosen, key];
    setValue('payments', next, { shouldValidate: true });
  };

  const toggleAllPayments = (checked) => {
    setValue(
      'payments',
      checked ? payments.map((p) => String(p.id)) : [],
      { shouldValidate: true }
    );
  };

  const selectedTotal = useMemo(
    () =>
      payments
        .filter((p) => chosen.includes(String(p.id)))
        .reduce((sum, p) => sum + Number(p.amount || 0), 0),
    [payments, chosen]
  );

  const handleValidatedSubmit = async (values) => {
    if (typeof onSubmit === 'function') {
      await onSubmit(values, form);
    }
  };

  const loading = loadingBanks || loadingPayments;

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Generate EFT File"
      size="lg"
      form={form}
      onSubmit={handleValidatedSubmit}
      submitting={submitting}
      submitLabel={`Generate (${chosen.length})`}
      submitDisabled={submitting || loading || chosen.length === 0}
    >
      <Row className="g-3 mb-3">
        <Col md={4}>
          <RHFSearchableDropdown
            name="bank_account"
            label="Source Bank Account"
            options={bankAccountOptions}
            placeholder={loadingBanks ? 'Loading...' : 'Select Bank Account'}
            disabled={loadingBanks}
            required
          />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="channel"
            label="Channel"
            options={channelOptions}
            placeholder="Select Channel"
            required
          />
        </Col>
        <Col md={4}>
          <RHFSearchableDropdown
            name="file_format"
            label="Format"
            options={formatOptions}
            placeholder="Select Format"
            required
          />
        </Col>
      </Row>

      <div className="border rounded p-2">
        <div className="d-flex justify-content-between align-items-center mb-2 px-1">
          <span className="fw-semibold small">Released Payments</span>
          <span className="text-muted small">
            {chosen.length} selected · {formatAmount(selectedTotal)}
          </span>
        </div>

        {loadingPayments ? (
          <div className="text-center py-3">
            <Spinner animation="border" size="sm" />
          </div>
        ) : payments.length === 0 ? (
          <p className="text-muted text-center py-3 mb-0 small">
            No released payments available for this company.
          </p>
        ) : (
          <div style={{ maxHeight: 260, overflowY: 'auto' }}>
            <Table size="sm" hover className="align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th style={{ width: 36 }}>
                    <Form.Check
                      type="checkbox"
                      checked={payments.length > 0 && chosen.length === payments.length}
                      onChange={(e) => toggleAllPayments(e.target.checked)}
                    />
                  </th>
                  <th>Payment</th>
                  <th>Payee</th>
                  <th className="text-end">Amount</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => {
                  const idStr = String(p.id);
                  return (
                    <tr
                      key={idStr}
                      className="cursor-pointer"
                      onClick={() => togglePayment(idStr)}
                    >
                      <td onClick={(e) => e.stopPropagation()}>
                        <Form.Check
                          type="checkbox"
                          checked={chosen.includes(idStr)}
                          onChange={() => togglePayment(idStr)}
                        />
                      </td>
                      <td className="font-monospace">{p.payment_no}</td>
                      <td>{p.payee_name || '—'}</td>
                      <td className="text-end font-monospace">
                        {formatAmount(p.amount)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
        )}
      </div>
    </CrudModal>
  );
};

export default EFTGenerateModal;
