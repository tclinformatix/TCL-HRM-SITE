'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  AppButton,
  CrudModal,
  IconifyIcon,
  RHFCheckbox,
  RHFCompanyField,
  RHFSearchableDropdown,
  RHFTextInput,
  RHFTextarea,
  UniversalSearchableDropdown,
  handleFormError,
  showToast,
  subAnchor,
  zodResolver,
} from '@/core';
import { CapsuleList } from '../components/Capsules';
import DynamicAttributesFields, {
  validateDynamicAttributes,
} from '../components/DynamicAttributesFields';
import { COUNTRIES_LIST, itemPathLabel } from '../utils/helper';
import { vendorCrudApi, vendorTypeApi } from '../utils/vendorApi';
import {
  VENDOR_FORM_DEFAULTS,
  vendorSchema,
  normalizeVendorPayload,
} from '../config/form.config';

const SectionHeading = ({ title }) => (
  <Col md={12}>
    <h6 className="text-primary border-bottom pb-1 mb-2">{title}</h6>
  </Col>
);

const COUNTRY_OPTIONS = COUNTRIES_LIST.map((c) => ({
  value: c.name,
  label: c.name,
}));

/**
 * Create / edit a vendor using pure RHF + autonomous `RHFCompanyField` + shared `DynamicAttributesFields`.
 */
