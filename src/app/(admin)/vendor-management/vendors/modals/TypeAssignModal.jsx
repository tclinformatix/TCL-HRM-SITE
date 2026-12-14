'use client';

import { useEffect, useMemo, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useQuery } from '@tanstack/react-query';
import {
  CrudModal,
  RHFSearchableDropdown,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import DynamicAttributesFields, {
  validateDynamicAttributes,
} from '../components/DynamicAttributesFields';
import { vendorCrudApi, vendorTypeApi } from '../utils/vendorApi';
import { assignTypeSchema } from '../config/form.config';

/**
 * Assign a vendor type (or edit an existing assignment's dynamic attributes).
 * `assign-type` is an upsert on the backend, so one modal covers both.
 */
const TypeAssignModal = ({
  show = false,
  onHide,
  vendorId,
  companyId = '',
  assignment = null,
  onSaved,
  guideId = 'vendors/detail.assign-type',
}) => {
  const isEdit = Boolean(assignment);

  const [values, setValues] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const form = useForm({
    resolver: zodResolver(assignTypeSchema),
    defaultValues: { vendor_type: '' },
  });

  const selectedTypeId = form.watch('vendor_type');

  const { data: typeOptions = [] } = useQuery({
    queryKey: ['vendor-type-assign-dropdown', companyId],
    enabled: Boolean(show && companyId),
    staleTime: 60_000,
    queryFn: async () => {
      const types = await vendorTypeApi.dropdown(companyId);
      return Array.isArray(types) ? types : [];
    },
  });

  const { data: fetchedTypeDetail } = useQuery({
    queryKey: ['vendor-type-detail-attrs', selectedTypeId, companyId],
    enabled: Boolean(show && !isEdit && selectedTypeId && companyId),
    staleTime: 60_000,
    queryFn: () => vendorTypeApi.getById(selectedTypeId, { company_id: companyId }),
  });

  useEffect(() => {
    if (!show) return;
    if (isEdit && assignment) {
      form.reset({ vendor_type: String(assignment.vendor_type) });
      setValues(assignment.values || {});
    } else {
      form.reset({ vendor_type: '' });
      setValues({});
    }
  }, [show, isEdit, assignment, form]);

  useEffect(() => {
    if (show && !isEdit) {
      setValues({});
    }
  }, [show, isEdit, selectedTypeId]);

  const attributes = useMemo(
    () => (isEdit ? assignment?.attributes || [] : fetchedTypeDetail?.attributes || []),
    [isEdit, assignment?.attributes, fetchedTypeDetail?.attributes]
  );

  const typeOpts = useMemo(
    () => typeOptions.map((t) => ({ value: String(t.id), label: `${t.name} (${t.code})` })),
    [typeOptions]
  );

  const setVal = (key, v) => setValues((prev) => ({ ...prev, [key]: v }));

  const handleValidSubmit = async (formData) => {
    const errMsg = validateDynamicAttributes([{ attributes, values }]);
    if (errMsg) {
      showToast(errMsg, 'warning');
      return;
    }

    setSubmitting(true);
    try {
      await vendorCrudApi.assignType(vendorId, companyId, {
        vendor_type: formData.vendor_type,
        values,
      });
      showToast(isEdit ? 'Attributes updated' : 'Vendor type assigned', 'success');
      onSaved?.();
    } catch (err) {
      handleFormError(err, form, 'Failed to save vendor type assignment.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      title={isEdit ? 'Edit Type Attributes' : 'Assign Vendor Type'}
      size="lg"
      form={form}
      onSubmit={handleValidSubmit}
      submitting={submitting}
      submitLabel={isEdit ? 'Save' : 'Assign'}
      guideId={guideId}
    >
      <Row className="g-3">
        <Col md={12}>
          <RHFSearchableDropdown
            name="vendor_type"
            label="Vendor Type"
            options={typeOpts}
            placeholder="Select a vendor type..."
            disabled={isEdit}
            required
          />
        </Col>
        <DynamicAttributesFields
          attributes={attributes}
          values={values}
          onChange={setVal}
          colMd={6}
        />
        {selectedTypeId && attributes.length === 0 && (
          <Col md={12}>
            <div className="text-muted fs-12">This type has no additional attributes.</div>
          </Col>
        )}
      </Row>
    </CrudModal>
  );
};

export default TypeAssignModal;
