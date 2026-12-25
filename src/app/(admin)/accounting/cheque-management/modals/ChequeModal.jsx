'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Row } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  IconifyIcon,
  RHFDatePicker,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFSwitch,
  RHFTextInput,
  RHFTextarea,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { chequeApi } from '../utils/chequeApi';
import { flattenAccounts, toArray } from '../utils/helper';

const positiveAmountSchema = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? NaN : Number(v)),
  z
    .number({ invalid_type_error: 'Enter a positive amount' })
    .positive('Enter a positive amount')
);

const baseChequeFields = {
  bank_account: z.string().min(1, 'Required'),
  cheque_book: z.string().optional().default(''),
  cheque_number: z.string().trim().min(1, 'Required'),
  account: z.string().min(1, 'Required'),
  journal_type: z.string().min(1, 'Required'),
  cost_center: z.string().min(1, 'Required'),
  project: z.string().min(1, 'Required'),
  subsidiary_entity: z.string().optional().default(''),
  amount: positiveAmountSchema,
  cheque_date: z.string().min(1, 'Required'),
  received_or_issued_date: z.string().optional().default(''),
  clearing_date: z.string().optional().default(''),
  payee_name: z.string().optional().default(''),
  drawer_name: z.string().optional().default(''),
  is_post_dated: z.boolean().optional().default(false),
  remarks: z.string().optional().default(''),
};

export const createChequeFormSchema = (issued = true) =>
  z.object(baseChequeFields).superRefine((data, ctx) => {
    if (issued && !data.cheque_book) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['cheque_book'],
        message: 'Required',
      });
    }
  });

export const chequeFormSchema = createChequeFormSchema(true);

const emptyForm = (bankAccount = '') => ({
  bank_account: bankAccount ? String(bankAccount) : '',
  cheque_book: '',
  cheque_number: '',
  account: '',
  journal_type: '',
  cost_center: '',
  project: '',
  subsidiary_entity: '',
  amount: '',
  cheque_date: '',
  received_or_issued_date: '',
  clearing_date: '',
  payee_name: '',
  drawer_name: '',
  is_post_dated: false,
  remarks: '',
});

/** Create or edit an issued (outgoing) / received (incoming) cheque. Pass `cheque`
 *  (full detail) to edit; editing is only allowed for unposted cheques. */
