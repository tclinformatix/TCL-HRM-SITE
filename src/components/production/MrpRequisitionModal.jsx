'use client';

import { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Form, Row, Table } from 'react-bootstrap';
import {
  CrudModal,
  RHFDatePicker,
  UniversalSearchableDropdown,
  applyServerErrors,
  showToast,
  zodResolver,
} from '@/core';
import { mrpApi } from './productionApi';
import { Field, Section, readDropdownVal } from './ProductionFormParts';

const today = () => new Date().toISOString().slice(0, 10);

const EMPTY = {
  project: '',
  cost_center: '',
  to_store: '',
  from_store: '',
  required_by_date: '',
  priority: 'MEDIUM',
  remarks: '',
};
const qty = (v) => Number(v || 0).toFixed(3);

const optStr = () =>
  z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (v == null ? '' : String(v)));

export const mrpRequisitionSchema = z.object({
  project: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0, 'Project, cost center and receiving store are required.'),
  cost_center: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0, 'Project, cost center and receiving store are required.'),
  to_store: z
    .union([z.string(), z.number(), z.null(), z.undefined()])
    .transform((v) => String(v ?? '').trim())
    .refine((v) => v.length > 0, 'Project, cost center and receiving store are required.'),
  from_store: optStr(),
  required_by_date: optStr(),
  priority: z.string().default('MEDIUM'),
  remarks: optStr(),
});

