'use client';

import { useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import {
  CrudModal,
  RHFCompanyField,
  RHFDatePicker,
  RHFDropdown,
  RHFLineItemsGrid,
  RHFTextarea,
  handleFormError,
  showToast,
  todayDhaka,
  zodResolver,
} from '@/core';
import { physicalCountApi } from '../utils/physicalCountApi';
import {
  PHYSICAL_COUNT_CREATE_SCHEMA,
  getPhysicalCountDefaultValues,
} from '../../physical-count/config/form.config';

const EMPTY_COUNT_LINE = { item_id: '', counted_quantity: '', remarks: '' };

export function PhysicalCountCreateModal({
  show = true,
  onHide,
  onClose,
  onSubmit,
  onSubmitSuccess,
  submitting: externalSubmitting = false,
  guideId,
}) {
  const [internalSubmitting, setInternalSubmitting] = useState(false);
  const submitting = externalSubmitting || internalSubmitting;
  const handleClose = onHide || onClose || (() => {});

  const form = useForm({
    resolver: zodResolver(PHYSICAL_COUNT_CREATE_SCHEMA),
    defaultValues: {
      company: '',
      ...getPhysicalCountDefaultValues(),
    },
  });

  const { control, reset, setValue, watch } = form;

  const companyId = watch('company');
  const watchedWarehouseId = watch('warehouse_id');
  const itemDeps = useMemo(
    () => (watchedWarehouseId ? { warehouse_id: watchedWarehouseId } : {}),
    [watchedWarehouseId]
  );

  useEffect(() => {
    if (show) {
      reset({
        company: form.getValues('company') || '',
        ...getPhysicalCountDefaultValues(),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  const handleWarehouseChange = () => {
    setValue('lines', [{ ...EMPTY_COUNT_LINE }]);
  };

  const lineColumns = useMemo(
    () => [
      {
        key: 'item_id',
        label: 'Item',
        required: true,
        minWidth: 230,
        render: ({ index, disabled }) => (
          <RHFDropdown
            name={`lines.${index}.item_id`}
            type="erp_inv_adj_available_item"
            utilsApi={physicalCountApi.getUtils}
            companyId={companyId}
            dependencies={itemDeps}
            placeholder={watchedWarehouseId ? 'Select Item…' : 'Select a warehouse first'}
            disabled={disabled || !companyId || !watchedWarehouseId}
          />
        ),
      },
      {
        name: 'counted_quantity',
        label: 'Counted Qty',
        type: 'quantity',
        required: true,
        min: 0,
        step: '0.001',
        minWidth: 130,
        placeholder: '0.000',
      },
      {
        name: 'remarks',
        label: 'Remarks',
        type: 'text',
        minWidth: 180,
        placeholder: 'Remarks',
      },
    ],
    [companyId, itemDeps, watchedWarehouseId]
  );

  const handleFormSubmit = async (values) => {
    const payload = {
      warehouse_id: values.warehouse_id,
      count_date: values.count_date,
      remarks: values.remarks?.trim() || undefined,
      lines: (values.lines || []).map((line) => ({
        item_id: line.item_id,
        counted_quantity: Number(line.counted_quantity),
        remarks: line.remarks?.trim() || undefined,
      })),
    };

    if (typeof onSubmit === 'function') {
      await onSubmit(payload, form);
      return;
    }

    setInternalSubmitting(true);
    try {
      const res = await physicalCountApi.create(payload);
      showToast('Physical Count created successfully.', 'success');
      const newId = res?.data?.id || res?.id;
      handleClose();
      onSubmitSuccess?.(newId);
    } catch (err) {
      handleFormError(err, form, 'Failed to create Physical Count.');
    } finally {
      setInternalSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={() => !submitting && handleClose()}
      title="Create Physical Count"
      size="lg"
      form={form}
      onSubmit={handleFormSubmit}
      submitting={submitting}
      submitLabel="Create"
      submittingLabel="Creating…"
      guideId={guideId}
    >
      <Row className="gy-3">
        <RHFCompanyField
          name="company"
          col={12}
          utilsApi={physicalCountApi.getUtils}
          resetFieldsOnChange={['warehouse_id']}
          disabled={submitting}
        />

        <Col md={6}>
          <RHFDropdown
            name="warehouse_id"
            type="erp_inv_adj_warehouse"
            utilsApi={physicalCountApi.getUtils}
            companyId={companyId}
            label="Warehouse"
            required
            disabled={!companyId}
            onValueChange={handleWarehouseChange}
          />
        </Col>

        <Col md={6}>
          <RHFDatePicker
            name="count_date"
            label="Count Date"
            required
            max={todayDhaka()}
          />
        </Col>

        <Col xs={12}>
          <RHFTextarea
            name="remarks"
            label="Remarks"
            rows={2}
            placeholder="Enter comments or remarks"
          />
        </Col>

        <Col xs={12}>
          <RHFLineItemsGrid
            control={control}
            setValue={setValue}
            name="lines"
            mode="editable"
            title="Count Line Items"
            columns={lineColumns}
            emptyRow={EMPTY_COUNT_LINE}
            addLabel="Add Line"
            minRows={1}
            showIndex={true}
            disabled={submitting}
          />
        </Col>
      </Row>
    </CrudModal>
  );
}

export default PhysicalCountCreateModal;
