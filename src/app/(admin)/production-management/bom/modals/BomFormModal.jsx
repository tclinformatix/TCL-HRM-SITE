'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFCompanyField,
  RHFDatePicker,
  RHFLineItemsGrid,
  RHFNumberInput,
  RHFSwitch,
  RHFTextInput,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  todayDhaka,
  useCompanySolver,
  zodResolver,
} from '@/core';
import { bomApi } from '@/components/production/productionApi';
import {
  ISSUE_METHODS,
  OUTPUT_TYPES,
  grossQuantity,
  mainCostShare,
} from '@/components/production/productionHelpers';
import {
  BOM_SCHEMA,
  EMPTY_BOM,
  EMPTY_BOM_COMPONENT,
  EMPTY_BOM_OUTPUT,
  bomLineToRow,
  buildBomPayload,
} from '../config/form.config';

const SectionHeading = ({ title, icon }) => (
  <Col xs={12} className="mt-2">
    <div className="d-flex align-items-center gap-2 border-bottom pb-1 mb-1 text-primary fw-semibold fs-13">
      {icon && <IconifyIcon icon={icon} />}
      <span>{title}</span>
    </div>
  </Col>
);

const FieldGroup = ({ label, required, md = 4, hint, error, children }) => (
  <Col md={md}>
    <Form.Label className="fs-12 fw-semibold mb-1">
      {label}
      {required && <span className="text-danger"> *</span>}
    </Form.Label>
    {children}
    {error && <div className="text-danger fs-11 mt-1">{error}</div>}
    {!error && hint && <div className="text-muted fs-11 mt-1">{hint}</div>}
  </Col>
);

/**
 * Create / edit a draft BOM built on Arch D `CrudModal` + `RHFCompanyField` +
 * two `RHFLineItemsGrid` sections (Components & Co-/By-products).
 */
