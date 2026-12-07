'use client';

import { useEffect, useMemo, useState } from 'react';
import { Controller, useFieldArray, useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { useQuery } from '@tanstack/react-query';
import { Col, Form, Row, Table } from 'react-bootstrap';
import {
  AppButton,
  CrudModal,
  IconifyIcon,
  RHFDatePicker,
  UniversalSearchableDropdown,
  applyServerErrors,
  showToast,
  zodResolver,
} from '@/core';
import { bomApi } from './productionApi';
import {
  ISSUE_METHODS,
  OUTPUT_TYPES,
  grossQuantity,
  mainCostShare,
} from './productionHelpers';
import { Field, Section, readDropdownVal } from './ProductionFormParts';

const today = () => new Date().toISOString().slice(0, 10);

const EMPTY = {
  name: '',
  item: '',
  output_quantity: '1',
  output_uom: '',
  routing: '',
  is_default: true,
  valid_from: '',
  remarks: '',
};
const EMPTY_COMPONENT = {
  item: '',
  item_label: '',
  quantity: '',
  uom: '',
  scrap_percent: '0',
  issue_method: 'MANUAL',
  operation_sequence: '',
  notes: '',
};
const EMPTY_OUTPUT = {
  item: '',
  item_label: '',
  output_type: 'BY_PRODUCT',
  quantity: '',
  uom: '',
  cost_share_percent: '0',
  recovery_unit_value: '0',
};

const toRow = (line) => ({
  ...line,
  item: line.item ? String(line.item) : '',
  item_label: `${line.item_name} (${line.item_sku})`,
  uom: line.uom ? String(line.uom) : '',
  ...Object.fromEntries(
    [
      'quantity',
      'scrap_percent',
      'cost_share_percent',
      'recovery_unit_value',
    ]
      .filter((k) => k in line)
      .map((k) => [k, String(line[k])])
  ),
  operation_sequence:
    line.operation_sequence == null ? '' : String(line.operation_sequence),
});

export const bomSchema = z
  .object({
    name: z
      .union([z.string(), z.null(), z.undefined()])
      .transform((v) => String(v ?? '').trim())
      .refine((v) => v.length > 0, 'Name the BOM.'),
    item: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .transform((v) => String(v ?? '').trim())
      .refine((v) => v.length > 0, 'Choose the item this BOM makes.'),
    output_quantity: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .transform((v) => String(v ?? '').trim())
      .refine(
        (v) => Number(v) > 0,
        'The output quantity must be above zero.'
      ),
    output_uom: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v == null ? '' : String(v))),
    routing: z
      .union([z.string(), z.number(), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v == null ? '' : String(v))),
    is_default: z.boolean().default(true),
    valid_from: z
      .union([z.string(), z.null(), z.undefined()])
      .transform((v) => String(v ?? '').trim())
      .refine((v) => v.length > 0, 'Valid From date is required.'),
    remarks: z
      .union([z.string(), z.null(), z.undefined()])
      .optional()
      .transform((v) => (v == null ? '' : String(v))),
    components: z.array(z.any()).default([]),
    outputs: z.array(z.any()).default([]),
  })
  .superRefine((vals, ctx) => {
    const rows = (vals.components || []).filter((c) => c?.item);
    if (rows.some((c) => !(Number(c.quantity) > 0))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['components'],
        message: 'Every component needs a quantity above zero.',
      });
    }
    const outs = (vals.outputs || []).filter((o) => o?.item);
    if (outs.some((o) => !(Number(o.quantity) > 0))) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['outputs'],
        message: 'Every co-/by-product needs a quantity above zero.',
      });
    }
    if (mainCostShare(outs) <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['outputs'],
        message:
          'Co-product cost shares must leave part of the cost for the main product.',
      });
    }
  });

