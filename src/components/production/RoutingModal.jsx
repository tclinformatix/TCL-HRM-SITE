'use client';

import { useEffect } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Col, Form, Row, Table } from 'react-bootstrap';
import {
  AppButton,
  CrudModal,
  IconifyIcon,
  RHFCompanyField,
  UniversalSearchableDropdown,
  applyServerErrors,
  showToast,
  zodResolver,
} from '@/core';
import { routingApi } from './productionApi';
import { Field, Section, readDropdownVal } from './ProductionFormParts';

const EMPTY = { name: '', item: '', is_active: true, remarks: '' };
const nextSequence = (ops) =>
  ops.length ? Math.max(...ops.map((o) => Number(o.sequence) || 0)) + 10 : 10;
const emptyOp = (ops) => ({
  sequence: String(nextSequence(ops)),
  name: '',
  work_center: '',
  setup_hours: '0',
  run_hours_per_unit: '0',
  is_milestone: false,
  description: '',
});

export const buildRoutingSchema = (inUse = false) =>
  z
    .object({
      name: z
        .union([z.string(), z.null(), z.undefined()])
        .transform((v) => String(v ?? '').trim())
        .refine((v) => v.length > 0, 'Name the routing.'),
      item: z
        .union([z.string(), z.number(), z.null(), z.undefined()])
        .optional()
        .transform((v) => (v == null ? '' : String(v))),
      is_active: z.boolean().default(true),
      remarks: z
        .union([z.string(), z.null(), z.undefined()])
        .optional()
        .transform((v) => (v == null ? '' : String(v))),
      operations: z.array(z.any()).default([]),
    })
    .superRefine((vals, ctx) => {
      if (inUse) return;
      const rows = (vals.operations || []).filter(
        (o) => o?.work_center || o?.name
      );
      if (rows.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['operations'],
          message: 'Add at least one operation.',
        });
        return;
      }
      if (rows.some((o) => !o?.name || !o?.work_center || o?.sequence === '')) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['operations'],
          message:
            'Every operation needs a sequence, a name and a work center.',
        });
      }
    });

