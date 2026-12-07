'use client';

import { useEffect, useMemo, useState } from 'react';
import { Col, Row, Table } from 'react-bootstrap';
import { useFieldArray, useForm } from 'react-hook-form';
import {
  AppButton,
  CrudModal,
  IconifyIcon,
  RHFDatePicker,
  RHFDropdown,
  RHFNumberInput,
  RHFTextarea,
  applyServerErrors,
  showToast,
  zodResolver,
} from '@/core';
import { physicalCountApi } from '../utils/physicalCountApi';
import {
  PHYSICAL_COUNT_CREATE_SCHEMA,
  getPhysicalCountDefaultValues,
} from '../../physical-count/config/form.config';

export function PhysicalCountCreateModal({
  show = true,
  onHide,
  onClose,
  onSubmit,
  onSubmitSuccess,
  companyId = '',
  submitting: externalSubmitting = false,
  guideId,
}) {
  const [internalSubmitting, setInternalSubmitting] = useState(false);
  const submitting = externalSubmitting || internalSubmitting;
  const handleClose = onHide || onClose || (() => {});

  const form = useForm({
    resolver: zodResolver(PHYSICAL_COUNT_CREATE_SCHEMA),
    defaultValues: getPhysicalCountDefaultValues(),
  });

  const { control, reset, setValue, watch } = form;
  const { fields, append, remove, replace } = useFieldArray({ control, name: 'lines' });

  const watchedWarehouseId = watch('warehouse_id');
  const itemDeps = useMemo(
    () => (watchedWarehouseId ? { warehouse_id: watchedWarehouseId } : {}),
    [watchedWarehouseId]
  );

  useEffect(() => {
    if (show) {
      reset(getPhysicalCountDefaultValues());
    }
  }, [show, reset]);

  const handleWarehouseChange = () => {
    replace([{ item_id: '', counted_quantity: '', remarks: '' }]);
  };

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
      if (!applyServerErrors(err, form.setError)) {
        showToast(err?.message || 'Failed to create Physical Count.', 'danger');
      }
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
            max={new Date().toISOString().split('T')[0]}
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

        <Col xs={12} className="mt-3">
          <div className="d-flex justify-content-between align-items-center mb-2">
            <span className="fw-semibold text-dark fs-14">Line Items</span>
            <AppButton
              type="button"
              variant="outline-primary"
              size="sm"
              onClick={() => append({ item_id: '', counted_quantity: '', remarks: '' })}
              className="d-inline-flex align-items-center gap-1"
            >
              <IconifyIcon icon="solar:add-circle-broken" className="fs-16" /> Add Line
            </AppButton>
          </div>

          <div className="border rounded">
            <Table className="align-middle mb-0" size="sm" hover>
              <thead className="bg-light text-muted fs-11 text-uppercase">
                <tr>
                  <th style={{ width: '40%' }} className="ps-3 py-2">
                    Item <span className="text-danger">*</span>
                  </th>
                  <th style={{ width: '20%' }} className="py-2">
                    Counted Qty <span className="text-danger">*</span>
                  </th>
                  <th style={{ width: '30%' }} className="py-2">
                    Remarks
                  </th>
                  <th style={{ width: '10%' }} className="text-center py-2">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody>
                {fields.map((field, index) => (
                  <tr key={field.id}>
                    <td className="ps-3 py-2">
                      <RHFDropdown
                        name={`lines.${index}.item_id`}
                        type="erp_inv_adj_available_item"
                        utilsApi={physicalCountApi.getUtils}
                        companyId={companyId}
                        dependencies={itemDeps}
                        placeholder={
                          watchedWarehouseId ? 'Select Item…' : 'Select a warehouse first'
                        }
                        disabled={!companyId || !watchedWarehouseId}
                      />
                    </td>
                    <td className="py-2">
                      <RHFNumberInput
                        name={`lines.${index}.counted_quantity`}
                        step="0.001"
                        min={0}
                        placeholder="0.000"
                      />
                    </td>
                    <td className="py-2">
                      <RHFTextarea
                        name={`lines.${index}.remarks`}
                        rows={1}
                        placeholder="Remarks"
                      />
                    </td>
                    <td className="text-center py-2">
                      <AppButton
                        type="button"
                        variant="soft-danger"
                        size="sm"
                        onClick={() => {
                          if (fields.length > 1) {
                            remove(index);
                          } else {
                            setValue('lines.0', { item_id: '', counted_quantity: '', remarks: '' });
                          }
                        }}
                        className="p-1 btn-icon"
                      >
                        <IconifyIcon icon="solar:trash-bin-trash-broken" className="fs-16" />
                      </AppButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        </Col>
      </Row>
    </CrudModal>
  );
}

export default PhysicalCountCreateModal;
