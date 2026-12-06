'use client';

import { useEffect, useMemo, useState } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CrudModal,
  IconifyIcon,
  RHFSearchableDropdown,
  RHFSwitch,
  RHFTextInput,
  RHFTextarea,
  subAnchor,
} from '@/core';
import { assetCategoryApi } from '../utils/assetCategoryApi';
import {
  ASSET_CATEGORY_DEFAULTS,
  DEPRECIATION_CONVENTION_LABELS,
  DEPRECIATION_METHOD_LABELS,
  RATE_REQUIRED_METHODS,
  assetCategorySchema,
  normalizeAssetCategoryPayload,
} from '../config/form.config';

const AssetCategoryModal = ({
  show = false,
  onHide,
  record = null,
  company = '',
  companyId = '',
  onSubmit,
  submitting = false,
  guideId,
}) => {
  const isEdit = Boolean(record?.id);
  const activeCompany = companyId || company || record?.company || '';

  const [methodsMap, setMethodsMap] = useState(DEPRECIATION_METHOD_LABELS);
  const [conventionsMap, setConventionsMap] = useState(DEPRECIATION_CONVENTION_LABELS);

  const form = useForm({
    resolver: zodResolver(assetCategorySchema),
    defaultValues: ASSET_CATEGORY_DEFAULTS,
  });

  const selectedMethod = form.watch('default_depreciation_method');
  const isRateRequired = RATE_REQUIRED_METHODS.includes(selectedMethod);

  useEffect(() => {
    if (!show) return;
    let active = true;
    (async () => {
      try {
        const res = await assetCategoryApi.getUtils({ static: 'true' });
        if (!active || !res) return;
        if (res.asset_depreciation_method && Object.keys(res.asset_depreciation_method).length > 0) {
          setMethodsMap(res.asset_depreciation_method);
        }
        if (
          res.asset_depreciation_convention &&
          Object.keys(res.asset_depreciation_convention).length > 0
        ) {
          setConventionsMap(res.asset_depreciation_convention);
        }
      } catch {
        // Fallback labels remain active
      }
    })();
    return () => {
      active = false;
    };
  }, [show]);

  useEffect(() => {
    if (!show) return;
    if (record) {
      form.reset({
        name: record.name || '',
        description: record.description || '',
        default_is_depreciable: record.default_is_depreciable ?? true,
        default_depreciation_method: record.default_depreciation_method || 'STRAIGHT_LINE',
        default_useful_life_months:
          record.default_useful_life_months !== null &&
          record.default_useful_life_months !== undefined
            ? String(record.default_useful_life_months)
            : '',
        default_residual_percent:
          record.default_residual_percent !== null && record.default_residual_percent !== undefined
            ? String(record.default_residual_percent)
            : '0',
        default_depreciation_rate:
          record.default_depreciation_rate !== null &&
          record.default_depreciation_rate !== undefined
            ? String(record.default_depreciation_rate)
            : '',
        default_convention: record.default_convention || 'FULL_MONTH',
      });
    } else {
      form.reset(ASSET_CATEGORY_DEFAULTS);
    }
  }, [show, record, form]);

  useEffect(() => {
    if (!isRateRequired) {
      form.setValue('default_depreciation_rate', '');
    }
  }, [isRateRequired, form]);

  const methodOptions = useMemo(
    () => Object.entries(methodsMap).map(([value, label]) => ({ value, label })),
    [methodsMap]
  );

  const conventionOptions = useMemo(
    () => Object.entries(conventionsMap).map(([value, label]) => ({ value, label })),
    [conventionsMap]
  );

  const handleValidSubmit = (values) => {
    onSubmit?.(
      normalizeAssetCategoryPayload(values, {
        companyId: activeCompany,
        isCreate: !isEdit,
      }),
      form
    );
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Asset Category' : 'Create Asset Category'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Category'}
      guideId={guideId}
    >
      <Row className="g-3">
        {isEdit && record?.code_prefix && (
          <Col md={6}>
            <Form.Group>
              <Form.Label className="fs-13 fw-semibold">Code Prefix</Form.Label>
              <Form.Control value={record.code_prefix} disabled className="font-monospace" />
              <Form.Text className="text-muted">Auto-generated, cannot be changed.</Form.Text>
            </Form.Group>
          </Col>
        )}

        <Col md={isEdit && record?.code_prefix ? 6 : 12} {...subAnchor(guideId, 'field.name')}>
          <RHFTextInput
            name="name"
            label="Category Name"
            placeholder="e.g. Heavy Equipment"
            required
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.description')}>
          <RHFTextarea
            name="description"
            label="Description"
            rows={2}
            placeholder="Optional description"
          />
        </Col>

        <Col md={12} {...subAnchor(guideId, 'field.default_is_depreciable')}>
          <RHFSwitch name="default_is_depreciable" label="Default Is Depreciable" />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.default_useful_life_months')}>
          <RHFTextInput
            name="default_useful_life_months"
            label="Default Useful Life (months)"
            type="number"
            min={1}
            placeholder="e.g. 60"
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.default_residual_percent')}>
          <RHFTextInput
            name="default_residual_percent"
            label="Default Residual Percent (%)"
            type="number"
            min={0}
            max={100}
            step="0.01"
            placeholder="e.g. 10"
            required
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.default_depreciation_method')}>
          <RHFSearchableDropdown
            name="default_depreciation_method"
            label="Depreciation Method"
            options={methodOptions}
            isClearable={false}
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.default_depreciation_rate')}>
          <RHFTextInput
            name="default_depreciation_rate"
            label="Depreciation Rate (%)"
            type="number"
            min={0}
            max={100}
            step="0.01"
            placeholder={isRateRequired ? 'e.g. 10' : 'N/A'}
            disabled={!isRateRequired}
            required={isRateRequired}
          />
        </Col>

        <Col md={6} {...subAnchor(guideId, 'field.default_convention')}>
          <RHFSearchableDropdown
            name="default_convention"
            label="Default Convention"
            options={conventionOptions}
            isClearable={false}
          />
        </Col>
      </Row>

      {!isEdit && (
        <div className="d-flex align-items-center text-info mb-0 mt-3 p-2 bg-info bg-opacity-10 rounded fs-12">
          <IconifyIcon icon="solar:info-circle-broken" className="me-2 fs-16" />
          <span>
            <strong>Note:</strong> Category code prefix is auto-generated by the system.
          </span>
        </div>
      )}
    </CrudModal>
  );
};

export default AssetCategoryModal;