const VendorModal = ({
  show = false,
  onHide,
  companyId = '',
  record = null,
  vendor = null,
  onSubmit,
  onSaved,
  submitting: externalSubmitting = false,
  guideId,
}) => {
  const targetVendor = record || vendor;
  const isEdit = Boolean(targetVendor?.id);

  const [internalSubmitting, setInternalSubmitting] = useState(false);
  const submitting = externalSubmitting || internalSubmitting;

  // Dynamic vendor types + attribute schemas
  const [selectedTypeIds, setSelectedTypeIds] = useState([]);
  const [schemas, setSchemas] = useState({});
  const [typeValues, setTypeValues] = useState({});

  // Capabilities (items, services, categories, sub-categories, custom tags)
  const [itemOptions, setItemOptions] = useState([]);
  const [serviceOptions, setServiceOptions] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [selectedServices, setSelectedServices] = useState([]);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [selectedSubCategories, setSelectedSubCategories] = useState([]);
  const [customTags, setCustomTags] = useState([]);
  const [customDraft, setCustomDraft] = useState('');

  const form = useForm({
    resolver: zodResolver(vendorSchema),
    defaultValues: VENDOR_FORM_DEFAULTS,
  });

  const watchedCompany = form.watch('company');
  const isLocalShop = Boolean(form.watch('is_local_shop'));
  const effectiveCompanyId = companyId || watchedCompany || targetVendor?.company || '';

  const { data: detail, isFetching: loadingDetail } = useQuery({
    queryKey: ['vendor-modal-detail', targetVendor?.id, effectiveCompanyId],
    enabled: Boolean(show && isEdit && targetVendor?.id && effectiveCompanyId),
    staleTime: 0,
    queryFn: () =>
      vendorCrudApi.getById(targetVendor.id, { company_id: effectiveCompanyId }),
  });

  const { data: typeOptions = [], isFetching: loadingTypes } = useQuery({
    queryKey: ['vendor-modal-types', effectiveCompanyId],
    enabled: Boolean(show && effectiveCompanyId),
    staleTime: 60_000,
    queryFn: async () => {
      const rows = await vendorTypeApi.dropdown(effectiveCompanyId);
      return Array.isArray(rows) ? rows : [];
    },
  });

  const { data: catsData } = useQuery({
    queryKey: ['vendor-modal-categories', effectiveCompanyId],
    enabled: Boolean(show && effectiveCompanyId),
    staleTime: 60_000,
    queryFn: () => vendorCrudApi.categoriesDropdown(effectiveCompanyId),
  });

  const categoryOptions = catsData?.categories || [];
  const subCategoryOptions = catsData?.sub_categories || [];

  const taggedIdsKey = useMemo(() => {
    const caps = detail?.capabilities || [];
    const items = caps.filter((c) => c.capability_type === 'ITEM').map((c) => String(c.item));
    const services = caps.filter((c) => c.capability_type === 'SERVICE').map((c) => String(c.item));
    return { items, services };
  }, [detail?.capabilities]);

  const { data: initialItems } = useQuery({
    queryKey: ['vendor-modal-items', effectiveCompanyId, taggedIdsKey.items],
    enabled: Boolean(show && effectiveCompanyId && (!isEdit || Boolean(detail))),
    staleTime: 30_000,
    queryFn: async () => {
      const rows = await vendorCrudApi.itemsDropdown(effectiveCompanyId, {
        isService: false,
        includeIds: taggedIdsKey.items,
      });
      return Array.isArray(rows) ? rows : [];
    },
  });

  const { data: initialServices } = useQuery({
    queryKey: ['vendor-modal-services', effectiveCompanyId, taggedIdsKey.services],
    enabled: Boolean(show && effectiveCompanyId && (!isEdit || Boolean(detail))),
    staleTime: 30_000,
    queryFn: async () => {
      const rows = await vendorCrudApi.itemsDropdown(effectiveCompanyId, {
        isService: true,
        includeIds: taggedIdsKey.services,
      });
      return Array.isArray(rows) ? rows : [];
    },
  });

  useEffect(() => {
    if (Array.isArray(initialItems)) setItemOptions(initialItems);
  }, [initialItems]);

  useEffect(() => {
    if (Array.isArray(initialServices)) setServiceOptions(initialServices);
  }, [initialServices]);

  // Reset form when modal opens for create, or when fetched detail arrives in edit mode
  const hydratedKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      hydratedKeyRef.current = null;
      return;
    }

    if (isEdit) {
      if (!detail) return;
      const nextKey = `edit:${detail.id}:${detail.updated_at || ''}`;
      if (hydratedKeyRef.current === nextKey) return;
      hydratedKeyRef.current = nextKey;

      form.reset({
        ...VENDOR_FORM_DEFAULTS,
        company: String(detail.company || effectiveCompanyId || ''),
        vendor_name: detail.vendor_name || detail.supplier_name || '',
        contact_no: detail.contact_no || '',
        email: detail.email || '',
        representative: detail.representative || '',
        country: detail.country || '',
        office_address: detail.office_address || '',
        is_a_foreign_supplier: Boolean(detail.is_a_foreign_supplier),
        is_active: detail.is_active !== false,
        is_local_shop: Boolean(detail.is_local_shop),
        bank_name: detail.bank_name || '',
        branch_name: detail.branch_name || '',
        account_name: detail.account_name || '',
        account_no: detail.account_no || '',
        bank_routing_no: detail.bank_routing_no || '',
        tin_no: detail.tin_no || '',
        bin_no: detail.bin_no || '',
      });

      const assignments = detail.type_assignments || [];
      const caps = detail.capabilities || [];
      setSelectedTypeIds(assignments.map((a) => String(a.vendor_type)));
      setSchemas(
        Object.fromEntries(assignments.map((a) => [String(a.vendor_type), a.attributes || []]))
      );
      setTypeValues(
        Object.fromEntries(assignments.map((a) => [String(a.vendor_type), a.values || {}]))
      );
      setSelectedItems(taggedIdsKey.items);
      setSelectedServices(taggedIdsKey.services);
      setSelectedCategories(
        caps.filter((c) => c.capability_type === 'ITEM_CATEGORY').map((c) => String(c.item_category))
      );
      setSelectedSubCategories(
        caps
          .filter((c) => c.capability_type === 'ITEM_SUBCATEGORY')
          .map((c) => String(c.item_sub_category))
      );
      setCustomTags(
        caps.filter((c) => c.capability_type === 'CUSTOM').map((c) => c.custom_label)
      );
      setCustomDraft('');
    } else if (hydratedKeyRef.current !== 'create') {
      hydratedKeyRef.current = 'create';
      form.reset({
        ...VENDOR_FORM_DEFAULTS,
        company: String(companyId || ''),
      });
      setSelectedTypeIds([]);
      setSchemas({});
      setTypeValues({});
      setSelectedItems([]);
      setSelectedServices([]);
      setSelectedCategories([]);
      setSelectedSubCategories([]);
      setCustomTags([]);
      setCustomDraft('');
    }
  }, [show, isEdit, detail, companyId, effectiveCompanyId, taggedIdsKey, form]);

  const loadSchema = useCallback(
    async (typeId) => {
      if (!typeId || !effectiveCompanyId) return;
      try {
        const typeDetail = await vendorTypeApi.getById(typeId, {
          company_id: effectiveCompanyId,
        });
        setSchemas((prev) => ({ ...prev, [typeId]: typeDetail?.attributes || [] }));
      } catch (err) {
        showToast(err.message || 'Failed to load type attributes', 'danger');
      }
    },
    [effectiveCompanyId]
  );

  // Fetch schema for any newly selected vendor type so its dynamic attributes expand inline
  useEffect(() => {
    selectedTypeIds.forEach((id) => {
      if (!schemas[id]) {
        loadSchema(id);
      }
    });
  }, [selectedTypeIds, schemas, loadSchema]);

  // Server-searched item / service lookup preserving already-tagged capsule labels
  const searchItems = useCallback(
    async (term, isService) => {
      if (!effectiveCompanyId) return;
      try {
        const rows = await vendorCrudApi.itemsDropdown(effectiveCompanyId, {
          search: term,
          isService,
          includeIds: isService ? selectedServices : selectedItems,
        });
        if (isService) setServiceOptions(Array.isArray(rows) ? rows : []);
        else setItemOptions(Array.isArray(rows) ? rows : []);
      } catch {
        // Non-fatal search error: preserve existing options
      }
    },
    [effectiveCompanyId, selectedItems, selectedServices]
  );

  const itemOpts = useMemo(
    () => itemOptions.map((r) => ({ value: String(r.id), label: itemPathLabel(r) })),
    [itemOptions]
  );
  const serviceOpts = useMemo(
    () => serviceOptions.map((r) => ({ value: String(r.id), label: itemPathLabel(r) })),
    [serviceOptions]
  );
  const categoryOpts = useMemo(
    () => categoryOptions.map((c) => ({ value: String(c.id), label: c.name })),
    [categoryOptions]
  );
  const subCategoryOpts = useMemo(
    () => subCategoryOptions.map((c) => ({ value: String(c.id), label: c.name })),
    [subCategoryOptions]
  );
  const typeOpts = useMemo(
    () => typeOptions.map((t) => ({ value: String(t.id), label: `${t.name} (${t.code})` })),
    [typeOptions]
  );

  const setAttrValue = (typeId, key, value) =>
    setTypeValues((prev) => ({
      ...prev,
      [typeId]: { ...(prev[typeId] || {}), [key]: value },
    }));

  const addCustomTag = () => {
    const trimmed = customDraft.trim();
    if (!trimmed) return;
    if (customTags.includes(trimmed)) {
      setCustomDraft('');
      return;
    }
    setCustomTags((prev) => [...prev, trimmed]);
    setCustomDraft('');
  };

  const handleValidSubmit = async (values) => {
    const typeEntries = selectedTypeIds.map((typeId) => ({
      typeName: typeOptions.find((x) => String(x.id) === String(typeId))?.name || 'the selected type',
      attributes: schemas[typeId] || [],
      values: typeValues[typeId] || {},
    }));
    const attrError = validateDynamicAttributes(typeEntries);
    if (attrError) {
      showToast(attrError, 'warning');
      return;
    }

    const typeAssignments = selectedTypeIds.map((id) => ({
      vendor_type: id,
      values: typeValues[id] || {},
    }));

    const capabilities = [
      ...selectedItems.map((id) => ({ capability_type: 'ITEM', item: id })),
      ...selectedServices.map((id) => ({ capability_type: 'SERVICE', item: id })),
      ...selectedCategories.map((id) => ({ capability_type: 'ITEM_CATEGORY', item_category: id })),
      ...selectedSubCategories.map((id) => ({
        capability_type: 'ITEM_SUBCATEGORY',
        item_sub_category: id,
      })),
      ...customTags.map((v) => ({ capability_type: 'CUSTOM', custom_label: v })),
    ];

    const payload = normalizeVendorPayload(values, {
      typeAssignments,
      capabilities,
    });

    if (typeof onSubmit === 'function') {
      return onSubmit(payload, form);
    }

    setInternalSubmitting(true);
    try {
      if (isEdit) {
        await vendorCrudApi.updateForCompany(targetVendor.id, effectiveCompanyId, payload);
        showToast('Vendor updated', 'success');
      } else {
        await vendorCrudApi.createForCompany(effectiveCompanyId, payload);
        showToast('Vendor created', 'success');
      }
      onSaved?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to save vendor.');
    } finally {
      setInternalSubmitting(false);
    }
  };

  const modalLoading = Boolean((isEdit && loadingDetail && !detail) || (loadingTypes && !typeOptions.length));

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Vendor' : 'Add Vendor'}
      size="xl"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitDisabled={modalLoading}
      loading={modalLoading}
      loadingMessage="Loading vendor profile..."
      submitLabel={isEdit ? 'Update Vendor' : 'Add Vendor'}
      guideId={guideId}
    >
      <Row className="g-3">
        <RHFCompanyField
          name="company"
          utilsApi={vendorCrudApi.getUtils}
          isEdit={isEdit}
          record={detail || targetVendor}
          col={12}
          required
          onValueChange={() => {
            if (!isEdit) {
              setSelectedTypeIds([]);
              setSchemas({});
              setTypeValues({});
              setSelectedItems([]);
              setSelectedServices([]);
              setSelectedCategories([]);
              setSelectedSubCategories([]);
            }
          }}
        />

        <SectionHeading title="Basic" />
        <Col md={6} {...subAnchor(guideId, 'field.vendor_name')}>
          <RHFTextInput
            name="vendor_name"
            label="Vendor Name"
            placeholder="e.g. ABC Trading Ltd."
            required
          />
        </Col>
        <Col md={6} {...subAnchor(guideId, 'field.country')}>
          <RHFSearchableDropdown
            name="country"
            label="Country"
            options={COUNTRY_OPTIONS}
            placeholder="Select country..."
          />
        </Col>
        <Col md={4} {...subAnchor(guideId, 'field.contact_no')}>
          <RHFTextInput
            name="contact_no"
            label="Contact No"
            placeholder="e.g. +880 1712-345678"
          />
        </Col>
        <Col md={4} {...subAnchor(guideId, 'field.email')}>
          <RHFTextInput
            name="email"
            label="Email"
            type="email"
            placeholder="e.g. vendor@example.com"
          />
        </Col>
        <Col md={4} {...subAnchor(guideId, 'field.representative')}>
          <RHFTextInput
            name="representative"
            label="Representative"
            placeholder="e.g. Rahim Ahmed"
          />
        </Col>
        <Col md={12} {...subAnchor(guideId, 'field.office_address')}>
          <RHFTextarea
            name="office_address"
            label="Office Address"
            rows={2}
            placeholder="e.g. 12 Motijheel C/A, Dhaka"
            required={!isLocalShop}
          />
        </Col>
        <Col md={12} className="d-flex gap-4 flex-wrap" {...subAnchor(guideId, 'field.flags')}>
          <RHFCheckbox name="is_a_foreign_supplier" label="Foreign vendor" />
          <RHFCheckbox name="is_active" label="Active" />
          <RHFCheckbox
            name="is_local_shop"
            label="Local shop (no bank details needed)"
          />
        </Col>
        {isLocalShop && (
          <Col md={12}>
            <div className="border rounded bg-light-subtle p-2 fs-12 text-muted">
              A local shop is a seller an employee buys from for cash. Only the name is
              required. Untick <b>Local shop</b> to upgrade it to a full supplier — the
              address and bank details are then required, which is what makes it payable
              on credit.
            </div>
          </Col>
        )}

        {/* ── Vendor Types + Dynamic Schema Attributes ── */}
        <SectionHeading title="Vendor Types" />
        <Col md={12} {...subAnchor(guideId, 'field.vendor_types')}>
          <UniversalSearchableDropdown
            options={typeOpts}
            value={selectedTypeIds}
            isMulti
            onChange={(e) => setSelectedTypeIds((e && e.target ? e.target.value : e) || [])}
            placeholder="Select vendor types..."
            showIcon={false}
          />
        </Col>
        {selectedTypeIds.map((typeId) => {
          const type = typeOptions.find((t) => String(t.id) === String(typeId));
          const attrs = schemas[typeId] || [];
          if (!attrs.length) return null;
          return (
            <Col md={12} key={typeId}>
              <div className="border rounded p-2 bg-light-subtle">
                <div className="fs-12 text-muted fw-semibold mb-2">
                  {type?.name || 'Type'} attributes
                </div>
                <Row className="g-2">
                  <DynamicAttributesFields
                    attributes={attrs}
                    values={typeValues[typeId]}
                    onChange={(k, v) => setAttrValue(typeId, k, v)}
                    colMd={4}
                  />
                </Row>
              </div>
            </Col>
          );
        })}

        {/* ── Delivers / Capabilities Tagging ── */}
        <SectionHeading title="Delivers" />
        <Col md={6} {...subAnchor(guideId, 'field.categories')}>
          <UniversalSearchableDropdown
            label="Item Categories"
            options={categoryOpts}
            value={selectedCategories}
            isMulti
            onChange={(e) => setSelectedCategories((e && e.target ? e.target.value : e) || [])}
            placeholder="Select item categories..."
            icon="solar:folder-broken"
          />
        </Col>
        <Col md={6}>
          <UniversalSearchableDropdown
            label="Item Sub-categories"
            options={subCategoryOpts}
            value={selectedSubCategories}
            isMulti
            onChange={(e) => setSelectedSubCategories((e && e.target ? e.target.value : e) || [])}
            placeholder="Select item sub-categories..."
            icon="solar:folder-broken"
          />
        </Col>
        <Col md={6} {...subAnchor(guideId, 'field.items')}>
          <UniversalSearchableDropdown
            label="Items"
            options={itemOpts}
            value={selectedItems}
            isMulti
            serverSearch
            onSearchChange={(term) => searchItems(term, false)}
            onChange={(e) => setSelectedItems((e && e.target ? e.target.value : e) || [])}
            placeholder="Select items..."
            icon="solar:box-broken"
          />
        </Col>
        <Col md={6}>
          <UniversalSearchableDropdown
            label="Services"
            options={serviceOpts}
            value={selectedServices}
            isMulti
            serverSearch
            onSearchChange={(term) => searchItems(term, true)}
            onChange={(e) => setSelectedServices((e && e.target ? e.target.value : e) || [])}
            placeholder="Select services..."
            icon="solar:settings-broken"
          />
        </Col>
        <Col md={12}>
          <Form.Label className="fs-12">Other capabilities</Form.Label>
          <div className="d-flex gap-2">
            <Form.Control
              value={customDraft}
              onChange={(e) => setCustomDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addCustomTag();
                }
              }}
              placeholder="e.g. Site clearing — press Enter to add"
            />
            <AppButton
              type="button"
              variant="soft-primary"
              icon="solar:add-circle-broken"
              onClick={addCustomTag}
            >
              Add
            </AppButton>
          </div>
          {customTags.length > 0 && (
            <div className="mt-2">
              <CapsuleList
                items={customTags.map((t) => ({ key: t, label: t }))}
                variant="secondary"
                icon="solar:tag-broken"
                onRemove={(c) => setCustomTags((tags) => tags.filter((t) => t !== c.key))}
              />
            </div>
          )}
        </Col>
        <Col md={12}>
          <div className="border-top pt-2 fs-12 text-muted d-flex align-items-center gap-1">
            <IconifyIcon icon="solar:info-circle-broken" className="fs-14" />
            Price, lead time and preferred-supplier settings are managed per item on the
            vendor&apos;s Capabilities tab.
          </div>
        </Col>

        {/* ── Bank Details ── */}
        <SectionHeading title="Bank" />
        <Col md={4} {...subAnchor(guideId, 'field.bank_name')}>
          <RHFTextInput
            name="bank_name"
            label="Bank Name"
            placeholder="e.g. BRAC Bank PLC"
            required={!isLocalShop}
          />
        </Col>
        <Col md={4}>
          <RHFTextInput
            name="branch_name"
            label="Branch"
            placeholder="e.g. Gulshan Branch"
            required={!isLocalShop}
          />
        </Col>
        <Col md={4}>
          <RHFTextInput
            name="account_name"
            label="Account Name"
            placeholder="e.g. ABC Trading Ltd."
            required={!isLocalShop}
          />
        </Col>
        <Col md={6}>
          <RHFTextInput
            name="account_no"
            label="Account No"
            placeholder="e.g. 1234567890"
            required={!isLocalShop}
          />
        </Col>
        <Col md={6}>
          <RHFTextInput
            name="bank_routing_no"
            label="Routing No"
            placeholder="e.g. 060261726"
            required={!isLocalShop}
          />
        </Col>

        {/* ── Business Registration ── */}
        <SectionHeading title="Business" />
        <Col md={6}>
          <RHFTextInput name="tin_no" label="TIN No" placeholder="e.g. 123456789012" />
        </Col>
        <Col md={6}>
          <RHFTextInput name="bin_no" label="BIN No" placeholder="e.g. 000123456-0101" />
        </Col>
      </Row>
    </CrudModal>
  );
};

export default VendorModal;
