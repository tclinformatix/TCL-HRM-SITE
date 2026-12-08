'use client';

import { useEffect, useMemo, useRef } from 'react';
import { Alert, Col, Form, Row, Spinner } from 'react-bootstrap';
import { useForm, useWatch } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  RHFCompanyField,
  RHFDatePicker,
  RHFDropdown,
  RHFNumberInput,
  RHFSwitch,
  RHFTextInput,
  zodResolver,
} from '@/core';
import { assetApi } from '../utils/assetApi';
import { assetCategoryApi } from '../../asset-category/utils/assetCategoryApi';
import {
  BASE_DYNAMIC_EXCLUSIONS,
  BOOLEAN_FIELD_KEYS,
  buildAssetCreateSchema,
  buildAssetEditSchema,
  DROPDOWN_FIELD_TYPES,
  getDefaultAssetValues,
  isDateLikeAssetField,
  normalizeAssetPayload,
  NUMBER_FIELD_KEYS,
  resolveRequirementMap,
} from '../config/form.config';

const REQUIREMENT_SORT = { REQUIRED: 0, OPTIONAL: 1, HIDDEN: 2 };

export default function AssetModal({
  show,
  onHide,
  record = null,
  companyId = '',
  lockedCategoryId = '',
  lockedCategoryLabel = '',
  lockedSubCategoryId = '',
  lockedSubCategoryLabel = '',
  onSubmit,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record?.id);
  const hasLockedHierarchy = Boolean(lockedCategoryId || lockedSubCategoryId);

  const formDefaults = useMemo(
    () =>
      getDefaultAssetValues(record, {
        initialCategoryId: lockedCategoryId,
        initialSubCategoryId: lockedSubCategoryId,
        defaultCompanyId: companyId,
      }),
    [record, lockedCategoryId, lockedSubCategoryId, companyId]
  );

  const dynamicSchemaRef = useRef(buildAssetCreateSchema({}));

  const form = useForm({
    resolver: (values, ctx, opts) => zodResolver(dynamicSchemaRef.current)(values, ctx, opts),
    defaultValues: formDefaults,
  });

  useEffect(() => {
    if (show) {
      form.reset(formDefaults);
    }
  }, [show, formDefaults, form]);

  const watchedCompany = useWatch({ control: form.control, name: 'company' });
  const selectedCategory = useWatch({ control: form.control, name: 'category' });
  const selectedSubCategory = useWatch({ control: form.control, name: 'sub_category' });

  const resolvedCompanyId = String(watchedCompany || companyId || record?.company || '');

  // Reset sub_category whenever user changes category in create mode
  const prevCategoryRef = useRef(selectedCategory);
  useEffect(() => {
    if (isEdit || !show) return;
    if (
      prevCategoryRef.current &&
      prevCategoryRef.current !== selectedCategory &&
      !lockedSubCategoryId
    ) {
      form.setValue('sub_category', '');
    }
    prevCategoryRef.current = selectedCategory;
  }, [selectedCategory, isEdit, show, lockedSubCategoryId, form]);

  // Load dynamic field requirements via TanStack Query when category/sub_category changes in create mode
  const { data: dynamicSchemaMap, isFetching: schemaLoading } = useQuery({
    queryKey: [
      'erp-asset-dynamic-schema',
      resolvedCompanyId,
      selectedCategory,
      selectedSubCategory,
    ],
    enabled: Boolean(show && !isEdit && resolvedCompanyId && selectedCategory),
    staleTime: 60 * 1000,
    queryFn: async () => {
      const res = await assetApi.getSubCategoriesWithRequirements(
        resolvedCompanyId,
        selectedCategory
      );
      const raw = res?.asset_sub_categories;
      const subCats = Array.isArray(raw?.results)
        ? raw.results
        : Array.isArray(raw)
          ? raw
          : [];

      if (selectedSubCategory) {
        const matched = subCats.find((sc) => String(sc?.id) === String(selectedSubCategory));
        if (matched) {
          return resolveRequirementMap({
            inherited: matched.inherited_field_requirements || [],
            specific: matched.asset_sub_category_field_requirements || [],
          });
        }
      }

      const catDetail = await assetCategoryApi.getById(selectedCategory).catch(() => null);
      return resolveRequirementMap({
        specific: Array.isArray(catDetail?.asset_field_requirements)
          ? catDetail.asset_field_requirements
          : [],
      });
    },
  });

  const requirementMap = useMemo(() => {
    if (isEdit) {
      return resolveRequirementMap({ schemaObject: record?.field_requirements });
    }
    if (!resolvedCompanyId || !selectedCategory) return {};
    return dynamicSchemaMap || {};
  }, [isEdit, record?.field_requirements, resolvedCompanyId, selectedCategory, dynamicSchemaMap]);

  dynamicSchemaRef.current = useMemo(
    () => (isEdit ? buildAssetEditSchema(requirementMap) : buildAssetCreateSchema(requirementMap)),
    [isEdit, requirementMap]
  );

  const visibleDynamicFields = useMemo(
    () =>
      Object.values(requirementMap)
        .filter(
          (item) =>
            item.requirement !== 'HIDDEN' && !BASE_DYNAMIC_EXCLUSIONS.has(item.key)
        )
        .sort(
          (a, b) =>
            (REQUIREMENT_SORT[a.requirement] ?? 9) -
            (REQUIREMENT_SORT[b.requirement] ?? 9)
        ),
    [requirementMap]
  );

  const isFieldRequired = (key) => requirementMap?.[key]?.requirement === 'REQUIRED';
  const isFieldHidden = (key) => requirementMap?.[key]?.requirement === 'HIDDEN';

  const handleValidSubmit = (values) => {
    const payload = normalizeAssetPayload(values, {
      isEdit,
      companyId: resolvedCompanyId,
      requirementMap,
    });
    onSubmit?.(payload, form);
  };

  const subCategoryDeps = useMemo(
    () => ({ category_id: selectedCategory }),
    [selectedCategory]
  );

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? `Edit Asset${record?.asset_code ? ` — ${record.asset_code}` : ''}` : 'Create Asset'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:box-minimalistic-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Asset'}
      size="xl"
      guideId={guideId}
    >
      {isEdit && (
        <Alert variant="light" className="py-2 px-3 mb-3 border fs-12 text-muted">
          Company, Category ({record?.category_name || '—'}), Sub Category (
          {record?.sub_category_name || '—'}), and Asset Code ({record?.asset_code || '—'}) are
          read-only after creation.
        </Alert>
      )}

      <Row className="g-3">
        {!(hasLockedHierarchy && companyId) && (
          <RHFCompanyField
            name="company"
            isEdit={isEdit}
            record={record}
            utilsApi={assetApi.getUtils}
            resetFieldsOnChange={[
              ...(lockedCategoryId ? [] : ['category']),
              ...(lockedSubCategoryId ? [] : ['sub_category']),
              'current_location',
              'project',
              'custodian',
            ]}
            required
            col={12}
          />
        )}

        <Col md={isEdit ? 12 : 4}>
          <RHFTextInput
            control={form.control}
            name="name"
            label="Asset Name"
            required
            placeholder="e.g. Caterpillar 320D Excavator"
            disabled={submitting}
          />
        </Col>

        {!isEdit && (
          <>
            <Col md={4}>
              {lockedCategoryId ? (
                <Form.Group>
                  <Form.Label className="fw-semibold fs-13">Category</Form.Label>
                  <Form.Control
                    value={lockedCategoryLabel || `Category #${lockedCategoryId}`}
                    disabled
                  />
                </Form.Group>
              ) : (
                <RHFDropdown
                  control={form.control}
                  name="category"
                  type="erp_asset_list_category"
                  label="Category"
                  required
                  companyId={resolvedCompanyId}
                  utilsApi={assetApi.getUtils}
                  disabled={submitting}
                />
              )}
            </Col>

            <Col md={4}>
              {lockedSubCategoryId ? (
                <Form.Group>
                  <Form.Label className="fw-semibold fs-13">Sub Category</Form.Label>
                  <Form.Control
                    value={lockedSubCategoryLabel || `Sub Category #${lockedSubCategoryId}`}
                    disabled
                  />
                </Form.Group>
              ) : (
                <RHFDropdown
                  control={form.control}
                  name="sub_category"
                  type="erp_asset_list_sub_category"
                  label="Sub Category"
                  required
                  companyId={resolvedCompanyId}
                  utilsApi={assetApi.getUtils}
                  dependencies={subCategoryDeps}
                  disabled={submitting || !selectedCategory}
                />
              )}
            </Col>
          </>
        )}

        <Col md={4}>
          <RHFDropdown
            control={form.control}
            name="current_location"
            type="erp_asset_location"
            label="Current Location"
            required
            companyId={resolvedCompanyId}
            utilsApi={assetApi.getUtils}
            initialOption={
              record?.current_location && record?.current_location_name
                ? { value: String(record.current_location), label: record.current_location_name }
                : undefined
            }
            disabled={submitting}
          />
        </Col>

        <Col md={4}>
          <RHFDropdown
            control={form.control}
            name="project"
            type="erp_asset_project"
            label="Project"
            required={isFieldRequired('project')}
            companyId={resolvedCompanyId}
            utilsApi={assetApi.getUtils}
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
            name="custodian"
            type="erp_asset_custodian"
            label="Custodian"
            required
            companyId={resolvedCompanyId}
            utilsApi={assetApi.getUtils}
            initialOption={
              record?.custodian && record?.custodian_name
                ? { value: String(record.custodian), label: record.custodian_name }
                : undefined
            }
            disabled={submitting}
          />
        </Col>

        {!isFieldHidden('purchase_date') && (
          <Col md={4}>
            <RHFDatePicker
              control={form.control}
              name="purchase_date"
              label="Purchase Date"
              required={isFieldRequired('purchase_date')}
              disabled={submitting}
            />
          </Col>
        )}

        {!isFieldHidden('purchase_cost') && (
          <Col md={4}>
            <RHFNumberInput
              control={form.control}
              name="purchase_cost"
              label="Purchase Cost"
              required={isFieldRequired('purchase_cost')}
              min={0}
              step="0.01"
              placeholder="e.g. 250000"
              disabled={submitting}
            />
          </Col>
        )}

        {!isFieldHidden('warranty_end_date') && (
          <Col md={4}>
            <RHFDatePicker
              control={form.control}
              name="warranty_end_date"
              label="Warranty End Date"
              required={isFieldRequired('warranty_end_date')}
              disabled={submitting}
            />
          </Col>
        )}

        {!isFieldHidden('insurance_policy_no') && (
          <Col md={4}>
            <RHFTextInput
              control={form.control}
              name="insurance_policy_no"
              label="Insurance Policy No"
              required={isFieldRequired('insurance_policy_no')}
              placeholder="Policy number"
              disabled={submitting}
            />
          </Col>
        )}

        {!isFieldHidden('insurance_expiry') && (
          <Col md={4}>
            <RHFDatePicker
              control={form.control}
              name="insurance_expiry"
              label="Insurance Expiry"
              required={isFieldRequired('insurance_expiry')}
              disabled={submitting}
            />
          </Col>
        )}

        {!isFieldHidden('insured_value') && (
          <Col md={4}>
            <RHFNumberInput
              control={form.control}
              name="insured_value"
              label="Insured Value"
              required={isFieldRequired('insured_value')}
              min={0}
              step="0.01"
              placeholder="e.g. 200000"
              disabled={submitting}
            />
          </Col>
        )}

        {schemaLoading && (
          <Col xs={12} className="d-flex align-items-center gap-2 text-muted fs-12 py-1">
            <Spinner animation="border" size="sm" />
            Loading category field requirements…
          </Col>
        )}

        {visibleDynamicFields.length > 0 && (
          <Col xs={12} className="pt-2">
            <div className="border-top pt-3 mb-1 fw-semibold text-muted fs-12 text-uppercase">
              Category & Sub-Category Fields
            </div>
          </Col>
        )}

        {visibleDynamicFields.map((item) => {
          const isReq = item.requirement === 'REQUIRED';
          const dropdownType = DROPDOWN_FIELD_TYPES[item.key];

          if (dropdownType) {
            return (
              <Col md={4} key={item.key}>
                <RHFDropdown
                  control={form.control}
                  name={item.key}
                  type={dropdownType}
                  label={item.label}
                  required={isReq}
                  companyId={resolvedCompanyId}
                  utilsApi={assetApi.getUtils}
                  isClearable={!isReq}
                  disabled={submitting}
                />
              </Col>
            );
          }

          if (BOOLEAN_FIELD_KEYS.has(item.key)) {
            return (
              <Col md={4} key={item.key} className="d-flex align-items-end pb-2">
                <RHFSwitch
                  control={form.control}
                  name={item.key}
                  label={item.label}
                  disabled={submitting}
                />
              </Col>
            );
          }

          if (isDateLikeAssetField(item.key)) {
            return (
              <Col md={4} key={item.key}>
                <RHFDatePicker
                  control={form.control}
                  name={item.key}
                  label={item.label}
                  required={isReq}
                  disabled={submitting}
                />
              </Col>
            );
          }

          if (NUMBER_FIELD_KEYS.has(item.key)) {
            return (
              <Col md={4} key={item.key}>
                <RHFNumberInput
                  control={form.control}
                  name={item.key}
                  label={item.label}
                  required={isReq}
                  min={0}
                  step={item.key === 'year_of_manufacture' ? '1' : '0.01'}
                  placeholder={`Enter ${item.label}`}
                  disabled={submitting}
                />
              </Col>
            );
          }

          return (
            <Col md={4} key={item.key}>
              <RHFTextInput
                control={form.control}
                name={item.key}
                label={item.label}
                required={isReq}
                placeholder={`Enter ${item.label}`}
                disabled={submitting}
              />
            </Col>
          );
        })}
      </Row>
    </CrudModal>
  );
}