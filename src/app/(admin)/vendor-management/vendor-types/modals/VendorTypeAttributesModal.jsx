'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { FormProvider, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AppButton,
  AppModal,
  CrudSubTable,
  IconifyIcon,
  RHFCheckbox,
  RHFSearchableDropdown,
  RHFTextInput,
  showToast,
  subAnchor,
} from '@/core';
import { DATA_TYPES } from '../../vendors/utils/helper';
import { vendorTypeApi } from '../../vendors/utils/vendorApi';
import { useVendorTypeAttributeTableConfig } from '../hooks/useVendorTypeTableConfig';
import {
  VENDOR_TYPE_ATTRIBUTE_DEFAULTS,
  vendorTypeAttributeSchema,
  normalizeVendorTypeAttributePayload,
} from '../config/form.config';

const VendorTypeAttributesModal = ({
  show = false,
  onHide,
  vendorTypeId = null,
  companyId = '',
  canUpdate = false,
  onChanged,
  guideId = 'vendor-types.attributes',
}) => {
  const [vendorType, setVendorType] = useState(null);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(vendorTypeAttributeSchema),
    defaultValues: VENDOR_TYPE_ATTRIBUTE_DEFAULTS,
  });

  const dataType = form.watch('data_type');
  const isSelectLike = ['SELECT', 'MULTISELECT'].includes(dataType);

  const loadDetail = useCallback(async () => {
    if (!vendorTypeId || !companyId) return;
    setLoading(true);
    try {
      const detail = await vendorTypeApi.getById(vendorTypeId, { company_id: companyId });
      setVendorType(detail);
    } catch (err) {
      showToast(err.message || 'Failed to load vendor type attributes', 'danger');
    } finally {
      setLoading(false);
    }
  }, [vendorTypeId, companyId]);

  useEffect(() => {
    if (!show) return;
    form.reset(VENDOR_TYPE_ATTRIBUTE_DEFAULTS);
    loadDetail();
  }, [show, loadDetail, form]);

  const handleAddAttribute = async (values) => {
    if (!vendorType?.id) return;
    setSubmitting(true);
    try {
      await vendorTypeApi.upsertAttribute(
        vendorType.id,
        companyId,
        normalizeVendorTypeAttributePayload(values)
      );
      showToast('Attribute saved', 'success');
      form.reset(VENDOR_TYPE_ATTRIBUTE_DEFAULTS);
      await loadDetail();
      onChanged?.();
    } catch (err) {
      showToast(err.message || 'Failed to save attribute', 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAttribute = useCallback(
    async (attribute) => {
      if (!vendorType?.id) return;
      try {
        await vendorTypeApi.deleteAttribute(vendorType.id, companyId, attribute.id);
        showToast('Attribute deleted', 'success');
        await loadDetail();
        onChanged?.();
      } catch (err) {
        showToast(err.message || 'Failed to delete attribute', 'danger');
      }
    },
    [vendorType?.id, companyId, loadDetail, onChanged]
  );

  const { columns } = useVendorTypeAttributeTableConfig();

  const rowActions = useMemo(
    () =>
      canUpdate
        ? [
            {
              key: 'delete',
              label: 'Delete',
              icon: 'solar:trash-bin-trash-broken',
              variant: 'soft-danger',
              onClick: handleDeleteAttribute,
            },
          ]
        : [],
    [canUpdate, handleDeleteAttribute]
  );

  return (
    <AppModal
      show={show}
      onHide={onHide}
      title={`Attributes — ${vendorType?.name || 'Vendor Type'}`}
      size="lg"
      showSubmit={false}
      cancelLabel="Close"
      loading={loading && !vendorType}
      loadingMessage="Loading attributes..."
      guideId={guideId}
    >
      <CrudSubTable
        tableKey="vendor_type_attributes"
        title="Defined Attributes"
        titleIcon="solar:list-broken"
        data={vendorType?.attributes || []}
        columns={columns}
        rowActions={rowActions}
        showIndex={false}
        pagination={false}
        syncUrl={false}
        colProps={false}
        loading={loading}
        emptyText="No attributes defined yet."
        className="border shadow-none mb-3"
      />

      {canUpdate && (
        <FormProvider {...form}>
          <Form
            onSubmit={form.handleSubmit(handleAddAttribute, (errors) => {
              const first = Object.values(errors)[0];
              if (first?.message) showToast(first.message, 'danger');
            })}
            className="border-top pt-3"
            noValidate
          >
            <Row className="g-2 align-items-start">
              <Col md={3} {...subAnchor(guideId, 'field.key')}>
                <RHFTextInput
                  name="key"
                  label="Key"
                  placeholder="trade_license"
                  className="font-monospace"
                  required
                />
              </Col>
              <Col md={3} {...subAnchor(guideId, 'field.label')}>
                <RHFTextInput
                  name="label"
                  label="Label"
                  placeholder="Trade License"
                  required
                />
              </Col>
              <Col md={2} {...subAnchor(guideId, 'field.data_type')}>
                <RHFSearchableDropdown
                  name="data_type"
                  label="Type"
                  options={DATA_TYPES}
                  isClearable={false}
                />
              </Col>
              <Col md={3} {...subAnchor(guideId, 'field.options')}>
                <RHFTextInput
                  name="options"
                  label="Options (comma-separated)"
                  placeholder={isSelectLike ? 'A, B, C' : '—'}
                  disabled={!isSelectLike}
                />
              </Col>
              <Col md={1} className="pt-4">
                <RHFCheckbox name="is_required" label="Req" />
              </Col>
            </Row>
            <div className="mt-2 text-end">
              <AppButton
                variant="primary"
                type="submit"
                icon="solar:add-circle-broken"
                loading={submitting}
              >
                Add Attribute
              </AppButton>
            </div>
          </Form>
        </FormProvider>
      )}

      <div className="mt-3 d-flex align-items-center gap-1 text-muted fs-12">
        <IconifyIcon icon="solar:info-circle-broken" className="fs-14" />
        These become the fields shown when this type is selected on a vendor.
      </div>
    </AppModal>
  );
};

export default VendorTypeAttributesModal;
