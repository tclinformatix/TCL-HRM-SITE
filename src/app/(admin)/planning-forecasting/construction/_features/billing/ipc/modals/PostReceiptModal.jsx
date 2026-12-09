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
  handleFormError,
  showToast,
  todayDhaka,
  useWorkspaceScope,
  zodResolver,
} from '@/core';
import { ipcApi, lookupApi } from '../../../../utils/constructionApi';
import { buildIpcReceiptGlLines } from '../../../../_shared/constructionGl';
import { postReceiptSchema } from '../../../../ipc/[id]/config/form.config';

const PostReceiptModal = ({
  show = false,
  onHide = () => {},
  company = '',
  companyId = '',
  ipc = null,
  onSaved,
}) => {
  const { companyId: scopeCompanyId } = useWorkspaceScope();
  const resolvedCompany = company || companyId || scopeCompanyId || ipc?.company || '';

  const form = useForm({
    resolver: zodResolver(postReceiptSchema),
    defaultValues: {
      bank_account: '',
      amount: '',
      receipt_date: todayDhaka(),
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

  const bankAccountLookup = useMemo(
    () => (params) => lookupApi.bankAccounts(params.company_id, params.search),
    []
  );

  const initializedKeyRef = useRef(null);
  useEffect(() => {
    if (!show || !ipc?.id) {
      initializedKeyRef.current = null;
      return;
    }
    const key = `receipt:${ipc.id}`;
    if (initializedKeyRef.current === key) return;
    initializedKeyRef.current = key;

    reset({
      bank_account: '',
      amount:
        ipc.net_certified_amount != null ? String(ipc.net_certified_amount) : '',
      receipt_date: todayDhaka(),
    });
  }, [show, ipc, reset]);

  const glLines = useMemo(
    () => buildIpcReceiptGlLines(amountVal),
    [amountVal]
  );

  const handleValidSubmit = async (vals) => {
    try {
      await ipcApi.postReceipt(ipc.id, {
        bank_account: vals.bank_account,
        receipt_date: vals.receipt_date,
        amount: vals.amount ? Number(vals.amount) : null,
      });
      showToast('Receipt posted — IPC received.', 'success');
      onSaved?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to post receipt.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Post Client Receipt"
      size="md"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Post Receipt"
      submitVariant="success"
      submitting={isSubmitting}
    >
      <GLPreviewPanel
        lines={glLines}
        title="GL Preview — receipt"
        note="Creates a real Receipt (Dr Bank / Cr AR)."
      />
      <Row className="g-3">
        <Col md={12}>
          <RHFDropdown
            name="bank_account"
            type="construction_ipc_bank_account"
            label="Bank Account"
            protocol="lookup"
            lookupFn={bankAccountLookup}
            companyId={modalCompanyId}
            requiresCompany
            valueKey="id"
            labelKey="label"
            placeholder="Select bank account"
            showIcon={false}
            required
          />
        </Col>
        <Col md={6}>
          <RHFNumberInput name="amount" label="Amount" step="0.001" />
        </Col>
        <Col md={6}>
          <RHFDatePicker name="receipt_date" label="Receipt Date" required />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default PostReceiptModal;
