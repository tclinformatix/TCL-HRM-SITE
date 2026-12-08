'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import { Col, Form, Row } from 'react-bootstrap';
import {
  CrudModal,
  IconifyIcon,
  RHFCompanyField,
  RHFDatePicker,
  RHFNumberInput,
  RHFTextInput,
  UniversalSearchableDropdown,
  handleFormError,
  readEventValue,
  showToast,
  todayDhaka,
  useCompanySolver,
  zodResolver,
} from '@/core';
import { productionOrderApi } from '@/components/production/productionApi';
import { ORDER_SOURCES } from '@/components/production/productionHelpers';
import {
  EMPTY_PRODUCTION_ORDER,
  buildOrderSchema,
} from '../config/form.config';

const SectionHeading = ({ title, icon }) => (
  <Col xs={12} className="mt-1">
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
 * Create / edit a draft production order. The BOM in force for the item and its routing are
 * snapshotted by the ERP; the plant store and cost center default from the routing's first work center.
 * Passing `salesOrderLine` creates a make-to-order order for that line.
 */
const ProductionOrderFormModal = ({
  show = false,
  onHide = () => {},
  companies = null,
  company = '',
  orderId = null,
  record = null,
  recordId = null,
  salesOrderLine = null,
  onSaved,
  onSubmit,
  onSuccess,
  submitting = false,
  guideId,
}) => {
  const resolvedId = orderId || record?.id || recordId || null;
  const isEdit = Boolean(resolvedId);
  const fixedCompanyId = company ? String(company) : '';

  const schema = useMemo(
    () => buildOrderSchema({ hasSalesOrderLine: Boolean(salesOrderLine) }),
    [salesOrderLine]
  );

  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      ...EMPTY_PRODUCTION_ORDER,
      company: fixedCompanyId || (record?.company ? String(record.company) : ''),
      planned_start: todayDhaka(),
    },
    mode: 'onBlur',
  });

  const {
    control,
    reset,
    setValue,
    formState: { errors, isSubmitting },
  } = form;

  const utilsApiFn = useMemo(
    () => () => productionOrderApi.getUtils({ static: 'true' }),
    []
  );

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
  const selectedItemId = useWatch({ control, name: 'item' }) || '';

  const { data: detailRes, isLoading: loadingDetail } = useQuery({
    queryKey: ['prod-order-detail', resolvedId],
    enabled: Boolean(show && isEdit),
    queryFn: () => productionOrderApi.detail(resolvedId),
  });

  const detailDoc = isEdit ? detailRes?.data : null;
  const fixedItem = isEdit
    ? Boolean(detailDoc?.sales_order_line)
    : Boolean(salesOrderLine);
  const resolvedCompanyId = String(
    isEdit
      ? detailDoc?.company || record?.company || fixedCompanyId || watchedCompany || ''
      : fixedCompanyId || watchedCompany || solvedCompanyId || ''
  );

  const { data: lookupRes, isLoading: loadingLookups } = useQuery({
    queryKey: ['prod-order-lookups', resolvedCompanyId],
    enabled: Boolean(show && resolvedCompanyId),
    staleTime: 60_000,
    queryFn: () => productionOrderApi.lookups(resolvedCompanyId),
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
        ...Object.fromEntries(
          Object.keys(EMPTY_PRODUCTION_ORDER).map((k) => [
            k,
            detailDoc[k] == null ? '' : String(detailDoc[k]),
          ])
        ),
        quantity: String(Number(detailDoc.quantity)),
      });
    } else {
      const createKey = `create:${salesOrderLine?.id || 'manual'}`;
      if (initializedKeyRef.current === createKey) return;
      initializedKeyRef.current = createKey;
      reset({
        ...EMPTY_PRODUCTION_ORDER,
        company: fixedCompanyId || solvedCompanyId || '',
        planned_start: todayDhaka(),
        item: salesOrderLine?.item ? String(salesOrderLine.item) : '',
        source: salesOrderLine ? 'SALES_ORDER' : 'MANUAL',
      });
    }
  }, [show, isEdit, detailDoc, salesOrderLine, fixedCompanyId, solvedCompanyId, reset]);

  const lookups = useMemo(() => lookupRes?.data || {}, [lookupRes]);
  const items = useMemo(() => lookups.items || [], [lookups.items]);
  const item = items.find((i) => String(i.id) === String(selectedItemId));

  const handleCompanyChange = useCallback(() => {
    setValue('item', '');
    setValue('warehouse', '');
    setValue('cost_center', '');
  }, [setValue]);

  const handleValidSubmit = async (vals) => {
    const targetCompany = resolvedCompanyId || vals.company;
    if (!targetCompany) {
      showToast('Select a company first.', 'warning');
      return;
    }
    if (item && !item.bom) {
      showToast(`${item.name} has no approved BOM in force.`, 'warning');
      return;
    }

    const payload = {
      company: targetCompany,
      quantity: vals.quantity || undefined,
      warehouse: vals.warehouse || null,
      cost_center: vals.cost_center || null,
      planned_start: vals.planned_start || undefined,
      planned_end: vals.planned_end || null,
      remarks: vals.remarks || '',
    };
    if (!fixedItem) {
      Object.assign(payload, { item: vals.item, source: vals.source });
    }

    try {
      if (!salesOrderLine && onSubmit) {
        await onSubmit(payload, form);
        return;
      }
      let res;
      if (isEdit) {
        res = await productionOrderApi.update(resolvedId, payload);
      } else if (salesOrderLine) {
        res = await productionOrderApi.fromSalesLine({
          ...payload,
          sales_order_line: salesOrderLine.id,
        });
      } else {
        res = await productionOrderApi.create(payload);
      }
      showToast(res?.message || 'Saved', 'success');
      onSaved?.(res?.data);
      onSuccess?.();
      onHide?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to save production order.');
    }
  };

  const renderDropdown = (name, list, placeholder, extraProps = {}) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <UniversalSearchableDropdown
          options={list}
          value={field.value ? String(field.value) : ''}
          onChange={(e) => field.onChange(readEventValue(e))}
          placeholder={placeholder}
          showIcon={false}
          disabled={extraProps.disabled}
        />
      )}
    />
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Production Order' : 'New Production Order'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Create Order'}
      submitting={Boolean(submitting || isSubmitting)}
      loading={Boolean(loadingLookups || (isEdit && loadingDetail))}
      guideId={guideId}
    >
      <Row className="g-3">
        <SectionHeading title="Production Order" icon="solar:factory-broken" />

        {!fixedCompanyId && (
          <RHFCompanyField
            name="company"
            isEdit={isEdit}
            record={detailDoc || record}
            companies={companies}
            utilsApi={utilsApiFn}
            col={12}
            onValueChange={handleCompanyChange}
          />
        )}

        <FieldGroup
          label="Make"
          required
          md={6}
          error={errors.item?.message}
          hint={
            item?.bom
              ? `BOM ${item.bom.code} v${item.bom.version} (batch ${Number(item.bom.output_quantity)} ${item.base_uom_symbol})`
              : 'Only producible items with an approved BOM.'
          }
        >
          {renderDropdown(
            'item',
            items.map((i) => ({
              value: String(i.id),
              label: `${i.name} (${i.sku})`,
            })),
            'Select item',
            { disabled: fixedItem || !resolvedCompanyId }
          )}
        </FieldGroup>
        <Col md={3}>
          <RHFNumberInput
            name="quantity"
            label={`Quantity${item ? ` (${item.base_uom_symbol})` : ''}`}
            required={!salesOrderLine}
            min={0}
            step="0.001"
            helperText={
              salesOrderLine ? 'Blank = what the line still needs.' : undefined
            }
          />
        </Col>
        <FieldGroup label="Source" md={3}>
          {renderDropdown(
            'source',
            ORDER_SOURCES.filter((s) =>
              fixedItem ? s.value === 'SALES_ORDER' : s.value !== 'SALES_ORDER'
            ),
            'Source',
            { disabled: fixedItem }
          )}
        </FieldGroup>
        <FieldGroup
          label="Plant Store"
          md={6}
          hint="Components come from here and output goes here. Blank = the first work center's store."
        >
          {renderDropdown(
            'warehouse',
            (lookups.warehouses || []).map((w) => ({
              value: String(w.id),
              label: `${w.name} (${w.code})`,
            })),
            'Default'
          )}
        </FieldGroup>
        <FieldGroup
          label="Cost Center"
          md={6}
          hint="WIP vouchers are booked here. Blank = the first work center's."
        >
          {renderDropdown(
            'cost_center',
            (lookups.cost_centers || []).map((c) => ({
              value: String(c.id),
              label: c.name,
            })),
            'Default'
          )}
        </FieldGroup>
        <Col md={3}>
          <RHFDatePicker name="planned_start" label="Planned Start" required />
        </Col>
        <Col md={3}>
          <RHFDatePicker name="planned_end" label="Planned End" />
        </Col>
        <Col md={6}>
          <RHFTextInput name="remarks" label="Remarks" />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default ProductionOrderFormModal;
