'use client';

import { useEffect, useMemo } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Alert } from 'react-bootstrap';
import {
  CrudModal,
  RHFLineItemsGrid,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import { salesInvoiceCrudApi } from '../../_shared/salesO2cApi';

const SERVICE_PERIODS_SCHEMA = z
  .object({
    lines: z
      .array(
        z.object({
          id: z.union([z.string(), z.number()]),
          item_name: z.string().optional().default(''),
          net_amount: z.union([z.string(), z.number()]).optional(),
          service_start: z.string().optional().default(''),
          service_end: z.string().optional().default(''),
        })
      )
      .default([]),
  })
  .superRefine((vals, ctx) => {
    (vals.lines || []).forEach((row, idx) => {
      const hasStart = Boolean(row.service_start);
      const hasEnd = Boolean(row.service_end);
      if (hasStart !== hasEnd) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['lines', idx, hasStart ? 'service_end' : 'service_start'],
          message: 'Enter both start and end dates, or leave both blank.',
        });
      } else if (hasStart && hasEnd && row.service_end < row.service_start) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['lines', idx, 'service_end'],
          message: 'End date must be on or after start date.',
        });
      }
    });
  });

/**
 * Service periods on a draft invoice's lines. A line with both dates is billed now and earned
 * month by month: approval credits Deferred revenue and month-end runs release it.
 */
const ServicePeriodsModal = ({ show, onHide, invoice, onSaved }) => {
  const form = useForm({
    resolver: zodResolver(SERVICE_PERIODS_SCHEMA),
    defaultValues: { lines: [] },
  });

  const {
    control,
    setValue,
    reset,
    formState: { isSubmitting },
  } = form;

  useEffect(() => {
    if (!show) return;
    reset({
      lines: (invoice?.lines || []).map((l) => ({
        id: l.id,
        item_name: l.item_name || '',
        net_amount: l.net_amount ?? 0,
        service_start: l.service_start || '',
        service_end: l.service_end || '',
      })),
    });
  }, [show, invoice, reset]);

  const watchedLines = useWatch({ control, name: 'lines' }) || [];
  const invalid = watchedLines.some(
    (r) =>
      Boolean(r?.service_start) !== Boolean(r?.service_end) ||
      (r?.service_start && r?.service_end && r.service_end < r.service_start)
  );

  const columns = useMemo(
    () => [
      {
        key: 'item_name',
        name: 'item_name',
        label: 'Item',
        type: 'readonly',
        minWidth: 200,
      },
      {
        key: 'net_amount',
        name: 'net_amount',
        label: 'Net',
        type: 'computed',
        align: 'end',
        isMoney: true,
        minWidth: 110,
        compute: (row) => Number(row.net_amount || 0),
      },
      {
        key: 'service_start',
        name: 'service_start',
        label: 'Service From',
        type: 'date',
        minWidth: 165,
      },
      {
        key: 'service_end',
        name: 'service_end',
        label: 'Service To',
        type: 'date',
        minWidth: 165,
        min: (row) => row?.service_start || undefined,
      },
    ],
    []
  );

  const handleValidSubmit = async (vals) => {
    try {
      await salesInvoiceCrudApi.servicePeriods(
        invoice.id,
        (vals.lines || []).map((r) => ({
          id: r.id,
          service_start: r.service_start || null,
          service_end: r.service_end || null,
        }))
      );
      showToast('Service periods saved', 'success');
      onSaved?.();
    } catch (err) {
      handleFormError(err, form, 'Could not save the service periods');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title="Service Periods"
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Save"
      submitting={isSubmitting}
      submitDisabled={invalid}
    >
      <Alert variant="light" className="fs-12 py-2">
        Give a line both dates when it is paid for now but earned over time (an
        AMC, rental, subscription). Leave both blank to book the revenue on
        approval.
      </Alert>
      <RHFLineItemsGrid
        control={control}
        setValue={setValue}
        name="lines"
        mode="editable"
        columns={columns}
        allowAdd={false}
        allowRemove={false}
        showIndex={false}
        emptyText="No lines on this invoice."
      />
    </CrudModal>
  );
};

export default ServicePeriodsModal;
