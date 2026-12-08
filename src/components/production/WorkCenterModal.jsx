'use client';

import { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  RHFCompanyField,
  UniversalSearchableDropdown,
  applyServerErrors,
  showToast,
  zodResolver,
} from '@/core';
import { workCenterApi } from './productionApi';
import {
  DEFAULT_WORKING_DAYS,
  WEEKDAYS,
  WORK_CENTER_KINDS,
  toggleWorkingDay,
  weeklyHours,
} from './productionHelpers';
import { Field, Section, readDropdownVal } from './ProductionFormParts';

export const workCenterSchema = z.object({
  name: z
    .union([z.string(), z.null(), z.undefined()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0, 'Name the work center.'),
  kind: z.string().default('MACHINE'),
  parent: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v))),
  warehouse: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v))),
  cost_center: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => String(v ?? '').trim())
    .refine(
      (v) => v.length > 0,
      'Choose the cost center its spend is booked to.'
    ),
  capacity_per_hour: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v))),
  capacity_uom: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v))),
  hours_per_day: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '8' : String(v))),
  working_days: z
    .array(z.number())
    .min(1, 'Pick at least one working day.')
    .default(DEFAULT_WORKING_DAYS),
  is_active: z.boolean().default(true),
  remarks: z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v))),
});

const EMPTY = {
  name: '',
  kind: 'MACHINE',
  parent: '',
  warehouse: '',
  cost_center: '',
  capacity_per_hour: '',
  capacity_uom: '',
  hours_per_day: '8',
  working_days: DEFAULT_WORKING_DAYS,
  is_active: true,
  remarks: '',
};

const opts = (rows, label) =>
  (rows || []).map((r) => ({ value: String(r.id), label: label(r) }));

