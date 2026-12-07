'use client';

import { useEffect } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { CrudModal, RHFCompanyField, RHFDropdown, RHFTextInput, zodResolver } from '@/core';
import { itemSubcategoryApi } from '../utils/itemSubcategoryApi';
import {
  itemSubcategoryCreateSchema,
  itemSubcategoryEditSchema,
  getDefaultItemSubcategoryValues,
  normalizeItemSubcategoryPayload,
} from '../config/form.config';

export default function CreateSubCategoryModal({
  show,
  onHide,
  record = null,
  company = '',
  companyId = '',
  initialFilters = {},
  onSubmit,
  submitting = false,
  guideId,
}) {
  const isEdit = Boolean(record?.id);
  const propCompany = companyId || company || '';

  const form = useForm({
    resolver: zodResolver(isEdit ? itemSubcategoryEditSchema : itemSubcategoryCreateSchema),
    defaultValues: { ...getDefaultItemSubcategoryValues(record, initialFilters), _company: propCompany },
  });

  const watchedCompany = form.watch('_company');
  const resolvedCompanyId = propCompany || watchedCompany || '';

  useEffect(() => {
    if (show) {
      form.reset({ ...getDefaultItemSubcategoryValues(record, initialFilters), _company: propCompany });
    }
  }, [show, record, initialFilters, propCompany, form]);

  const handleValidSubmit = (values) => {
    const payload = normalizeItemSubcategoryPayload(values, { isEdit });
    onSubmit?.(payload, form);
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Item Subcategory' : 'Create Item Subcategory'}
      icon={isEdit ? 'solar:pen-broken' : 'solar:folder-open-broken'}
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save Changes' : 'Create Subcategory'}
      size="md"
      guideId={guideId}
    >
      <Row className="g-3">
        {!isEdit && !propCompany && (
          <RHFCompanyField
            name="_company"
            utilsApi={itemSubcategoryApi.getUtils}
            resetFieldsOnChange={['category']}
            required
          />
        )}
        <Col md={12}>
          <RHFTextInput
            control={form.control}
            name="name"
            label="Subcategory Name"
            required
            placeholder="e.g. Raw Materials"
            disabled={submitting}
          />
        </Col>

        {isEdit ? (
          <Col md={12}>
            <Form.Group>
              <Form.Label>Category</Form.Label>
              <Form.Control
                type="text"
                value={
                  record?.category_name
                    ? record?.category_code
                      ? `${record.category_name} (${record.category_code})`
                      : record.category_name
                    : '—'
                }
                disabled
                className="bg-light"
              />
            </Form.Group>
          </Col>
        ) : (
          <Col md={12}>
            <RHFDropdown
              name="category"
              type="erp_inv_subcat_category"
              label="Category"
              required
              utilsApi={itemSubcategoryApi.getUtils}
              companyId={resolvedCompanyId}
              disabled={submitting || !resolvedCompanyId}
            />
          </Col>
        )}
      </Row>
    </CrudModal>
  );
}