/** One draft requisition for the chosen purchase lines; the planner picks the project and cost center each time. */
const MrpRequisitionModal = ({
  show = false,
  onHide = () => {},
  run,
  lines = [],
  onSaved,
}) => {
  const company = run?.company;

  const form = useForm({
    resolver: zodResolver(mrpRequisitionSchema),
    defaultValues: EMPTY,
    mode: 'onBlur',
  });
  const {
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = form;

  const selectedProject = useWatch({ control, name: 'project' }) || '';

  useEffect(() => {
    if (show) {
      reset({
        ...EMPTY,
        to_store: run?.warehouse ? String(run.warehouse) : '',
      });
    }
  }, [show, run?.warehouse, reset]);

  const { data: lookupRes } = useQuery({
    queryKey: ['prod-mrp-req-lookups', company],
    enabled: Boolean(show && company),
    staleTime: 60_000,
    queryFn: () => mrpApi.lookups(company),
  });

  const { data: projectLookupRes } = useQuery({
    queryKey: ['prod-mrp-req-cost-centers', company, selectedProject],
    enabled: Boolean(show && company && selectedProject),
    queryFn: () => mrpApi.lookups(company, selectedProject),
  });

  const costCenters = selectedProject
    ? projectLookupRes?.data?.cost_centers || []
    : [];

  useEffect(() => {
    if (!selectedProject) {
      setValue('cost_center', '');
      return;
    }
    if (costCenters.length === 1) {
      setValue('cost_center', String(costCenters[0].id));
    } else if (!costCenters.some((c) => String(c.id) === form.getValues('cost_center'))) {
      setValue('cost_center', '');
    }
  }, [selectedProject, costCenters, setValue, form]);

  const lookups = lookupRes?.data || {
    warehouses: [],
    projects: [],
    priorities: [],
  };

  const handleValidSubmit = async (vals) => {
    try {
      const res = await mrpApi.createRequisition(run.id, {
        ...vals,
        lines: lines.map((l) => l.id),
      });
      showToast(res?.message || 'Requisition created', 'success');
      onSaved?.(res?.data);
    } catch (err) {
      const mapped = applyServerErrors(err, form.setError);
      if (!mapped) showToast(err?.message || 'Create failed', 'danger');
    }
  };

  const stores = (lookups.warehouses || []).map((w) => ({
    value: String(w.id),
    label: `${w.code} - ${w.name}`,
  }));

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={`Create Requisition — ${run?.run_no || ''}`}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel="Create Draft Requisition"
      submitting={isSubmitting}
    >
      <Row className="g-3">
        <Section title="Requisition" icon="solar:clipboard-list-broken" />
        <Field label="Project" required md={6} error={errors.project?.message}>
          <Controller
            control={control}
            name="project"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={(lookups.projects || []).map((p) => ({
                  value: p.project_code,
                  label: `${p.project_code} - ${p.project_name}`,
                }))}
                value={field.value || ''}
                onChange={(e) => field.onChange(readDropdownVal(e))}
                placeholder="Select project"
                showIcon={false}
              />
            )}
          />
        </Field>
        <Field
          label="Cost Center"
          required
          md={6}
          error={errors.cost_center?.message}
          hint={
            selectedProject && !costCenters.length
              ? 'This project has no cost center.'
              : undefined
          }
        >
          <Controller
            control={control}
            name="cost_center"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={costCenters.map((c) => ({
                  value: String(c.id),
                  label: c.cost_center_name,
                }))}
                value={field.value || ''}
                onChange={(e) => field.onChange(readDropdownVal(e))}
                placeholder="Select cost center"
                showIcon={false}
                disabled={!selectedProject}
              />
            )}
          />
        </Field>
        <Field
          label="Receiving Store"
          required
          md={6}
          error={errors.to_store?.message}
        >
          <Controller
            control={control}
            name="to_store"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={stores}
                value={field.value || ''}
                onChange={(e) => field.onChange(readDropdownVal(e))}
                placeholder="Select store"
                showIcon={false}
              />
            )}
          />
        </Field>
        <Field
          label="Issue From Store"
          md={6}
          hint="Empty means buy from a vendor."
        >
          <Controller
            control={control}
            name="from_store"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={stores}
                value={field.value || ''}
                onChange={(e) => field.onChange(readDropdownVal(e))}
                placeholder="Buy from vendor"
                showIcon={false}
              />
            )}
          />
        </Field>
        <Field label="Required By" md={4}>
          <RHFDatePicker
            control={control}
            name="required_by_date"
            min={today()}
          />
        </Field>
        <Field label="Priority" md={4}>
          <Controller
            control={control}
            name="priority"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={(lookups.priorities || []).map((p) => ({
                  value: p,
                  label: p.charAt(0) + p.slice(1).toLowerCase(),
                }))}
                value={field.value || 'MEDIUM'}
                onChange={(e) => field.onChange(readDropdownVal(e))}
                showIcon={false}
              />
            )}
          />
        </Field>
        <Field label="Remarks" md={4}>
          <Controller
            control={control}
            name="remarks"
            render={({ field }) => (
              <Form.Control
                size="sm"
                value={field.value ?? ''}
                onChange={field.onChange}
              />
            )}
          />
        </Field>
        <Section title={`Items (${lines.length})`} icon="solar:box-broken" />
        <div className="col-12">
          <Table bordered size="sm" className="fs-13 mb-0">
            <thead className="table-light">
              <tr>
                <th>Item</th>
                <th className="text-end">Short</th>
                <th className="text-end">To Request</th>
                <th>Order By</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.id}>
                  <td>
                    {l.item_name}{' '}
                    <span className="text-muted fs-11">{l.item_sku}</span>
                  </td>
                  <td className="text-end font-monospace">
                    {qty(l.net_shortage)} {l.uom_symbol}
                  </td>
                  <td className="text-end font-monospace">
                    {qty(l.suggested_quantity)} {l.uom_symbol}
                  </td>
                  <td>{l.order_by || l.need_by || '—'}</td>
                </tr>
              ))}
            </tbody>
          </Table>
          <div className="text-muted fs-12 mt-2">
            Requested in each item&apos;s purchase unit at its last purchase price;
            submit it for approval in Requisitions.
          </div>
        </div>
      </Row>
    </CrudModal>
  );
};

export default MrpRequisitionModal;