/** Create / edit a work center (its rates are managed on the detail page). */
const WorkCenterModal = ({
  show = false,
  onHide = () => {},
  companyId = '',
  company = '',
  workCenterId = null,
  record = null,
  recordId = null,
  onSaved,
  onSubmit,
  onSuccess,
  submitting = false,
  guideId,
}) => {
  const resolvedId = workCenterId || record?.id || recordId || null;
  const isEdit = Boolean(resolvedId);
  const propCompanyId = companyId || company || record?.company || '';

  const form = useForm({
    resolver: zodResolver(workCenterSchema),
    defaultValues: { ...EMPTY, _company: String(propCompanyId || '') },
    mode: 'onBlur',
  });
  const {
    control,
    reset,
    formState: { errors, isSubmitting },
  } = form;

  const watchedCompany = useWatch({ control, name: '_company' }) || '';
  const resolvedCompanyId = propCompanyId || watchedCompany || '';
  const hoursPerDay = useWatch({ control, name: 'hours_per_day' });
  const workingDays = useWatch({ control, name: 'working_days' }) || [];

  const { data: lookupRes, isLoading: loadingLookups } = useQuery({
    queryKey: ['prod-wc-lookups', resolvedCompanyId],
    enabled: Boolean(show && resolvedCompanyId),
    staleTime: 60_000,
    queryFn: () => workCenterApi.lookups(resolvedCompanyId),
  });

  const { data: detailRes, isLoading: loadingDetail } = useQuery({
    queryKey: ['prod-wc-detail', resolvedId],
    enabled: Boolean(show && isEdit),
    queryFn: () => workCenterApi.detail(resolvedId),
  });

  useEffect(() => {
    if (!show) return;
    if (isEdit) {
      const doc = detailRes?.data;
      if (!doc || !doc.id) return;
      reset({
        ...EMPTY,
        ...Object.fromEntries(
          Object.keys(EMPTY).map((k) => {
            if (k === 'working_days') {
              return [k, doc[k] ?? DEFAULT_WORKING_DAYS];
            }
            if (k === 'is_active') {
              return [k, doc[k] ?? true];
            }
            return [k, doc[k] == null ? '' : String(doc[k])];
          })
        ),
        _company: String(doc.company || propCompanyId || ''),
      });
    } else {
      reset({ ...EMPTY, _company: String(propCompanyId || '') });
    }
  }, [show, isEdit, detailRes, propCompanyId, reset]);

  const lookups = lookupRes?.data || {};
  const parents = opts(
    (lookups.parents || []).filter((p) => String(p.id) !== String(resolvedId)),
    (p) => `${p.name} (${p.code})`
  );

  const handleValidSubmit = async (vals) => {
    const payload = {
      ...vals,
      company: resolvedCompanyId,
      parent: vals.parent || null,
      warehouse: vals.warehouse || null,
      capacity_per_hour:
        vals.capacity_per_hour === '' ? null : vals.capacity_per_hour,
      capacity_uom: vals.capacity_uom || null,
    };

    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      const res = isEdit
        ? await workCenterApi.update(resolvedId, payload)
        : await workCenterApi.create(payload);
      showToast(res?.message || 'Saved', 'success');
      onSaved?.(res?.data);
      onSuccess?.();
      onHide?.();
    } catch (err) {
      const mapped = applyServerErrors(err, form.setError);
      if (!mapped) showToast(err?.message || 'Save failed', 'danger');
    }
  };

  const dd = (key, list, placeholder) => (
    <Controller
      control={control}
      name={key}
      render={({ field }) => (
        <UniversalSearchableDropdown
          options={list}
          value={field.value ? String(field.value) : ''}
          onChange={(e) => field.onChange(readDropdownVal(e))}
          placeholder={placeholder}
          showIcon={false}
        />
      )}
    />
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Work Center' : 'New Work Center'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Create Work Center'}
      submitting={submitting || isSubmitting}
      loading={loadingLookups || loadingDetail}
      guideId={guideId}
    >
      <Row className="g-3">
        {!isEdit && !propCompanyId && (
          <RHFCompanyField
            name="_company"
            col={12}
            utilsApi={workCenterApi.getUtils}
            resetFieldsOnChange={['parent', 'cost_center', 'warehouse', 'capacity_uom']}
            required
            disabled={submitting || isSubmitting}
          />
        )}
        <Section title="Work Center" icon="solar:settings-minimalistic-broken" />
        <Field label="Name" required md={6} error={errors.name?.message}>
          <Controller
            control={control}
            name="name"
            render={({ field }) => (
              <Form.Control
                size="sm"
                value={field.value ?? ''}
                onChange={field.onChange}
                isInvalid={Boolean(errors.name)}
              />
            )}
          />
        </Field>
        <Field label="Kind" required md={3}>
          {dd('kind', WORK_CENTER_KINDS, 'Kind')}
        </Field>
        <Field label="Inside" md={3} hint="The plant a line or machine sits in.">
          {dd('parent', parents, 'None')}
        </Field>
        <Field
          label="Cost Center"
          required
          md={6}
          hint="Where the plant's actual spend is booked."
          error={errors.cost_center?.message}
        >
          {dd(
            'cost_center',
            opts(lookups.cost_centers, (c) => c.cost_center_name),
            'Select cost center'
          )}
        </Field>
        <Field
          label="Warehouse"
          md={6}
          hint="Store components come from and output goes to."
        >
          {dd(
            'warehouse',
            opts(lookups.warehouses, (w) => `${w.name} (${w.code})`),
            'Select warehouse'
          )}
        </Field>
        <Section title="Capacity" icon="solar:chart-2-broken" />
        <Field label="Output per Hour" md={4}>
          <Controller
            control={control}
            name="capacity_per_hour"
            render={({ field }) => (
              <Form.Control
                size="sm"
                type="number"
                min="0"
                step="0.001"
                value={field.value ?? ''}
                onChange={field.onChange}
              />
            )}
          />
        </Field>
        <Field label="Capacity Unit" md={4}>
          {dd(
            'capacity_uom',
            opts(lookups.uoms, (u) => `${u.name} (${u.symbol})`),
            'Unit'
          )}
        </Field>
        <Field label="Hours per Day" md={4}>
          <Controller
            control={control}
            name="hours_per_day"
            render={({ field }) => (
              <Form.Control
                size="sm"
                type="number"
                min="0"
                max="24"
                step="0.5"
                value={field.value ?? ''}
                onChange={field.onChange}
              />
            )}
          />
        </Field>
        <Field
          label="Working Days"
          md={12}
          error={errors.working_days?.message}
          hint={`Available hours = hours per day × these days — ${weeklyHours(hoursPerDay, workingDays)} h in a normal week. Used by the utilisation report.`}
        >
          <Controller
            control={control}
            name="working_days"
            render={({ field }) => (
              <div className="d-flex flex-wrap gap-3">
                {WEEKDAYS.map((d) => (
                  <Form.Check
                    key={d.value}
                    inline
                    type="checkbox"
                    id={`wc-day-${d.value}`}
                    label={d.label}
                    checked={(field.value || []).includes(d.value)}
                    onChange={() =>
                      field.onChange(toggleWorkingDay(field.value || [], d.value))
                    }
                  />
                ))}
              </div>
            )}
          />
        </Field>
        <Field label="Remarks" md={9}>
          <Controller
            control={control}
            name="remarks"
            render={({ field }) => (
              <Form.Control
                size="sm"
                as="textarea"
                rows={2}
                value={field.value ?? ''}
                onChange={field.onChange}
              />
            )}
          />
        </Field>
        <Field label="Status" md={3}>
          <Controller
            control={control}
            name="is_active"
            render={({ field }) => (
              <Form.Check
                type="switch"
                id="wc-active"
                label={field.value ? 'Active' : 'Inactive'}
                checked={Boolean(field.value)}
                onChange={(e) => field.onChange(e.target.checked)}
              />
            )}
          />
        </Field>
      </Row>
    </CrudModal>
  );
};

export default WorkCenterModal;