/** Create / edit a routing and its operations (replaced on save). A routing an approved BOM uses is read-only. */
const RoutingModal = ({
  show = false,
  onHide = () => {},
  companyId = '',
  company = '',
  routingId = null,
  record = null,
  recordId = null,
  onSaved,
  onSubmit,
  onSuccess,
  submitting = false,
  guideId,
}) => {
  const resolvedId = routingId || record?.id || recordId || null;
  const isEdit = Boolean(resolvedId);
  const propCompanyId = companyId || company || record?.company || '';

  const { data: detailRes, isLoading: loadingDetail } = useQuery({
    queryKey: ['prod-routing-detail', resolvedId],
    enabled: Boolean(show && isEdit),
    queryFn: () => routingApi.detail(resolvedId),
  });

  const inUse = Boolean(isEdit && detailRes?.data?.in_use);

  const form = useForm({
    resolver: zodResolver(buildRoutingSchema(inUse)),
    defaultValues: { ...EMPTY, _company: String(propCompanyId || ''), operations: [emptyOp([])] },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    getValues,
    formState: { errors, isSubmitting },
  } = form;

  const watchedCompany = useWatch({ control, name: '_company' }) || '';
  const resolvedCompanyId = propCompanyId || watchedCompany || '';

  const { data: lookupRes, isLoading: loadingLookups } = useQuery({
    queryKey: ['prod-routing-lookups', resolvedCompanyId],
    enabled: Boolean(show && resolvedCompanyId),
    staleTime: 60_000,
    queryFn: () => routingApi.lookups(resolvedCompanyId),
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'operations',
  });

  useEffect(() => {
    if (!show) return;
    if (isEdit) {
      const doc = detailRes?.data;
      if (!doc || !doc.id) return;
      reset({
        _company: String(doc.company || propCompanyId || ''),
        name: doc.name || '',
        item: doc.item || '',
        is_active: doc.is_active ?? true,
        remarks: doc.remarks || '',
        operations: (doc.operations || []).map((o) => ({
          ...o,
          sequence: String(o.sequence),
          work_center: o.work_center ? String(o.work_center) : '',
          setup_hours: String(o.setup_hours ?? '0'),
          run_hours_per_unit: String(o.run_hours_per_unit ?? '0'),
          is_milestone: Boolean(o.is_milestone),
        })),
      });
    } else {
      reset({ ...EMPTY, _company: String(propCompanyId || ''), operations: [emptyOp([])] });
    }
  }, [show, isEdit, detailRes, propCompanyId, reset]);

  const lookups = lookupRes?.data || {};
  const workCenters = (lookups.work_centers || []).map((w) => ({
    value: String(w.id),
    label: `${w.name} (${w.code})`,
  }));
  const items = (lookups.items || []).map((i) => ({
    value: String(i.id),
    label: `${i.name} (${i.sku})`,
  }));

  const handleValidSubmit = async (vals) => {
    const rows = (vals.operations || []).filter((o) => o?.work_center || o?.name);
    const payload = {
      company: resolvedCompanyId,
      name: vals.name,
      is_active: vals.is_active,
      remarks: vals.remarks,
    };
    if (!inUse) {
      payload.item = vals.item || null;
      payload.operations = rows.map(
        ({
          sequence,
          name,
          work_center,
          setup_hours,
          run_hours_per_unit,
          is_milestone,
          description,
        }) => ({
          sequence: Number(sequence),
          name,
          work_center,
          setup_hours: setup_hours || 0,
          run_hours_per_unit: run_hours_per_unit || 0,
          is_milestone: Boolean(is_milestone),
          description: description || '',
        })
      );
    }

    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      const res = isEdit
        ? await routingApi.update(resolvedId, payload)
        : await routingApi.create(payload);
      showToast(res?.message || 'Saved', 'success');
      onSaved?.(res?.data);
      onSuccess?.();
      onHide?.();
    } catch (err) {
      const mapped = applyServerErrors(err, form.setError);
      if (!mapped) showToast(err?.message || 'Save failed', 'danger');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Routing' : 'New Routing'}
      size="xl"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Create Routing'}
      submitting={submitting || isSubmitting}
      loading={loadingLookups || loadingDetail}
      guideId={guideId}
    >
      <Row className="g-3">
        {!isEdit && !propCompanyId && (
          <RHFCompanyField
            name="_company"
            col={12}
            utilsApi={routingApi.getUtils}
            resetFieldsOnChange={['item']}
            required
            disabled={submitting || isSubmitting}
          />
        )}
        <Section title="Routing" icon="solar:routing-2-broken" />
        <Field label="Name" required md={5} error={errors.name?.message}>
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
        <Field
          label="For Item"
          md={4}
          hint="Leave blank for a routing any item may use."
        >
          <Controller
            control={control}
            name="item"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={items}
                value={field.value ? String(field.value) : ''}
                onChange={(e) => field.onChange(readDropdownVal(e))}
                placeholder="Any producible item"
                showIcon={false}
                disabled={inUse}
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
                id="routing-active"
                label={field.value ? 'Active' : 'Inactive'}
                checked={Boolean(field.value)}
                onChange={(e) => field.onChange(e.target.checked)}
              />
            )}
          />
        </Field>
        <Field label="Remarks" md={12}>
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

        <Section title="Operations" icon="solar:list-check-broken" />
        {inUse && (
          <Col xs={12}>
            <div className="alert alert-warning fs-13 mb-0">
              An approved or pending BOM uses this routing, so its operations are
              fixed. Copy the routing to change them.
            </div>
          </Col>
        )}
        <Col xs={12}>
          <div className="table-responsive">
            <Table bordered size="sm" className="align-middle fs-13 mb-2">
              <thead className="table-light">
                <tr>
                  <th style={{ width: 90 }}>Seq.</th>
                  <th style={{ minWidth: 180 }}>Operation</th>
                  <th style={{ minWidth: 220 }}>Work Center</th>
                  <th style={{ width: 120 }}>Setup h</th>
                  <th style={{ width: 140 }}>Run h / unit</th>
                  <th style={{ width: 90 }} className="text-center">
                    Milestone
                  </th>
                  {!inUse && <th style={{ width: 40 }} />}
                </tr>
              </thead>
              <tbody>
                {fields.map((row, i) => (
                  <tr key={row.id}>
                    <td>
                      <Controller
                        control={control}
                        name={`operations.${i}.sequence`}
                        render={({ field }) => (
                          <Form.Control
                            size="sm"
                            type="number"
                            min="1"
                            disabled={inUse}
                            value={field.value ?? ''}
                            onChange={field.onChange}
                          />
                        )}
                      />
                    </td>
                    <td>
                      <Controller
                        control={control}
                        name={`operations.${i}.name`}
                        render={({ field }) => (
                          <Form.Control
                            size="sm"
                            disabled={inUse}
                            value={field.value ?? ''}
                            onChange={field.onChange}
                          />
                        )}
                      />
                    </td>
                    <td>
                      <Controller
                        control={control}
                        name={`operations.${i}.work_center`}
                        render={({ field }) => (
                          <UniversalSearchableDropdown
                            options={workCenters}
                            value={field.value ? String(field.value) : ''}
                            onChange={(e) => field.onChange(readDropdownVal(e))}
                            placeholder="Select work center"
                            showIcon={false}
                            disabled={inUse}
                          />
                        )}
                      />
                    </td>
                    <td>
                      <Controller
                        control={control}
                        name={`operations.${i}.setup_hours`}
                        render={({ field }) => (
                          <Form.Control
                            size="sm"
                            type="number"
                            min="0"
                            step="0.001"
                            disabled={inUse}
                            value={field.value ?? ''}
                            onChange={field.onChange}
                          />
                        )}
                      />
                    </td>
                    <td>
                      <Controller
                        control={control}
                        name={`operations.${i}.run_hours_per_unit`}
                        render={({ field }) => (
                          <Form.Control
                            size="sm"
                            type="number"
                            min="0"
                            step="0.000001"
                            disabled={inUse}
                            value={field.value ?? ''}
                            onChange={field.onChange}
                          />
                        )}
                      />
                    </td>
                    <td className="text-center">
                      <Controller
                        control={control}
                        name={`operations.${i}.is_milestone`}
                        render={({ field }) => (
                          <Form.Check
                            checked={Boolean(field.value)}
                            disabled={inUse}
                            onChange={(e) => field.onChange(e.target.checked)}
                            aria-label="Milestone"
                          />
                        )}
                      />
                    </td>
                    {!inUse && (
                      <td className="text-center">
                        <button
                          type="button"
                          className="btn btn-link text-danger p-0"
                          aria-label="Remove operation"
                          onClick={() => remove(i)}
                        >
                          <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
          {errors.operations?.message && (
            <div className="text-danger fs-12 mb-2">
              {errors.operations.message}
            </div>
          )}
          {!inUse && (
            <AppButton
              size="sm"
              variant="soft-primary"
              icon="solar:add-circle-broken"
              onClick={() => append(emptyOp(getValues('operations') || []))}
            >
              Add Operation
            </AppButton>
          )}
          <div className="text-muted fs-12 mt-2">
            Setup hours are charged once per production order; run hours per unit
            of output in the item&apos;s base unit.
          </div>
        </Col>
      </Row>
    </CrudModal>
  );
};

export default RoutingModal;
