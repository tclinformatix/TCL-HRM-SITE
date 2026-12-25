'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AppButton,
  CrudFormModal,
  CrudModal,
  formatDateText,
  handleFormError,
  IconifyIcon,
  RHFCompanyField,
  RHFDatePicker,
  RHFDropdown,
  RHFNumberInput,
  RHFSearchableDropdown,
  RHFTextarea,
  RHFTimePicker,
  showToast,
  smartHumanizeLabel,
  todayDhaka,
  zodResolver,
} from '@/core';
import { assetWorkLogApi } from '../utils/assetWorkLogApi';
import { assetMeterReadingApi } from '../../asset-meter-reading/utils/assetMeterReadingApi';
import { buildAssetMeterReadingFormConfig } from '../../asset-meter-reading/config/form.config';
import { assetFuelLogApi } from '../../asset-fuel-log/utils/assetFuelLogApi';
import { buildAssetFuelLogFormConfig } from '../../asset-fuel-log/config/form.config';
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
  const todayIso = useMemo(() => todayDhaka(), []);
  const queryClient = useQueryClient();

  const [nestedModal, setNestedModal] = useState(null); // 'meter' | 'fuel' | null
  const [nestedSubmitting, setNestedSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(isEdit ? assetWorkLogEditSchema : assetWorkLogCreateSchema),
    defaultValues: getDefaultAssetWorkLogValues(record, lockedAssetId, companyId),
  });

  useEffect(() => {
    if (show) {
      form.reset(getDefaultAssetWorkLogValues(record, lockedAssetId, companyId));
      setNestedModal(null);
    }
  }, [show, record, lockedAssetId, companyId, form]);

  const watchedCompany = useWatch({ control: form.control, name: 'company' });
  const selectedAsset = useWatch({ control: form.control, name: 'asset' });
  const startTime = useWatch({ control: form.control, name: 'start_time' });
  const endTime = useWatch({ control: form.control, name: 'end_time' });
  const startMeter = useWatch({ control: form.control, name: 'start_meter' });
  const endMeter = useWatch({ control: form.control, name: 'end_meter' });

  const effectiveCompanyId = String(
    watchedCompany || companyId || record?.company_id || record?.company || ''
  );

  const depsQueryKey = useMemo(
    () => ['erp-asset-work-log-deps', effectiveCompanyId, selectedAsset],
    [effectiveCompanyId, selectedAsset]
  );

  const { data: depsData, isFetching: loadingDeps } = useQuery({
    queryKey: depsQueryKey,
    queryFn: () => assetWorkLogApi.getAssetDependencies(effectiveCompanyId, selectedAsset),
    enabled: Boolean(show && !isEdit && effectiveCompanyId && selectedAsset),
    staleTime: 30 * 1000,
  });

  const meterReadings = useMemo(
    () => (Array.isArray(depsData?.asset_meter_reading) ? depsData.asset_meter_reading : []),
    [depsData]
  );
  const fuelReadings = useMemo(
    () => (Array.isArray(depsData?.asset_fuel_log) ? depsData.asset_fuel_log : []),
    [depsData]
  );

  useEffect(() => {
    if (!show || isEdit || !selectedAsset || !depsData) return;
    if (meterReadings.length > 0 && !form.getValues('asset_meter_reading')) {
      form.setValue('asset_meter_reading', String(meterReadings[0].id), { shouldValidate: true });
    }
    if (fuelReadings.length > 0 && !form.getValues('asset_fuel_reading')) {
      form.setValue('asset_fuel_reading', String(fuelReadings[0].id), { shouldValidate: true });
    }
  }, [show, isEdit, selectedAsset, depsData, meterReadings, fuelReadings, form]);

  const meterOptions = useMemo(
    () =>
      meterReadings.map((item) => ({
        value: String(item.id),
        label: `${item.reading_value} (${smartHumanizeLabel(item.meter_type)})${
          item.reading_at ? ` - ${formatDateText(item.reading_at)}` : ''
        }`,
      })),
    [meterReadings]
  );

  const fuelOptions = useMemo(
    () =>
      fuelReadings.map((item) => ({
        value: String(item.id),
        label: `${item.quantity} ${item.unit} - ${formatDateText(item.fuel_date)}`,
      })),
    [fuelReadings]
  );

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
    async (payload, nestedForm) => {
      setNestedSubmitting(true);
      try {
        const created = await assetMeterReadingApi.create(payload);
        showToast('Meter reading created successfully.', 'success');
        setNestedModal(null);
        await queryClient.invalidateQueries({ queryKey: depsQueryKey });
        if (created?.id) {
          form.setValue('asset_meter_reading', String(created.id), { shouldValidate: true });
        }
      } catch (err) {
        handleFormError(err, nestedForm, 'Failed to create meter reading.');
      } finally {
        setNestedSubmitting(false);
      }
    },
    [depsQueryKey, form, queryClient]
  );

  const handleNestedFuelSubmit = useCallback(
    async (payload, nestedForm) => {
      setNestedSubmitting(true);
      try {
        const created = await assetFuelLogApi.create(payload);
        showToast('Fuel log created successfully.', 'success');
        setNestedModal(null);
        await queryClient.invalidateQueries({ queryKey: depsQueryKey });
        if (created?.id) {
          form.setValue('asset_fuel_reading', String(created.id), { shouldValidate: true });
        }
      } catch (err) {
        handleFormError(err, nestedForm, 'Failed to create fuel log.');
      } finally {
        setNestedSubmitting(false);
      }
    },
    [depsQueryKey, form, queryClient]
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

  const resolvedLockedLabel = lockedAssetLabel || (selectedAsset ? `Asset #${selectedAsset}` : '');

  const nestedMeterConfig = useMemo(
    () =>
      buildAssetMeterReadingFormConfig({
        lockedAssetId: String(selectedAsset || ''),
        lockedAssetLabel: resolvedLockedLabel,
        defaultCompanyId: effectiveCompanyId,
      }),
    [selectedAsset, resolvedLockedLabel, effectiveCompanyId]
  );

  const nestedFuelConfig = useMemo(
    () =>
      buildAssetFuelLogFormConfig({
        lockedAssetId: String(selectedAsset || ''),
        lockedAssetLabel: resolvedLockedLabel,
        defaultCompanyId: effectiveCompanyId,
      }),
    [selectedAsset, resolvedLockedLabel, effectiveCompanyId]
  );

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
          {!isAssetLocked && (
            <RHFCompanyField
              name="company"
              isEdit={isEdit}
              record={record}
              utilsApi={assetWorkLogApi.getUtils}
              resetFieldsOnChange={[
                'asset',
                'asset_meter_reading',
                'asset_fuel_reading',
                'project',
                'cost_center',
                'operator',
              ]}
              required
              col={12}
            />
          )}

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
                companyId={effectiveCompanyId}
                utilsApi={assetWorkLogApi.getUtils}
                resetFieldsOnChange={['asset_meter_reading', 'asset_fuel_reading']}
                disabled={submitting}
              />
            )}
          </Col>

          {!isEdit && (
            <>
              <Col md={6}>
                <div className="d-flex align-items-center justify-content-between mb-1">
                  <Form.Label className="mb-0 fw-semibold fs-13">
                    Asset Meter Reading <span className="text-danger">*</span>
                  </Form.Label>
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
                </div>
                <RHFSearchableDropdown
                  control={form.control}
                  name="asset_meter_reading"
                  options={meterOptions}
                  loading={loadingDeps}
                  disabled={loadingDeps || !selectedAsset || submitting}
                  placeholder={
                    loadingDeps
                      ? 'Loading readings...'
                      : !selectedAsset
                        ? 'Select asset first...'
                        : meterOptions.length === 0
                          ? 'No readings found. Create one!'
                          : 'Select meter reading...'
                  }
                  isClearable={false}
                />
              </Col>

              <Col md={6}>
                <div className="d-flex align-items-center justify-content-between mb-1">
                  <Form.Label className="mb-0 fw-semibold fs-13">
                    Asset Fuel Reading <span className="text-danger">*</span>
                  </Form.Label>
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
                </div>
                <RHFSearchableDropdown
                  control={form.control}
                  name="asset_fuel_reading"
                  options={fuelOptions}
                  loading={loadingDeps}
                  disabled={loadingDeps || !selectedAsset || submitting}
                  placeholder={
                    loadingDeps
                      ? 'Loading fuel logs...'
                      : !selectedAsset
                        ? 'Select asset first...'
                        : fuelOptions.length === 0
                          ? 'No fuel logs found. Create one!'
                          : 'Select fuel log...'
                  }
                  isClearable={false}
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
            <RHFTimePicker
              control={form.control}
              name="start_time"
              label="Start Time"
              required
              step="1"
              disabled={submitting}
              className="mb-0"
            />
          </Col>

          <Col md={4}>
            <RHFTimePicker
              control={form.control}
              name="end_time"
              label="End Time"
              required
              step="1"
              disabled={submitting}
              className="mb-0"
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
              companyId={effectiveCompanyId}
              utilsApi={assetWorkLogApi.getUtils}
              initialOption={
                record?.project && record?.project_name
                  ? { value: String(record.project), label: record.project_name }
                  : undefined
              }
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
              companyId={effectiveCompanyId}
              utilsApi={assetWorkLogApi.getUtils}
              initialOption={
                record?.cost_center && record?.cost_center_name
                  ? { value: String(record.cost_center), label: record.cost_center_name }
                  : undefined
              }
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
              companyId={effectiveCompanyId}
              utilsApi={assetWorkLogApi.getUtils}
              initialOption={
                record?.operator && record?.operator_name
                  ? { value: String(record.operator), label: record.operator_name }
                  : undefined
              }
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

      <CrudFormModal
        show={show && nestedModal === 'meter'}
        onHide={() => setNestedModal(null)}
        formConfig={nestedMeterConfig}
        title="Create Meter Reading"
        onSubmit={handleNestedMeterSubmit}
        submitting={nestedSubmitting}
        submitLabel="Create Reading"
      />

      <CrudFormModal
        show={show && nestedModal === 'fuel'}
        onHide={() => setNestedModal(null)}
        formConfig={nestedFuelConfig}
        title="Create Fuel Log"
        onSubmit={handleNestedFuelSubmit}
        submitting={nestedSubmitting}
        submitLabel="Create Fuel Log"
      />
    </>
  );
}