const ChequeModal = ({
  show,
  direction,
  cheque = null,
  companyId,
  bankAccounts = [],
  defaultBankAccount = '',
  onHide,
  onSaved,
  showAlert,
}) => {
  const isEdit = Boolean(cheque);
  const issued = (cheque?.direction ?? direction) === 'ISSUED';

  const schema = useMemo(() => createChequeFormSchema(issued), [issued]);

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: emptyForm(defaultBankAccount),
  });

  const { reset, watch, setValue, getValues } = form;
  const selectedBankAccount = watch('bank_account');
  const selectedChequeBook = watch('cheque_book');

  const [submitting, setSubmitting] = useState(false);
  const [isFirstLoad, setIsFirstLoad] = useState(false);
  const lastErrorAtRef = useRef({ lookups: 0, leaves: 0 });

  useEffect(() => {
    if (!show) {
      setIsFirstLoad(false);
      return;
    }
    if (isEdit && cheque) {
      reset({
        bank_account: cheque.bank_account ? String(cheque.bank_account) : '',
        cheque_book: cheque.cheque_book ? String(cheque.cheque_book) : '',
        cheque_number: cheque.cheque_number || '',
        account: cheque.account ? String(cheque.account) : '',
        journal_type: cheque.journal_type ? String(cheque.journal_type) : '',
        cost_center: cheque.cost_center ? String(cheque.cost_center) : '',
        project: cheque.project ? String(cheque.project) : '',
        subsidiary_entity: cheque.subsidiary_entity ? String(cheque.subsidiary_entity) : '',
        amount: cheque.amount ?? '',
        cheque_date: cheque.cheque_date || '',
        received_or_issued_date: cheque.received_or_issued_date || '',
        clearing_date: cheque.clearing_date || '',
        payee_name: cheque.payee_name || '',
        drawer_name: cheque.drawer_name || '',
        is_post_dated: Boolean(cheque.is_post_dated),
        remarks: cheque.remarks || '',
      });
      setIsFirstLoad(Boolean(cheque.bank_account));
    } else {
      reset(emptyForm(defaultBankAccount || ''));
      setIsFirstLoad(Boolean(defaultBankAccount));
    }
  }, [show, cheque, isEdit, defaultBankAccount, reset]);

  // Load all lookup data from cheque utils endpoint
  const lookupsQuery = useQuery({
    queryKey: ['cheque-modal-lookups', companyId, selectedBankAccount],
    queryFn: () =>
      chequeApi.lookups.chequeUtils({
        company_id: companyId,
        create: true,
        bank_account_pk: selectedBankAccount,
        cheque_books: 'true',
        accounts: 'true',
        journals: 'true',
        cost_center: 'true',
        project: 'true',
        subsidiary: 'true',
      }),
    enabled: Boolean(show && companyId && selectedBankAccount),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: false,
  });

  const loadingLookups = Boolean(show && companyId && selectedBankAccount) && lookupsQuery.isFetching;

  const { books, lookups } = useMemo(() => {
    if (!show || !companyId || !selectedBankAccount || !lookupsQuery.data) {
      return {
        books: [],
        lookups: { accounts: [], journals: [], costCenters: [], projects: [], subsidiaries: [] },
      };
    }
    const res = lookupsQuery.data;
    return {
      books: toArray(res?.cheque_books).filter((b) => !b.status || b.status === 'ACTIVE'),
      lookups: {
        accounts: flattenAccounts(res?.accounts).filter((a) => a.is_active !== false && !a.is_header),
        journals: toArray(res?.journals ?? res?.journal_types ?? res?.journal),
        costCenters: toArray(res?.cost_centers ?? res?.cost_center ?? res?.costCenters),
        projects: toArray(res?.projects ?? res?.project),
        subsidiaries: toArray(res?.subsidiary_entities ?? res?.subsidiary_entity ?? res?.subsidiaries),
      },
    };
  }, [show, companyId, selectedBankAccount, lookupsQuery.data]);

  useEffect(() => {
    if (show && (!companyId || !selectedBankAccount || (!lookupsQuery.isFetching && lookupsQuery.isFetched))) {
      setIsFirstLoad(false);
    }
  }, [show, companyId, selectedBankAccount, lookupsQuery.isFetching, lookupsQuery.isFetched]);

  useEffect(() => {
    if (
      !lookupsQuery.error ||
      !lookupsQuery.errorUpdatedAt ||
      lastErrorAtRef.current.lookups === lookupsQuery.errorUpdatedAt
    ) {
      return;
    }
    lastErrorAtRef.current.lookups = lookupsQuery.errorUpdatedAt;
    showToast(lookupsQuery.error.message || 'Failed to load lookup options', 'danger');
  }, [lookupsQuery.error, lookupsQuery.errorUpdatedAt]);

  // Load cheque leaves when a cheque book is selected
  const leavesQuery = useQuery({
    queryKey: ['cheque-modal-leaves', companyId, selectedBankAccount, selectedChequeBook],
    queryFn: async () => {
      const res = await chequeApi.lookups.chequeUtils({
        company_id: companyId,
        create: true,
        bank_account_pk: selectedBankAccount,
        cheque_book_id: selectedChequeBook,
        cheque_leafs: 'true',
      });
      return toArray(res?.cheque_leafs);
    },
    enabled: Boolean(show && companyId && selectedBankAccount && selectedChequeBook),
    staleTime: 15 * 1000,
    refetchOnWindowFocus: false,
  });

  const loadingLeaves =
    Boolean(show && companyId && selectedBankAccount && selectedChequeBook) &&
    leavesQuery.isFetching;

  const leaves = useMemo(() => {
    if (!show || !companyId || !selectedBankAccount || !selectedChequeBook) return [];
    return leavesQuery.data || [];
  }, [show, companyId, selectedBankAccount, selectedChequeBook, leavesQuery.data]);

  useEffect(() => {
    if (!show || !companyId || !selectedBankAccount || !selectedChequeBook || !leavesQuery.data) {
      return;
    }
    const leafList = leavesQuery.data;
    const currentNo = getValues('cheque_number');
    if (leafList.length > 0) {
      const match = leafList.find((l) => String(l.cheque_page_number) === String(currentNo));
      if (!match) {
        setValue('cheque_number', String(leafList[0].cheque_page_number), {
          shouldValidate: true,
        });
      }
    } else if (!isEdit) {
      setValue('cheque_number', '');
    }
  }, [
    show,
    companyId,
    selectedBankAccount,
    selectedChequeBook,
    leavesQuery.data,
    getValues,
    setValue,
    isEdit,
  ]);

  useEffect(() => {
    if (
      !leavesQuery.error ||
      !leavesQuery.errorUpdatedAt ||
      lastErrorAtRef.current.leaves === leavesQuery.errorUpdatedAt
    ) {
      return;
    }
    lastErrorAtRef.current.leaves = leavesQuery.errorUpdatedAt;
    showToast(leavesQuery.error.message || 'Failed to load cheque leaves', 'danger');
  }, [leavesQuery.error, leavesQuery.errorUpdatedAt]);

  const handleValidatedSubmit = async (values) => {
    const payload = {
      company: companyId,
      bank_account: values.bank_account,
      cheque_book: values.cheque_book || null,
      cheque_number: values.cheque_number || undefined,
      account: values.account,
      journal_type: values.journal_type,
      cost_center: values.cost_center,
      project: values.project,
      subsidiary_entity: values.subsidiary_entity || null,
      amount: Number(values.amount),
      cheque_date: values.cheque_date,
      received_or_issued_date: values.received_or_issued_date || values.cheque_date,
      clearing_date: values.clearing_date || values.cheque_date,
      payee_name: issued ? values.payee_name : '',
      drawer_name: issued ? '' : values.drawer_name,
      is_post_dated: Boolean(values.is_post_dated),
      remarks: values.remarks,
    };
    try {
      setSubmitting(true);
      if (isEdit) {
        await chequeApi.cheques.update(cheque.id, payload);
        if (showAlert) showAlert('Cheque updated', 'success');
        else showToast('Cheque updated', 'success');
      } else if (issued) {
        await chequeApi.cheques.createIssued(payload);
        if (showAlert) showAlert('Issued cheque created', 'success');
        else showToast('Issued cheque created', 'success');
      } else {
        await chequeApi.cheques.createReceived(payload);
        if (showAlert) showAlert('Received cheque created', 'success');
        else showToast('Received cheque created', 'success');
      }
      onSaved?.();
    } catch (e) {
      handleFormError(e, form, { fallbackMessage: 'Failed to save cheque' });
    } finally {
      setSubmitting(false);
    }
  };

  const bankAccountOpts = useMemo(
    () =>
      (bankAccounts || []).map((a) => ({
        value: String(a.id),
        label: `${a.account_number || a.id}${a.bank_name ? ` — ${a.bank_name}` : ''}`,
      })),
    [bankAccounts]
  );
  const bookOpts = useMemo(
    () =>
      (books || []).map((b) => ({
        value: String(b.id),
        label: `${b.cheque_book_no}${b.cheque_book_name ? ` — ${b.cheque_book_name}` : ''}${
          b.available_count !== undefined && b.available_count !== null
            ? ` (${b.available_count} left)`
            : ''
        }`,
      })),
    [books]
  );
  const leafOpts = useMemo(
    () =>
      (leaves || []).map((l) => ({
        value: String(l.cheque_page_number),
        label: `${l.cheque_page_number} (#${l.numeric_number})`,
      })),
    [leaves]
  );
  const accountOpts = useMemo(
    () =>
      (lookups.accounts || []).map((a) => ({
        value: String(a.id),
        label: `${a.code ? `${a.code} — ` : ''}${a.name}`,
      })),
    [lookups.accounts]
  );
  const journalOpts = useMemo(
    () =>
      (lookups.journals || []).map((j) => ({
        value: String(j.id),
        label: `${j.code ? `${j.code} — ` : ''}${j.name}`,
      })),
    [lookups.journals]
  );
  const costCenterOpts = useMemo(
    () =>
      (lookups.costCenters || []).map((c) => ({
        value: String(c.id),
        label: c.cost_center_name,
      })),
    [lookups.costCenters]
  );
  const projectOpts = useMemo(
    () =>
      (lookups.projects || []).map((p) => ({
        value: String(p.project_code || p.id),
        label: p.project_name || p.name || p.project_code || p.id,
      })),
    [lookups.projects]
  );
  const subsidiaryOpts = useMemo(
    () =>
      (lookups.subsidiaries || []).map((s) => ({
        value: String(s.id),
        label: s.display_name || s.code || s.id,
      })),
    [lookups.subsidiaries]
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="xl"
      form={form}
      onSubmit={handleValidatedSubmit}
      title={
        <span className="d-flex align-items-center gap-2">
          <IconifyIcon
            icon={issued ? 'solar:arrow-right-up-broken' : 'solar:arrow-left-down-broken'}
            className={issued ? 'text-primary' : 'text-info'}
          />
          <span>
            {isEdit ? 'Edit' : 'New'} {issued ? 'Issued' : 'Received'} Cheque
          </span>
        </span>
      }
      submitLabel={isEdit ? 'Update' : 'Create'}
      submitIcon={<IconifyIcon icon="solar:check-circle-broken" className="me-1" />}
      submitting={submitting}
      submitDisabled={submitting || loadingLookups}
      loading={loadingLookups && isFirstLoad}
      loadingMessage="Loading form data…"
      bodyClassName="px-4 py-3 custom-scrollbar"
      scrollable={true}
    >
      <div className="d-flex flex-column gap-4 py-2">
        {/* Section 1: Cheque Details */}
        <div className="mb-2">
          <div className="d-flex align-items-center gap-2 mb-3">
            <IconifyIcon icon="solar:card-broken" className="text-primary fs-18" />
            <span
              className="fw-semibold text-body fs-12 text-uppercase"
              style={{ letterSpacing: '0.5px' }}
            >
              Cheque &amp; Payment Details
            </span>
          </div>
          <Row className="g-4 mb-4">
            <Col md={6}>
              <RHFSearchableDropdown
                name="bank_account"
                label="Bank Account"
                required
                options={bankAccountOpts}
                onValueChange={() => {
                  setValue('cheque_book', '');
                  setValue('cheque_number', '');
                }}
                placeholder="Select Bank Account..."
                showIcon={false}
              />
            </Col>
            <Col md={6}>
              <RHFSearchableDropdown
                name="cheque_book"
                label="Cheque Book"
                required={issued}
                options={bookOpts}
                onValueChange={() => {
                  setValue('cheque_number', '');
                }}
                placeholder="Select Cheque Book..."
                showIcon={false}
                disabled={!selectedBankAccount || isEdit}
              />
            </Col>
          </Row>

          <Row className="g-4">
            <Col md={4}>
              {issued ? (
                <RHFSearchableDropdown
                  name="cheque_number"
                  label="Cheque Number"
                  required
                  options={leafOpts}
                  placeholder={loadingLeaves ? 'Loading cheque leaves…' : 'Select Cheque Leaf...'}
                  showIcon={false}
                  disabled={!selectedChequeBook || loadingLeaves || isEdit}
                  loading={loadingLeaves}
                />
              ) : (
                <RHFTextInput
                  name="cheque_number"
                  label="Cheque Number"
                  required
                  placeholder="Enter Cheque Number..."
                />
              )}
            </Col>
            <Col md={4}>
              <RHFNumberInput
                name="amount"
                label="Amount"
                required
                step="0.01"
                min="0"
                placeholder="0.00"
              />
            </Col>
            <Col md={4}>
              <RHFTextInput
                name={issued ? 'payee_name' : 'drawer_name'}
                label={issued ? 'Payee Name' : 'Drawer / Payer Name'}
                required={issued}
                placeholder={issued ? 'Pay To...' : 'Received From...'}
              />
            </Col>
          </Row>
        </div>

        {/* Section 2: Dates & Timeline */}
        <div className="mb-2">
          <div className="d-flex align-items-center gap-2 mb-3">
            <IconifyIcon icon="solar:calendar-broken" className="text-primary fs-18" />
            <span
              className="fw-semibold text-body fs-12 text-uppercase"
              style={{ letterSpacing: '0.5px' }}
            >
              Dates &amp; Clearing Timeline
            </span>
          </div>
          <Row className="g-4">
            <Col md={4}>
              <RHFDatePicker
                name="cheque_date"
                label="Cheque Date"
                required
                placeholder="dd/mm/yyyy"
              />
            </Col>
            <Col md={4}>
              <RHFDatePicker
                name="received_or_issued_date"
                label={issued ? 'Issued Date' : 'Received Date'}
                placeholder="dd/mm/yyyy"
              />
            </Col>
            <Col md={4}>
              <RHFDatePicker
                name="clearing_date"
                label="Clearing Date"
                placeholder="dd/mm/yyyy"
              />
            </Col>
          </Row>
        </div>

        {/* Section 3: GL Accounts & Cost Allocation */}
        <div className="mb-2">
          <div className="d-flex align-items-center gap-2 mb-3">
            <IconifyIcon icon="solar:layers-minimalistic-broken" className="text-primary fs-18" />
            <span
              className="fw-semibold text-body fs-12 text-uppercase"
              style={{ letterSpacing: '0.5px' }}
            >
              GL Accounts &amp; Cost Allocation
            </span>
          </div>
          <Row className="g-4 mb-4">
            <Col md={6}>
              <RHFSearchableDropdown
                name="account"
                label="Account Head"
                required
                options={accountOpts}
                placeholder="Select GL Account..."
                showIcon={false}
                loading={loadingLookups}
              />
            </Col>
            <Col md={6}>
              <RHFSearchableDropdown
                name="journal_type"
                label="Journal"
                required
                options={journalOpts}
                placeholder="Select Journal..."
                showIcon={false}
                loading={loadingLookups}
              />
            </Col>
          </Row>

          <Row className="g-4">
            <Col md={4}>
              <RHFSearchableDropdown
                name="cost_center"
                label="Cost Center"
                required
                options={costCenterOpts}
                placeholder="Select Cost Center..."
                showIcon={false}
                loading={loadingLookups}
              />
            </Col>
            <Col md={4}>
              <RHFSearchableDropdown
                name="project"
                label="Project"
                required
                options={projectOpts}
                placeholder="Select project..."
                showIcon={false}
                loading={loadingLookups}
              />
            </Col>
            <Col md={4}>
              <RHFSearchableDropdown
                name="subsidiary_entity"
                label="Subsidiary (subledger)"
                options={subsidiaryOpts}
                placeholder="-- None --"
                showIcon={false}
                loading={loadingLookups}
                isClearable
              />
            </Col>
          </Row>
        </div>

        {/* Section 4: Remarks & Settings */}
        <div className="pt-2">
          <Row className="g-4 align-items-center">
            <Col md={7}>
              <RHFTextarea
                name="remarks"
                label="Remarks"
                rows={2}
                placeholder="Optional notes or cheque reference details…"
              />
            </Col>
            <Col md={5}>
              <div className="pt-3">
                <RHFSwitch
                  name="is_post_dated"
                  label="Post-dated cheque (PDC)"
                  description="Hold in PDC register until clearance"
                />
              </div>
            </Col>
          </Row>
        </div>
      </div>
    </CrudModal>
  );
};

export default ChequeModal;