const BomFormModal = ({
  show = false,
  onHide = () => {},
  companies = null,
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
  const fixedCompanyId = company ? String(company) : '';

  const [search, setSearch] = useState('');
  const [items, setItems] = useState([]);

  const form = useForm({
    resolver: zodResolver(BOM_SCHEMA),
    defaultValues: {
      ...EMPTY_BOM,
      company: fixedCompanyId || (record?.company ? String(record.company) : ''),
      valid_from: todayDhaka(),
      components: [{ ...EMPTY_BOM_COMPONENT }],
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

  const utilsApiFn = useMemo(() => () => bomApi.getUtils({ static: 'true' }), []);
  const { companyId: solvedCompanyId } = useCompanySolver({
    utilsApi: utilsApiFn,
    companies,
    companyId: fixedCompanyId || undefined,
    setValue,
    name: 'company',
    autoSelectSingle: true,
    enabled: Boolean(show && !isEdit),
  });

  const watchedCompany = useWatch({ control, name: 'company' }) || '';
  const selectedItem = useWatch({ control, name: 'item' }) || '';
  const selectedRouting = useWatch({ control, name: 'routing' }) || '';
  const watchedComponentsRaw = useWatch({ control, name: 'components' });
  const watchedOutputsRaw = useWatch({ control, name: 'outputs' });
  const watchedComponents = useMemo(
    () => (Array.isArray(watchedComponentsRaw) ? watchedComponentsRaw : []),
    [watchedComponentsRaw]
  );
  const watchedOutputs = useMemo(
    () => (Array.isArray(watchedOutputsRaw) ? watchedOutputsRaw : []),
    [watchedOutputsRaw]
  );

  const { data: detailRes, isLoading: loadingDetail } = useQuery({
    queryKey: ['prod-bom-detail', resolvedId],
    enabled: Boolean(show && isEdit),
    queryFn: () => bomApi.detail(resolvedId),
  });

  const detailDoc = isEdit ? detailRes?.data : null;
  const version = detailDoc?.version || 1;
  const fixed = version > 1;
  const resolvedCompanyId = String(
    isEdit
      ? detailDoc?.company || record?.company || fixedCompanyId || watchedCompany || ''
      : fixedCompanyId || watchedCompany || solvedCompanyId || ''
  );

  const { data: lookupRes, isLoading: loadingLookups } = useQuery({
    queryKey: ['prod-bom-lookups', resolvedCompanyId],
    enabled: Boolean(show && resolvedCompanyId),
    staleTime: 60_000,
    queryFn: () => bomApi.lookups(resolvedCompanyId),
  });

  const initializedKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initializedKeyRef.current = null;
      return;
    }
    if (isEdit) {
      if (!detailDoc || !detailDoc.id) return;
      const key = `edit:${detailDoc.id}`;
      if (initializedKeyRef.current === key) return;
      initializedKeyRef.current = key;
      reset({
        ...EMPTY_BOM,
        ...Object.fromEntries(
          Object.keys(EMPTY_BOM).map((k) => {
            if (k === 'is_default') return [k, detailDoc[k] ?? true];
            return [k, detailDoc[k] == null ? '' : String(detailDoc[k])];
          })
        ),
        output_quantity: String(detailDoc.output_quantity ?? '1'),
        routing: detailDoc.routing ? String(detailDoc.routing) : '',
        components: (detailDoc.components || []).map(bomLineToRow),
        outputs: (detailDoc.outputs || []).map(bomLineToRow),
      });
    } else if (initializedKeyRef.current !== 'create') {
      initializedKeyRef.current = 'create';
      reset({
        ...EMPTY_BOM,
        company: fixedCompanyId || solvedCompanyId || '',
        valid_from: todayDhaka(),
        components: [{ ...EMPTY_BOM_COMPONENT }],
        outputs: [],
      });
    }
  }, [show, isEdit, detailDoc, fixedCompanyId, solvedCompanyId, reset]);

  useEffect(() => {
    if (!show || !resolvedCompanyId) {
      setItems([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(() => {
      bomApi
        .items(resolvedCompanyId, search)
        .then((r) => {
          if (!cancelled) setItems(r?.data || []);
        })
        .catch(() => {
          if (!cancelled) setItems([]);
        });
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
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

  const lookups = useMemo(() => lookupRes?.data || {}, [lookupRes]);
  const uoms = useMemo(
    () =>
      (lookups.uoms || []).map((u) => ({
        value: String(u.id),
        label: u.symbol,
      })),
    [lookups.uoms]
  );
  const producible = useMemo(
    () =>
      (lookups.producible_items || []).map((i) => ({
        value: String(i.id),
        label: `${i.name} (${i.sku})`,
        uom: i.base_uom ? String(i.base_uom) : '',
      })),
    [lookups.producible_items]
  );
  const routings = useMemo(
    () =>
      (lookups.routings || []).filter(
        (r) => !r.item || String(r.item) === String(selectedItem)
      ),
    [lookups.routings, selectedItem]
  );
  const routingOptions = useMemo(
    () =>
      routings.map((r) => ({
        value: String(r.id),
        label: `${r.name} (${r.code})`,
      })),
    [routings]
  );
  const sequences = useMemo(
    () =>
      (
        routings.find((r) => String(r.id) === String(selectedRouting))
          ?.operations || []
      ).map((o) => ({
        value: String(o.sequence),
        label: `${o.sequence} · ${o.name}`,
      })),
    [routings, selectedRouting]
  );

  const share = mainCostShare(watchedOutputs);

  const handleCompanyChange = useCallback(() => {
    setValue('item', '');
    setValue('output_uom', '');
    setValue('routing', '');
    setValue('components', [{ ...EMPTY_BOM_COMPONENT }]);
    setValue('outputs', []);
  }, [setValue]);

  const componentColumns = useMemo(
    () => [
      {
        key: 'item',
        name: 'item',
        label: 'Item',
        minWidth: 230,
        required: true,
        render: ({ row, disabled, patchRow }) => (
          <UniversalSearchableDropdown
            options={itemOptions}
            value={row.item ? String(row.item) : ''}
            onSearchChange={setSearch}
            onChange={(e) => {
              const nextVal = readEventValue(e);
              const opt = itemOptions.find((o) => o.value === nextVal);
              patchRow({
                item: nextVal,
                item_label: opt?.label || '',
                uom: opt?.uom || '',
              });
              setSearch('');
            }}
            placeholder="Search item"
            showIcon={false}
            disabled={disabled}
          />
        ),
      },
      {
        key: 'quantity',
        name: 'quantity',
        label: 'Quantity',
        type: 'quantity',
        minWidth: 115,
        step: '0.001',
      },
      {
        key: 'uom',
        name: 'uom',
        label: 'Unit',
        type: 'select',
        minWidth: 105,
        placeholder: 'Base',
        options: uoms,
      },
      {
        key: 'scrap_percent',
        name: 'scrap_percent',
        label: 'Scrap %',
        type: 'percent',
        minWidth: 96,
        min: 0,
        max: 99,
        step: '0.01',
      },
      {
        key: 'gross',
        label: 'Gross',
        type: 'computed',
        align: 'end',
        monospace: true,
        minWidth: 100,
        compute: (row) =>
          grossQuantity(row?.quantity, row?.scrap_percent).toFixed(3),
      },
      {
        key: 'issue_method',
        name: 'issue_method',
        label: 'Issue',
        type: 'select',
        minWidth: 165,
        isClearable: false,
        options: ISSUE_METHODS,
      },
      {
        key: 'operation_sequence',
        name: 'operation_sequence',
        label: 'At Operation',
        type: 'select',
        minWidth: 155,
        placeholder: 'Start',
        options: sequences,
        disabled: () => sequences.length === 0,
      },
    ],
    [itemOptions, uoms, sequences]
  );

  const outputColumns = useMemo(
    () => [
      {
        key: 'item',
        name: 'item',
        label: 'Item',
        minWidth: 230,
        render: ({ row, disabled, patchRow }) => (
          <UniversalSearchableDropdown
            options={itemOptions}
            value={row.item ? String(row.item) : ''}
            onSearchChange={setSearch}
            onChange={(e) => {
              const nextVal = readEventValue(e);
              const opt = itemOptions.find((o) => o.value === nextVal);
              patchRow({
                item: nextVal,
                item_label: opt?.label || '',
                uom: opt?.uom || '',
              });
              setSearch('');
            }}
            placeholder="Search item"
            showIcon={false}
            disabled={disabled}
          />
        ),
      },
      {
        key: 'output_type',
        name: 'output_type',
        label: 'Type',
        type: 'select',
        minWidth: 145,
        isClearable: false,
        options: OUTPUT_TYPES,
      },
      {
        key: 'quantity',
        name: 'quantity',
        label: 'Quantity',
        type: 'quantity',
        minWidth: 115,
        step: '0.001',
      },
      {
        key: 'uom',
        name: 'uom',
        label: 'Unit',
        type: 'select',
        minWidth: 105,
        placeholder: 'Base',
        options: uoms,
      },
      {
        key: 'cost_share_percent',
        name: 'cost_share_percent',
        label: 'Cost Share %',
        type: 'percent',
        minWidth: 125,
        min: 0,
        max: 100,
        step: '0.01',
        disabled: (row) => row?.output_type !== 'CO_PRODUCT',
      },
      {
        key: 'recovery_unit_value',
        name: 'recovery_unit_value',
        label: 'Recovery / unit',
        type: 'currency',
        minWidth: 135,
        step: '0.001',
        disabled: (row) => row?.output_type !== 'BY_PRODUCT',
      },
    ],
    [itemOptions, uoms]
  );

  const handleValidSubmit = async (vals) => {
    const targetCompany = resolvedCompanyId || vals.company;
    if (!targetCompany) {
      showToast('Select a company first.', 'warning');
      return;
    }

    const payload = buildBomPayload(vals, { companyId: targetCompany, fixed });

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
      handleFormError(err, form, 'Failed to save BOM.');
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? `Edit BOM${fixed ? ` — v${version}` : ''}` : 'New BOM'}
      size="xl"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Create BOM'}
      submitting={Boolean(submitting || isSubmitting)}
      loading={Boolean(loadingLookups || (isEdit && loadingDetail))}
      guideId={guideId}
    >
      <Row className="g-3">
        <SectionHeading
          title="Bill of Material"
          icon="solar:layers-minimalistic-broken"
        />

        {!fixedCompanyId && (
          <RHFCompanyField
            name="company"
            isEdit={isEdit}
            record={detailDoc || record}
            companies={companies}
            utilsApi={utilsApiFn}
            col={isEdit ? 12 : 4}
            onValueChange={handleCompanyChange}
          />
        )}

        <Col md={4}>
          <RHFTextInput name="name" label="Name" required />
        </Col>
        <FieldGroup
          label="Makes"
          required
          md={4}
          error={errors.item?.message}
          hint={
            fixed
              ? 'Fixed for later versions.'
              : 'Only items marked producible.'
          }
        >
          <Controller
            control={control}
            name="item"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={producible}
                value={field.value ? String(field.value) : ''}
                onChange={(e) => {
                  const val = readEventValue(e);
                  field.onChange(val);
                  const found = producible.find((p) => p.value === val);
                  setValue('output_uom', found?.uom || '');
                  setValue('routing', '');
                }}
                placeholder="Select item"
                showIcon={false}
                disabled={fixed || !resolvedCompanyId}
              />
            )}
          />
        </FieldGroup>
        <Col md={2}>
          <RHFNumberInput
            name="output_quantity"
            label="Batch Output"
            required
            min={0}
            step="0.001"
          />
        </Col>
        <FieldGroup label="Unit" md={2}>
          <Controller
            control={control}
            name="output_uom"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={uoms}
                value={field.value ? String(field.value) : ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="Base unit"
                showIcon={false}
              />
            )}
          />
        </FieldGroup>
        <FieldGroup
          label="Routing"
          md={4}
          hint="Operations and work centers the batch passes through."
        >
          <Controller
            control={control}
            name="routing"
            render={({ field }) => (
              <UniversalSearchableDropdown
                options={routingOptions}
                value={field.value ? String(field.value) : ''}
                onChange={(e) => field.onChange(readEventValue(e))}
                placeholder="No routing"
                showIcon={false}
                disabled={!selectedItem}
              />
            )}
          />
        </FieldGroup>
        <Col md={2}>
          <RHFDatePicker name="valid_from" label="Valid From" required />
        </Col>
        <Col md={2}>
          <RHFSwitch
            name="is_default"
            label="Default BOM"
            description="Used by production"
          />
        </Col>
        <Col md={4}>
          <RHFTextInput name="remarks" label="Remarks" />
        </Col>

        <SectionHeading title="Components" icon="solar:box-broken" />
        <Col xs={12}>
          <RHFLineItemsGrid
            control={control}
            setValue={setValue}
            name="components"
            mode="editable"
            columns={componentColumns}
            emptyRow={EMPTY_BOM_COMPONENT}
            addLabel="Add Component"
            emptyText="No components yet."
            showIndex={false}
            disabled={Boolean(submitting || isSubmitting)}
            renderFooter={() => (
              <div className="text-muted fs-12 mt-1">
                Quantities are per batch output. A producible component is made
                from its own default BOM.
              </div>
            )}
          />
        </Col>

        <SectionHeading
          title="Co-products & By-products"
          icon="solar:share-circle-broken"
        />
        <Col xs={12}>
          <RHFLineItemsGrid
            control={control}
            setValue={setValue}
            name="outputs"
            mode="editable"
            columns={outputColumns}
            emptyRow={EMPTY_BOM_OUTPUT}
            addLabel="Add Output"
            emptyText="No co-products or by-products."
            showIndex={false}
            disabled={Boolean(submitting || isSubmitting)}
            renderFooter={() => (
              <div className="d-flex flex-column gap-1 mt-1">
                <span
                  className={`fs-12 ${share > 0 ? 'text-muted' : 'text-danger fw-semibold'}`}
                >
                  Main product carries {share.toFixed(2)}% of the batch cost.
                </span>
                <span className="text-muted fs-12">
                  Co-products share the batch cost by their %. By-products are
                  valued at their recovery value, which is taken off the batch
                  cost.
                </span>
              </div>
            )}
          />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default BomFormModal;
