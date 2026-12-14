'use client';

import { Col, Form } from 'react-bootstrap';
import { Controller } from 'react-hook-form';
import { IconifyIcon, RHFSwitch } from '@/core';

/**
 * Type & Tracking flags section for Create/Edit Item modal.
 */
export default function ItemTypeTrackingFields({
  control,
  errors = {},
  watchedStock = false,
  watchedService = false,
  hasTypeFlag = false,
  onSelectItemTypeRadio,
  isEdit = false,
  submitting = false,
}) {
  return (
    <>
      <Col lg={7} className="mt-3">
        <h6 className="text-primary border-bottom pb-1">
          Type Flags <span className="text-danger">*</span>
        </h6>
        <div
          className={`rounded-3 p-3 mt-2 border ${
            hasTypeFlag ? 'bg-light' : 'bg-danger-subtle'
          }`}
        >
          <div className="d-flex flex-wrap align-items-start gap-5">
            <div className="d-flex flex-column gap-2" role="radiogroup" aria-label="Item type">
              <Form.Check
                type="radio"
                name="item-modal-type"
                id="item-modal-is-stock-item"
                label="Stock Item"
                className="mb-0"
                checked={Boolean(watchedStock)}
                readOnly
                onClick={() => onSelectItemTypeRadio(watchedStock ? null : 'stock')}
                disabled={submitting}
              />
              <Form.Check
                type="radio"
                name="item-modal-type"
                id="item-modal-is-service"
                label="Service"
                className="mb-0"
                checked={Boolean(watchedService)}
                readOnly
                onClick={() => onSelectItemTypeRadio(watchedService ? null : 'service')}
                disabled={submitting}
              />
            </div>
            <div className="d-flex flex-column gap-2">
              <Controller
                name="is_producible"
                control={control}
                render={({ field }) => (
                  <Form.Check
                    type="checkbox"
                    id="item-modal-is-producible"
                    label="Producible"
                    className="mb-0"
                    checked={Boolean(field.value)}
                    onChange={(e) => field.onChange(e.target.checked)}
                    disabled={submitting}
                  />
                )}
              />
              <Controller
                name="is_tool"
                control={control}
                render={({ field }) => (
                  <Form.Check
                    type="checkbox"
                    id="item-modal-is-tool"
                    label="Tool"
                    className="mb-0"
                    checked={Boolean(field.value)}
                    onChange={(e) => field.onChange(e.target.checked)}
                    disabled={submitting}
                  />
                )}
              />
            </div>
          </div>

          {(!hasTypeFlag || errors.is_stock_item?.message) && (
            <div className="d-flex align-items-center gap-2 text-danger small fw-semibold mt-2">
              <IconifyIcon icon="solar:danger-triangle-broken" className="fs-16 flex-shrink-0" />
              <span>
                {errors.is_stock_item?.message ||
                  'Choose at least one type flag before saving the item.'}
              </span>
            </div>
          )}
        </div>
      </Col>

      <Col lg={5} className="mt-3">
        <h6 className="text-primary border-bottom pb-1">Tracking &amp; Status</h6>
        <div className="bg-light border rounded-3 p-3 mt-2 d-flex flex-column gap-2">
          <Controller
            name="is_batch_tracked"
            control={control}
            render={({ field }) => (
              <Form.Check
                type="checkbox"
                id="item-modal-is-batch-tracked"
                label="Is Batch Tracked"
                checked={Boolean(field.value)}
                onChange={(e) => field.onChange(e.target.checked)}
                disabled={submitting}
              />
            )}
          />
          <Controller
            name="is_serial_tracked"
            control={control}
            render={({ field }) => (
              <Form.Check
                type="checkbox"
                id="item-modal-is-serial-tracked"
                label="Is Serial Tracked"
                checked={Boolean(field.value)}
                onChange={(e) => field.onChange(e.target.checked)}
                disabled={submitting}
              />
            )}
          />
          {isEdit && (
            <RHFSwitch
              control={control}
              name="is_active"
              label="Is Active"
              disabled={submitting}
            />
          )}
        </div>
      </Col>
    </>
  );
}
