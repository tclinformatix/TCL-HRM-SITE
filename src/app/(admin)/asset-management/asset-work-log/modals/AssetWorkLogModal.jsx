'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Form, InputGroup, Row, Spinner } from 'react-bootstrap';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AppButton,
  CrudModal,
  IconifyIcon,
  RHFDatePicker,
  RHFDropdown,
  RHFNumberInput,
  RHFTextarea,
  showToast,
} from '@/core';
import { assetWorkLogApi } from '../utils/assetWorkLogApi';
import { assetMeterReadingApi } from '../../asset-meter-reading/utils/assetMeterReadingApi';
import { assetFuelLogApi } from '../../asset-fuel-log/utils/assetFuelLogApi';
import AssetMeterReadingModal from '../../asset-meter-reading/modals/AssetMeterReadingModal';
import AssetFuelLogModal from '../../asset-fuel-log/modals/AssetFuelLogModal';
import {
  assetWorkLogCreateSchema,
  assetWorkLogEditSchema,
  calculateLiveRunHours,
  getDefaultAssetWorkLogValues,
  normalizeAssetWorkLogPayload,
} from '../config/form.config';

export default function AssetWorkLogModal({
  show,
  onHide,
  record = null,
  companyId = '',
  lockedAssetId = '',
  lockedAssetLabel = '',
  onSubmit,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record?.id);
  const isAssetLocked = isEdit || Boolean(lockedAssetId);
  const todayIso = useMemo(() => new Date().toISOString().split('T')[0], []);

  const [meterReadings, setMeterReadings] = useState([]);
  const [fuelReadings, setFuelReadings] = useState([]);
  const [loadingDeps, setLoadingDeps] = useState(false);

  const [nestedModal, setNestedModal] = useState(null); // 'meter' | 'fuel' | null
  const [nestedSubmitting, setNestedSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(isEdit ? assetWorkLogEditSchema : assetWorkLogCreateSchema),
    defaultValues: getDefaultAssetWorkLogValues(record, lockedAssetId),
  });

  useEffect(() => {
    if (show) {
      form.reset(getDefaultAssetWorkLogValues(record, lockedAssetId));
      setNestedModal(null);
    }
  }, [show, record, lockedAssetId, form]);

  const selectedAsset = useWatch({ control: form.control, name: 'asset' });
  const startTime = useWatch({ control: form.control, name: 'start_time' });
  const endTime = useWatch({ control: form.control, name: 'end_time' });
  const startMeter = useWatch({ control: form.control, name: 'start_meter' });
  const endMeter = useWatch({ control: form.control, name: 'end_meter' });

  const loadDependencies = useCallback(
    async (assetId, { autoSelect = false, preferredMeterId = null, preferredFuelId = null } = {}) => {
      if (!companyId || !assetId) {
        setMeterReadings([]);
        setFuelReadings([]);
        return;
      }
      setLoadingDeps(true);
      try {
        const res = await assetWorkLogApi.getAssetDependencies(companyId, assetId);
        const meters = Array.isArray(res?.asset_meter_reading) ? res.asset_meter_reading : [];
        const fuels = Array.isArray(res?.asset_fuel_log) ? res.asset_fuel_log : [];
        setMeterReadings(meters);
        setFuelReadings(fuels);

        if (preferredMeterId) {
          form.setValue('asset_meter_reading', String(preferredMeterId), { shouldValidate: true });
        } else if (autoSelect && meters.length > 0 && !form.getValues('asset_meter_reading')) {
          form.setValue('asset_meter_reading', String(meters[0].id), { shouldValidate: true });
        }

        if (preferredFuelId) {
          form.setValue('asset_fuel_reading', String(preferredFuelId), { shouldValidate: true });
        } else if (autoSelect && fuels.length > 0 && !form.getValues('asset_fuel_reading')) {
          form.setValue('asset_fuel_reading', String(fuels[0].id), { shouldValidate: true });
        }
      } catch {
        setMeterReadings([]);
        setFuelReadings([]);
      } finally {
        setLoadingDeps(false);
      }
    },
    [companyId, form]
  );

  useEffect(() => {
    if (!show || isEdit) return;
    loadDependencies(selectedAsset, { autoSelect: true });
  }, [show, isEdit, selectedAsset, loadDependencies]);

  const liveRunHours = useMemo(
    () => calculateLiveRunHours(startTime, endTime),
    [startTime, endTime]
  );

  const meterWarning = useMemo(() => {
    if (startMeter !== '' && endMeter !== '') {
      const s = Number(startMeter);
      const e = Number(endMeter);
      if (!Number.isNaN(s) && !Number.isNaN(e) && e < s) {
        return 'Warning: End Meter is less than Start Meter.';
      }
    }
    return null;
  }, [startMeter, endMeter]);

  const handleNestedMeterSubmit = useCallback(
    async (payload) => {
      setNestedSubmitting(true);
      try {
        const created = await assetMeterReadingApi.create(payload);
        showToast('Meter reading created successfully.', 'success');
        setNestedModal(null);
        await loadDependencies(selectedAsset, {
          autoSelect: true,
          preferredMeterId: created?.id ?? null,
        });
      } catch (err) {
        showToast(err.message || 'Failed to create meter reading.', 'danger');
      } finally {
        setNestedSubmitting(false);
      }
    },
    [selectedAsset, loadDependencies]
  );

  const handleNestedFuelSubmit = useCallback(
    async (payload) => {
      setNestedSubmitting(true);
      try {
        const created = await assetFuelLogApi.create(payload);
        showToast('Fuel log created successfully.', 'success');
        setNestedModal(null);
        await loadDependencies(selectedAsset, {
          autoSelect: true,
          preferredFuelId: created?.id ?? null,
        });
      } catch (err) {
        showToast(err.message || 'Failed to create fuel log.', 'danger');
      } finally {
        setNestedSubmitting(false);
      }
    },
    [selectedAsset, loadDependencies]
  );

  const handleValidSubmit = (values) => {
    const payload = normalizeAssetWorkLogPayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  const assetDisplayLabel = isEdit
    ? record?.asset_name
      ? `${record.asset_name} (${record.asset_code})`
      : record?.asset_code || `Asset #${record?.asset}`
    : lockedAssetLabel || `Asset #${lockedAssetId}`;

  return (
    <>
      <CrudModal
        show={show && nestedModal === null}
        onHide={onHide}
        title={isEdit ? 'Edit Work Log' : 'Create Work Log'}
        icon={isEdit ? 'solar:pen-broken' : 'solar:clipboard-add-broken'}
        form={form}
        onSubmit={handleValidSubmit}
        submitting={submitting}
        submitLabel={isEdit ? 'Save Changes' : 'Create Work Log'}
        size="lg"
        guideId={guideId}
      >
        <Row className="g-3">
          <Col md={12}>
            {isAssetLocked ? (
              <Form.Group>
                <Form.Label className="fw-semibold fs-13">Asset</Form.Label>
                <Form.Control value={assetDisplayLabel} disabled />
              </Form.Group>
            ) : (
              <RHFDropdown
                control={form.control}
                name="asset"
                type="erp_asset_item"
                label="Asset"
                required
                companyId={companyId}
                utilsApi={assetWorkLogApi.getUtils}
                disabled={submitting}
              />
            )}
          </Col>

          {!isEdit && (
            <>
              <Col md={6}>
                <Controller
                  control={form.control}
                  name="asset_meter_reading"
                  render={({ field, fieldState }) => (
                    <Form.Group>
                      <Form.Label className="d-flex align-items-center justify-content-between fw-semibold fs-13">
                        <span>
                          Asset Meter Reading <span className="text-danger">*</span>
                        </span>
                        {selectedAsset && (
                          <AppButton
                            variant="link"
                            className="p-0 fs-12 text-primary text-decoration-none fw-semibold"
                            onClick={() => setNestedModal('meter')}
                          >
                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                            Add New
                          </AppButton>
                        )}
                      </Form.Label>
                      <InputGroup>
                        <Form.Select
                          {...field}
                          isInvalid={Boolean(fieldState.error)}
                          disabled={loadingDeps || !selectedAsset || submitting}
                        >
                          <option value="">
                            {loadingDeps
                              ? 'Loading readings...'
                              : !selectedAsset
                                ? 'Select asset first...'
                                : meterReadings.length === 0
                                  ? 'No readings found. Create one!'
                                  : 'Select meter reading...'}
                          </option>
                          {meterReadings.map((item) => (
                            <option key={item.id} value={String(item.id)}>
                              {item.reading_value} ({item.meter_type})
                              {item.reading_at
                                ? ` - ${new Date(item.reading_at).toLocaleDateString('en-GB')}`
                                : ''}
                            </option>
                          ))}
                        </Form.Select>
                        {loadingDeps && (
                          <InputGroup.Text>
                            <Spinner animation="border" size="sm" />
                          </InputGroup.Text>
                        )}
                        {fieldState.error && (
                          <Form.Control.Feedback type="invalid">
                            {fieldState.error.message}
                          </Form.Control.Feedback>
                        )}
                      </InputGroup>
                    </Form.Group>
                  )}
                />
              </Col>

              <Col md={6}>
                <Controller
                  control={form.control}
                  name="asset_fuel_reading"
                  render={({ field, fieldState }) => (
                    <Form.Group>
                      <Form.Label className="d-flex align-items-center justify-content-between fw-semibold fs-13">
                        <span>
                          Asset Fuel Reading <span className="text-danger">*</span>
                        </span>
                        {selectedAsset && (
                          <AppButton
                            variant="link"
                            className="p-0 fs-12 text-primary text-decoration-none fw-semibold"
                            onClick={() => setNestedModal('fuel')}
                          >
                            <IconifyIcon icon="solar:add-circle-broken" className="me-1" />
                            Add New
                          </AppButton>
                        )}
                      </Form.Label>
                      <InputGroup>
                        <Form.Select
                          {...field}
                          isInvalid={Boolean(fieldState.error)}
                          disabled={loadingDeps || !selectedAsset || submitting}
                        >
                          <option value="">
                            {loadingDeps
                              ? 'Loading fuel logs...'
                              : !selectedAsset
                                ? 'Select asset first...'
                                : fuelReadings.length === 0
                                  ? 'No fuel logs found. Create one!'
                                  : 'Select fuel log...'}
                          </option>
                          {fuelReadings.map((item) => (
                            <option key={item.id} value={String(item.id)}>
                              {item.quantity} {item.unit} - {item.fuel_date}
                            </option>
                          ))}
                        </Form.Select>
                        {loadingDeps && (
                          <InputGroup.Text>
                            <Spinner animation="border" size="sm" />
                          </InputGroup.Text>
                        )}
                        {fieldState.error && (
                          <Form.Control.Feedback type="invalid">
                            {fieldState.error.message}
                          </Form.Control.Feedback>
                        )}
                      </InputGroup>
                    </Form.Group>
                  )}
                />
              </Col>
            </>
          )}

          <Col md={4}>
            <RHFDatePicker
              control={form.control}
              name="work_date"
              label="Work Date"
              required
              max={todayIso}
              disabled={submitting}
            />
          </Col>

          <Col md={4}>
            <Controller
              control={form.control}
              name="start_time"
              render={({ field, fieldState }) => (
                <Form.Group>
                  <Form.Label className="fw-semibold fs-13">
                    Start Time <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    {...field}
                    type="time"
                    step="1"
                    isInvalid={Boolean(fieldState.error)}
                    disabled={submitting}
                  />
                  {fieldState.error && (
                    <Form.Control.Feedback type="invalid">
                      {fieldState.error.message}
                    </Form.Control.Feedback>
                  )}
                </Form.Group>
              )}
            />
          </Col>

          <Col md={4}>
            <Controller
              control={form.control}
              name="end_time"
              render={({ field, fieldState }) => (
                <Form.Group>
                  <Form.Label className="fw-semibold fs-13">
                    End Time <span className="text-danger">*</span>
                  </Form.Label>
                  <Form.Control
                    {...field}
                    type="time"
                    step="1"
                    isInvalid={Boolean(fieldState.error)}
                    disabled={submitting}
                  />
                  {fieldState.error && (
                    <Form.Control.Feedback type="invalid">
                      {fieldState.error.message}
                    </Form.Control.Feedback>
                  )}
                </Form.Group>
              )}
            />
          </Col>

          {liveRunHours !== null && (
            <Col md={12} className="mt-1">
              <div className="alert alert-info py-1 px-2 mb-0 d-flex align-items-center justify-content-between rounded-1 fs-12">
                <span className="d-flex align-items-center gap-1 fw-semibold">
                  <IconifyIcon icon="solar:info-circle-broken" className="fs-14" />
                  Preview Run Hours (Computed)
                </span>
                <span className="font-monospace fw-bold fs-13">{liveRunHours}</span>
              </div>
            </Col>
          )}

          <Col md={6}>
            <RHFNumberInput
              control={form.control}
              name="start_meter"
              label="Start Meter"
              required
              min={0}
              step="0.001"
              placeholder="e.g. 12"
              disabled={submitting}
            />
          </Col>

          <Col md={6}>
            <RHFNumberInput
              control={form.control}
              name="end_meter"
              label="End Meter"
              required
              min={0}
              step="0.001"
              placeholder="e.g. 50"
              disabled={submitting}
            />
          </Col>

          {meterWarning && (
            <Col md={12} className="mt-1">
              <div className="alert alert-warning py-1 px-2 mb-0 d-flex align-items-center gap-1 rounded-1 fs-12 fw-semibold">
                <IconifyIcon icon="solar:danger-triangle-broken" className="fs-14" />
                {meterWarning}
              </div>
            </Col>
          )}

          <Col md={4}>
            <RHFDropdown
              control={form.control}
              name="project"
              type="erp_asset_work_project"
              label="Project"
              companyId={companyId}
              utilsApi={assetWorkLogApi.getUtils}
              isClearable
              disabled={submitting}
            />
          </Col>

          <Col md={4}>
            <RHFDropdown
              control={form.control}
              name="cost_center"
              type="erp_asset_cost_center"
              label="Cost Center"
              companyId={companyId}
              utilsApi={assetWorkLogApi.getUtils}
              isClearable
              disabled={submitting}
            />
          </Col>

          <Col md={4}>
            <RHFDropdown
              control={form.control}
              name="operator"
              type="erp_asset_work_operator"
              label="Operator"
              companyId={companyId}
              utilsApi={assetWorkLogApi.getUtils}
              isClearable
              disabled={submitting}
            />
          </Col>

          <Col md={12}>
            <RHFTextarea
              control={form.control}
              name="work_description"
              label="Work Description"
              required
              rows={2}
              placeholder="Enter work description..."
              disabled={submitting}
            />
          </Col>

          <Col md={12}>
            <RHFTextarea
              control={form.control}
              name="remarks"
              label="Remarks"
              rows={2}
              placeholder="Optional remarks..."
              disabled={submitting}
            />
          </Col>
        </Row>
      </CrudModal>

      <AssetMeterReadingModal
        show={show && nestedModal === 'meter'}
        onHide={() => setNestedModal(null)}
        companyId={companyId}
        lockedAssetId={String(selectedAsset || '')}
        lockedAssetLabel={lockedAssetLabel || `Asset #${selectedAsset}`}
        onSubmit={handleNestedMeterSubmit}
        submitting={nestedSubmitting}
      />

      <AssetFuelLogModal
        show={show && nestedModal === 'fuel'}
        onHide={() => setNestedModal(null)}
        companyId={companyId}
        lockedAssetId={String(selectedAsset || '')}
        lockedAssetLabel={lockedAssetLabel || `Asset #${selectedAsset}`}
        onSubmit={handleNestedFuelSubmit}
        submitting={nestedSubmitting}
      />
    </>
  );
}
