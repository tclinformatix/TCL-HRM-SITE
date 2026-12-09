'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Col, Form, Row, Table } from 'react-bootstrap';
import {
  AppButton,
  CrudModal,
  RHFDatePicker,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextInput,
  handleFormError,
  showToast,
  todayDhaka,
  zodResolver,
} from '@/core';
import {
  CERTIFICATE_TYPES,
  money,
  sumOf,
} from '@/components/sales/salesHelpers';
import { withholdingCertificateCrudApi } from '../../_shared/salesO2cApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const certificateSchema = z.object({
  certificate_type: z.enum(['VDS', 'AIT']).default('VDS'),
  certificate_no: z.string().trim().min(1, 'Certificate number is required.'),
  certificate_date: z.string().trim().min(1, 'Certificate date is required.'),
  amount: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => (v == null ? '' : String(v).trim()))
    .refine(
      (v) => v !== '' && !Number.isNaN(Number(v)) && Number(v) > 0,
      'Enter a positive amount.'
    ),
  tax_code: optStr,
  notes: z.string().optional().default(''),
});

/** A VDS / AIT withholding certificate from the customer and the invoices it settles. */
export default function CertificateModal({
  show,
  onHide,
  company,
  customer,
  items = [],
  onDone,
  canPost = false,
}) {
  const [split, setSplit] = useState({});
  const [savingDraft, setSavingDraft] = useState(false);

  const form = useForm({
    resolver: zodResolver(certificateSchema),
    defaultValues: {
      certificate_type: 'VDS',
      certificate_no: '',
      certificate_date: todayDhaka(),
      amount: '',
      tax_code: '',
      notes: '',
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    formState: { isSubmitting },
  } = form;

  const certType = useWatch({ control, name: 'certificate_type' }) || 'VDS';
  const certNo = useWatch({ control, name: 'certificate_no' }) || '';
  const certAmount = useWatch({ control, name: 'amount' }) || '';

  const { data: codes = [] } = useQuery({
    queryKey: ['sales-withholding-tax-codes', company],
    queryFn: async () => {
      const res = await withholdingCertificateCrudApi.getLookups(company);
      return res?.data?.tax_codes || [];
    },
    enabled: Boolean(show && company),
  });

  const initRef = useRef(false);
  useEffect(() => {
    if (!show) {
      initRef.current = false;
      return;
    }
    if (initRef.current) return;
    initRef.current = true;
    reset({
      certificate_type: 'VDS',
      certificate_no: '',
      certificate_date: todayDhaka(),
      amount: '',
      tax_code: '',
      notes: '',
    });
    setSplit({});
  }, [show, reset]);

  const prevTypeRef = useRef(certType);
  useEffect(() => {
    if (prevTypeRef.current !== certType) {
      prevTypeRef.current = certType;
      setValue('tax_code', '');
    }
  }, [certType, setValue]);

  const wantedType =
    certType === 'VDS' ? 'VDS_RECEIVABLE' : 'AIT_RECEIVABLE';

  const taxCodeOptions = useMemo(
    () =>
      codes
        .filter((c) => c.tax_type === wantedType)
        .map((c) => ({
          value: String(c.id),
          label: `${c.code} — ${c.name}`,
        })),
    [codes, wantedType]
  );

  const allocations = useMemo(
    () =>
      items
        .filter((i) => Number(split[i.id]) > 0)
        .map((i) => ({ kind: i.kind, id: i.id, amount: split[i.id] })),
    [items, split]
  );

  const total = sumOf(allocations, 'amount');
  const balanced =
    Number(certAmount) > 0 && Math.abs(total - Number(certAmount)) < 0.005;
  const hasBasicFields = Boolean(certNo.trim()) && Number(certAmount) > 0;
  const busy = isSubmitting || savingDraft;

  const persistCertificate = async (data, shouldPost) => {
    try {
      const res = await withholdingCertificateCrudApi.create({
        company,
        customer,
        ...data,
        tax_code: data.tax_code || null,
        allocations,
      });
      if (shouldPost && res?.data?.id) {
        await withholdingCertificateCrudApi.postCertificate(res.data.id);
      }
      showToast(
        shouldPost ? 'Certificate posted' : 'Certificate saved as draft',
        'success'
      );
      onDone?.();
    } catch (err) {
      handleFormError(err, form, {
        fallback: 'Could not save the certificate',
      });
    }
  };

  const handleSaveDraft = () => {
    form.handleSubmit(async (data) => {
      setSavingDraft(true);
      try {
        await persistCertificate(data, false);
      } finally {
        setSavingDraft(false);
      }
    })();
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Withholding Certificate"
      size="lg"
      form={form}
      onSubmit={(data) => persistCertificate(data, canPost)}
      submitLabel={canPost ? 'Save & Post' : 'Save Draft'}
      submitting={busy}
      submitDisabled={canPost ? !balanced || !hasBasicFields : !hasBasicFields}
      extraFooterContent={
        canPost && (
          <AppButton
            variant="soft-secondary"
            size="sm"
            disabled={busy || !hasBasicFields}
            onClick={handleSaveDraft}
          >
            Save Draft
          </AppButton>
        )
      }
    >
      <Row className="g-2 mb-3">
        <Col md={4}>
          <RHFSearchableDropdown
            name="certificate_type"
            label="Type"
            options={CERTIFICATE_TYPES}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={4}>
          <RHFTextInput
            name="certificate_no"
            label="Certificate No."
            placeholder="e.g. Mushak-6.6 serial"
            required
          />
        </Col>
        <Col md={4}>
          <RHFDatePicker
            name="certificate_date"
            label="Date"
            required
          />
        </Col>
        <Col md={4}>
          <RHFNumberInput
            name="amount"
            label="Amount"
            min="0"
            step="0.01"
            required
          />
        </Col>
        <Col md={8}>
          <RHFSearchableDropdown
            name="tax_code"
            label="Tax Code"
            placeholder="Use the account in Sales Configuration"
            options={taxCodeOptions}
            showIcon={false}
          />
        </Col>
      </Row>

      <Table bordered size="sm" className="fs-13 align-middle mb-1">
        <thead className="table-light">
          <tr>
            <th>Open Item</th>
            <th className="text-end">Open</th>
            <th style={{ width: 160 }}>Settle</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.id}>
              <td className="font-monospace">{i.number}</td>
              <td className="text-end font-monospace">{money(i.open)}</td>
              <td>
                <Form.Control
                  size="sm"
                  type="number"
                  min="0"
                  step="0.01"
                  value={split[i.id] || ''}
                  isInvalid={Number(split[i.id]) > Number(i.open)}
                  onChange={(e) =>
                    setSplit((s) => ({ ...s, [i.id]: e.target.value }))
                  }
                />
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
      <div className={`fs-12 ${balanced ? 'text-success' : 'text-muted'}`}>
        Allocated {money(total)} of {money(certAmount)}.
      </div>
    </CrudModal>
  );
}