/** Create / edit a draft BOM: header, components and co-/by-products (both replaced on save). */
const BomModal = ({
  show = false,
  onHide = () => {},
  companyId = '',
  company = '',
  bomId = null,
  record = null,
  recordId = null,
  onSaved,
  onSubmit,
  onSuccess,
  submitting = false,
  guideId,
}) => {
  const resolvedId = bomId || record?.id || recordId || null;
  const isEdit = Boolean(resolvedId);
  const resolvedCompanyId = companyId || company || record?.company || '';

  const [search, setSearch] = useState('');
  const [items, setItems] = useState([]);

  const form = useForm({
    resolver: zodResolver(bomSchema),
    defaultValues: {
      ...EMPTY,
      valid_from: today(),
      components: [{ ...EMPTY_COMPONENT }],
      outputs: [],
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = form;

  const componentsFieldArray = useFieldArray({ control, name: 'components' });
  const outputsFieldArray = useFieldArray({ control, name: 'outputs' });

  const selectedItem = useWatch({ control, name: 'item' }) || '';
  const selectedRouting = useWatch({ control, name: 'routing' }) || '';
  const watchedComponents = useWatch({ control, name: 'components' }) || [];
  const watchedOutputs = useWatch({ control, name: 'outputs' }) || [];

  const { data: lookupRes, isLoading: loadingLookups } = useQuery({
    queryKey: ['prod-bom-lookups', resolvedCompanyId],
    enabled: Boolean(show && resolvedCompanyId),
    staleTime: 60_000,
    queryFn: () => bomApi.lookups(resolvedCompanyId),
  });

  const { data: detailRes, isLoading: loadingDetail } = useQuery({
    queryKey: ['prod-bom-detail', resolvedId],
    enabled: Boolean(show && isEdit),
    queryFn: () => bomApi.detail(resolvedId),
  });

  const detailDoc = isEdit ? detailRes?.data : null;
  const version = detailDoc?.version || 1;
  const fixed = version > 1;

  useEffect(() => {
    if (!show) return;
    if (isEdit) {
      if (!detailDoc || !detailDoc.id) return;
      reset({
        ...EMPTY,
        ...Object.fromEntries(
          Object.keys(EMPTY).map((k) => {
            if (k === 'is_default') return [k, detailDoc[k] ?? true];
            return [k, detailDoc[k] == null ? '' : String(detailDoc[k])];
          })
        ),
        output_quantity: String(detailDoc.output_quantity ?? '1'),
        routing: detailDoc.routing ? String(detailDoc.routing) : '',
        components: (detailDoc.components || []).map(toRow),
        outputs: (detailDoc.outputs || []).map(toRow),
      });
    } else {
      reset({
        ...EMPTY,
        valid_from: today(),
        components: [{ ...EMPTY_COMPONENT }],
        outputs: [],
      });
    }
  }, [show, isEdit, detailDoc, reset]);

  useEffect(() => {
    if (!show || !resolvedCompanyId) return;
    const timer = setTimeout(() => {
      bomApi
        .items(resolvedCompanyId, search)
        .then((r) => setItems(r?.data || []))
        .catch(() => setItems([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [show, resolvedCompanyId, search]);

  const itemOptions = useMemo(() => {
    const list = items.map((i) => ({
      value: String(i.id),
      label: `${i.name} (${i.sku})`,
      uom: i.base_uom ? String(i.base_uom) : '',
    }));
    [...watchedComponents, ...watchedOutputs].forEach((l) => {
      if (l?.item && !list.some((o) => o.value === String(l.item))) {
        list.push({
          value: String(l.item),
          label: l.item_label || String(l.item),
          uom: l.uom ? String(l.uom) : '',
        });
      }
    });
    return list;
  }, [items, watchedComponents, watchedOutputs]);

  const lookups = lookupRes?.data || {};
  const uoms = (lookups.uoms || []).map((u) => ({
    value: String(u.id),
    label: u.symbol,
  }));
  const producible = (lookups.producible_items || []).map((i) => ({
    value: String(i.id),
    label: `${i.name} (${i.sku})`,
    uom: i.base_uom ? String(i.base_uom) : '',
  }));
  const routings = (lookups.routings || []).filter(
    (r) => !r.item || String(r.item) === String(selectedItem)
  );
  const sequences = (
    routings.find((r) => String(r.id) === String(selectedRouting))?.operations ||
    []
  ).map((o) => ({
    value: String(o.sequence),
    label: `${o.sequence} · ${o.name}`,
  }));

  const share = mainCostShare(watchedOutputs);

  const pickItem = (fieldName, index) => (e) => {
    const nextVal = readDropdownVal(e);
    const option = itemOptions.find((o) => o.value === nextVal);
    setValue(`${fieldName}.${index}.item`, nextVal);
    setValue(`${fieldName}.${index}.item_label`, option?.label || '');
    setValue(`${fieldName}.${index}.uom`, option?.uom || '');
    setSearch('');
  };

  const handleValidSubmit = async (vals) => {
    const rows = (vals.components || []).filter((c) => c?.item);
    const outs = (vals.outputs || []).filter((o) => o?.item);
    const payload = {
      company: resolvedCompanyId,
      name: vals.name,
      output_quantity: vals.output_quantity,
      output_uom: vals.output_uom || undefined,
      routing: vals.routing || null,
      is_default: vals.is_default,
      valid_from: vals.valid_from,
      remarks: vals.remarks,
      components: rows.map(
        ({
          item,
          quantity,
          uom,
          scrap_percent,
          issue_method,
          operation_sequence,
          notes,
        }) => ({
          item,
          quantity,
          uom: uom || undefined,
          scrap_percent: scrap_percent || 0,
          issue_method,
          operation_sequence:
            operation_sequence === '' || operation_sequence == null
              ? null
              : Number(operation_sequence),
          notes: notes || '',
        })
      ),
      outputs: outs.map(
        ({
          item,
          output_type,
          quantity,
          uom,
          cost_share_percent,
          recovery_unit_value,
        }) => ({
          item,
          output_type,
          quantity,
          uom: uom || undefined,
          cost_share_percent: cost_share_percent || 0,
          recovery_unit_value: recovery_unit_value || 0,
        })
      ),
    };
    if (!fixed) payload.item = vals.item;

    try {
      if (onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      const res = isEdit
        ? await bomApi.update(resolvedId, payload)
        : await bomApi.create(payload);
      showToast(res?.message || 'Saved', 'success');
      onSaved?.(res?.data);
      onSuccess?.();
      onHide?.();
    } catch (err) {
      const mapped = applyServerErrors(err, form.setError);
      if (!mapped) showToast(err?.message || 'Save failed', 'danger');
    }
  };

  const renderDropdown = (name, options, placeholder, extraProps = {}) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <UniversalSearchableDropdown
          options={options}
          value={field.value ? String(field.value) : ''}
          onChange={(e) => {
            const val = readDropdownVal(e);
            field.onChange(val);
            extraProps.onSelectValue?.(val);
          }}
          placeholder={placeholder}
          showIcon={false}
          disabled={extraProps.disabled}
          onSearchChange={extraProps.onSearchChange}
        />
      )}
    />
  );

  const renderNumber = (name, extraProps = {}) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Form.Control
          size="sm"
          type="number"
          min="0"
          step={extraProps.step || '0.001'}
          max={extraProps.max}
          disabled={extraProps.disabled}
          value={field.value ?? ''}
          onChange={field.onChange}
        />
      )}
    />
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? `Edit BOM${fixed ? ` — v${version}` : ''}` : 'New BOM'}
      size="xl"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Create BOM'}
      submitting={submitting || isSubmitting}
      loading={loadingLookups || loadingDetail}
      guideId={guideId}
    >
      <Row className="g-3">
        <Section title="Bill of Material" icon="solar:layers-minimalistic-broken" />
        <Field label="Name" required md={4} error={errors.name?.message}>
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
          label="Makes"
          required
          md={4}
          error={errors.item?.message}
          hint={fixed ? 'Fixed for later versions.' : 'Only items marked producible.'}
        >
          {renderDropdown('item', producible, 'Select item', {
            disabled: fixed,
            onSelectValue: (v) => {
              const found = producible.find((p) => p.value === v);
              setValue('output_uom', found?.uom || '');
              setValue('routing', '');
            },
          })}
        </Field>
        <Field
          label="Batch Output"
          required
          md={2}
          error={errors.output_quantity?.message}
        >
          {renderNumber('output_quantity')}
        </Field>
        <Field label="Unit" md={2}>
          {renderDropdown('output_uom', uoms, 'Base unit')}
        </Field>
        <Field
          label="Routing"
          md={4}
          hint="Operations and work centers the batch passes through."
        >
          {renderDropdown(
            'routing',
            routings.map((r) => ({
              value: String(r.id),
              label: `${r.name} (${r.code})`,
            })),
            'No routing',
            { disabled: !selectedItem }
          )}
        </Field>
        <Field label="Valid From" required md={2} error={errors.valid_from?.message}>
          <RHFDatePicker control={control} name="valid_from" />
        </Field>
        <Field label="Default" md={2} hint="Production uses the default BOM.">
          <Controller
            control={control}
            name="is_default"
            render={({ field }) => (
              <Form.Check
                type="switch"
                id="bom-default"
                label={field.value ? 'Default' : 'Alternate'}
                checked={Boolean(field.value)}
                onChange={(e) => field.onChange(e.target.checked)}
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

        <Section title="Components" icon="solar:box-broken" />
        <Col xs={12}>
          <div className="table-responsive">
            <Table bordered size="sm" className="align-middle fs-13 mb-2">
              <thead className="table-light">
                <tr>
                  <th style={{ minWidth: 240 }}>Item</th>
                  <th style={{ width: 120 }}>Quantity</th>
                  <th style={{ width: 110 }}>Unit</th>
                  <th style={{ width: 100 }}>Scrap %</th>
                  <th style={{ width: 110 }} className="text-end">
                    Gross
                  </th>
                  <th style={{ minWidth: 170 }}>Issue</th>
                  <th style={{ minWidth: 160 }}>At Operation</th>
                  <th style={{ width: 40 }} />
                </tr>
              </thead>
              <tbody>
                {componentsFieldArray.fields.map((row, i) => {
                  const comp = watchedComponents[i] || row;
                  return (
                    <tr key={row.id}>
                      <td>
                        <Controller
                          control={control}
                          name={`components.${i}.item`}
                          render={({ field }) => (
                            <UniversalSearchableDropdown
                              options={itemOptions}
                              value={field.value ? String(field.value) : ''}
                              onSearchChange={setSearch}
                              onChange={pickItem('components', i)}
                              placeholder="Search item"
                              showIcon={false}
                            />
                          )}
                        />
                      </td>
                      <td>{renderNumber(`components.${i}.quantity`)}</td>
                      <td>
                        {renderDropdown(`components.${i}.uom`, uoms, 'Base')}
                      </td>
                      <td>
                        {renderNumber(`components.${i}.scrap_percent`, {
                          max: 99,
                          step: '0.01',
                        })}
                      </td>
                      <td className="text-end font-monospace">
                        {grossQuantity(comp?.quantity, comp?.scrap_percent).toFixed(
                          3
                        )}
                      </td>
                      <td>
                        {renderDropdown(
                          `components.${i}.issue_method`,
                          ISSUE_METHODS,
                          'Issue'
                        )}
                      </td>
                      <td>
                        {renderDropdown(
                          `components.${i}.operation_sequence`,
                          sequences,
                          'Start',
                          { disabled: !sequences.length }
                        )}
                      </td>
                      <td className="text-center">
                        <button
                          type="button"
                          className="btn btn-link text-danger p-0"
                          aria-label="Remove component"
                          onClick={() => componentsFieldArray.remove(i)}
                        >
                          <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          </div>
          {errors.components?.message && (
            <div className="text-danger fs-12 mb-2">
              {errors.components.message}
            </div>
          )}
          <AppButton
            size="sm"
            variant="soft-primary"
            icon="solar:add-circle-broken"
            onClick={() => componentsFieldArray.append({ ...EMPTY_COMPONENT })}
          >
            Add Component
          </AppButton>
          <div className="text-muted fs-12 mt-2">
            Quantities are per batch output. A producible component is made from
            its own default BOM.
          </div>
        </Col>

        <Section
          title="Co-products & By-products"
          icon="solar:share-circle-broken"
        />
        <Col xs={12}>
          {outputsFieldArray.fields.length > 0 && (
            <div className="table-responsive">
              <Table bordered size="sm" className="align-middle fs-13 mb-2">
                <thead className="table-light">
                  <tr>
                    <th style={{ minWidth: 240 }}>Item</th>
                    <th style={{ minWidth: 150 }}>Type</th>
                    <th style={{ width: 120 }}>Quantity</th>
                    <th style={{ width: 110 }}>Unit</th>
                    <th style={{ width: 140 }}>Cost Share %</th>
                    <th style={{ width: 150 }}>Recovery / unit</th>
                    <th style={{ width: 40 }} />
                  </tr>
                </thead>
                <tbody>
                  {outputsFieldArray.fields.map((row, i) => {
                    const out = watchedOutputs[i] || row;
                    return (
                      <tr key={row.id}>
                        <td>
                          <Controller
                            control={control}
                            name={`outputs.${i}.item`}
                            render={({ field }) => (
                              <UniversalSearchableDropdown
                                options={itemOptions}
                                value={field.value ? String(field.value) : ''}
                                onSearchChange={setSearch}
                                onChange={pickItem('outputs', i)}
                                placeholder="Search item"
                                showIcon={false}
                              />
                            )}
                          />
                        </td>
                        <td>
                          {renderDropdown(
                            `outputs.${i}.output_type`,
                            OUTPUT_TYPES,
                            'Type'
                          )}
                        </td>
                        <td>{renderNumber(`outputs.${i}.quantity`)}</td>
                        <td>{renderDropdown(`outputs.${i}.uom`, uoms, 'Base')}</td>
                        <td>
                          {renderNumber(`outputs.${i}.cost_share_percent`, {
                            disabled: out?.output_type !== 'CO_PRODUCT',
                            max: 100,
                            step: '0.01',
                          })}
                        </td>
                        <td>
                          {renderNumber(`outputs.${i}.recovery_unit_value`, {
                            disabled: out?.output_type !== 'BY_PRODUCT',
                          })}
                        </td>
                        <td className="text-center">
                          <button
                            type="button"
                            className="btn btn-link text-danger p-0"
                            aria-label="Remove output"
                            onClick={() => outputsFieldArray.remove(i)}
                          >
                            <IconifyIcon icon="solar:trash-bin-minimalistic-broken" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </Table>
            </div>
          )}
          {errors.outputs?.message && (
            <div className="text-danger fs-12 mb-2">
              {errors.outputs.message}
            </div>
          )}
          <div className="d-flex align-items-center gap-3">
            <AppButton
              size="sm"
              variant="soft-primary"
              icon="solar:add-circle-broken"
              onClick={() => outputsFieldArray.append({ ...EMPTY_OUTPUT })}
            >
              Add Output
            </AppButton>
            <span className={`fs-12 ${share > 0 ? 'text-muted' : 'text-danger'}`}>
              Main product carries {share.toFixed(2)}% of the batch cost.
            </span>
          </div>
          <div className="text-muted fs-12 mt-2">
            Co-products share the batch cost by their %. By-products are valued at
            their recovery value, which is taken off the batch cost.
          </div>
        </Col>
      </Row>
    </CrudModal>
  );
};

export default BomModal;
