'use client';

import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { Col, Form, Row, Spinner } from 'react-bootstrap';
import {
  CrudModal,
  RHFSearchableDropdown,
  RHFSwitch,
  RHFTextInput,
  handleFormError,
  showToast,
  zodResolver,
} from '@/core';
import useModuleUtils from '@/hooks/useModuleUtils';
import useOpt from '@/hooks/useOpt';
import { budgetCategoryApi } from '../../utils/budgetApi';

const optStr = z
  .union([z.string(), z.number(), z.null(), z.undefined()])
  .optional()
  .transform((v) => (v == null ? '' : String(v).trim()));

export const budgetCategorySchema = z.object({
  name: z.string().trim().min(1, 'Name is required.'),
  code: z.string().optional().default(''),
  cost_nature: z.string().optional().default('opex'),
  parent: optStr,
  default_gl_account: optStr,
  is_active: z.boolean().optional().default(true),
});

export default function BudgetCategoryModal({ show, onHide, record, projectCode, onSuccess }) {
  const isEdit = Boolean(record?.id);

  const form = useForm({
    resolver: zodResolver(budgetCategorySchema),
    defaultValues: {
      name: '',
      code: '',
      cost_nature: 'opex',
      parent: '',
      default_gl_account: '',
      is_active: true,
    },
    mode: 'onBlur',
  });

  const {
    reset,
    formState: { isSubmitting },
  } = form;

  const fetchUtils = useCallback(async (isShown, projCode) => {
    if (!isShown) return null;
    return budgetCategoryApi.utils(projCode);
  }, []);

  const {
    cost_nature = {},
    budget_categories = [],
    accounts = [],
    initLoading: utilsLoading,
  } = useModuleUtils(
    fetchUtils,
    {
      cost_nature: { default: {}, deps: [show, projectCode] },
      budget_categories: { default: [], deps: [show, projectCode] },
      accounts: { default: [], deps: [show, projectCode] },
    },
    { skipMount: true }
  );

  const costNatureOptions = useOpt(cost_nature);

  const filteredCategories = useMemo(() => {
    if (!isEdit || !record?.id) return budget_categories;
    return budget_categories.filter((c) => String(c.id) !== String(record.id));
  }, [budget_categories, isEdit, record]);

  const parentOptions = useOpt(filteredCategories, 'id', (item) =>
    item.code ? `${item.code} - ${item.name}` : item.name
  );

  const accountOptions = useOpt(accounts, 'id', (item) =>
    item.code ? `${item.code} - ${item.name}` : item.name
  );

  const initKeyRef = useRef(null);
  useEffect(() => {
    if (!show) {
      initKeyRef.current = null;
      return;
    }
    const key = record?.id ? `edit:${record.id}` : 'create';
    if (initKeyRef.current === key) return;
    initKeyRef.current = key;
    reset({
      name: record?.name || '',
      code: record?.code || '',
      cost_nature: record?.cost_nature || 'opex',
      parent: record?.parent ? String(record.parent) : '',
      default_gl_account: record?.default_gl_account ? String(record.default_gl_account) : '',
      is_active: record?.is_active ?? true,
    });
  }, [show, record, reset]);

  const onValidSubmit = async (data) => {
    try {
      if (isEdit) {
        await budgetCategoryApi.update(record.id, {
          name: data.name.trim(),
          cost_nature: data.cost_nature,
          parent: data.parent || null,
          default_gl_account: data.default_gl_account || null,
          is_active: Boolean(data.is_active),
        });
      } else {
        await budgetCategoryApi.create({
          name: data.name.trim(),
          code: data.code?.trim() || undefined,
          cost_nature: data.cost_nature,
          parent: data.parent || null,
          default_gl_account: data.default_gl_account || null,
          is_active: Boolean(data.is_active),
        });
      }
      showToast(`Category ${isEdit ? 'updated' : 'created'}.`, 'success');
      onSuccess?.();
      onHide();
    } catch (err) {
      handleFormError(err, form, {
        fallback: `Failed to ${isEdit ? 'update' : 'create'} category.`,
      });
    }
  };

  return (
    <CrudModal
      show={show}
      onHide={onHide}
      size="lg"
      title={isEdit ? 'Edit Budget Category' : 'Create Budget Category'}
      form={form}
      onSubmit={onValidSubmit}
      submitLabel={isEdit ? 'Save Changes' : 'Create'}
      submitting={isSubmitting}
    >
      {utilsLoading && (
        <div className="text-center py-3 text-muted">
          <Spinner size="sm" className="me-2" />
          Loading dropdown options...
        </div>
      )}

      <Row className="g-3">
        <Col md={8}>
          <RHFTextInput name="name" label="Name" required autoFocus />
        </Col>
        <Col md={4}>
          <RHFTextInput
            name="code"
            label="Code"
            required={!isEdit}
            placeholder={isEdit ? 'Cannot edit code' : 'Required'}
            disabled={isEdit}
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="cost_nature"
            label="Cost Nature"
            options={costNatureOptions}
            showIcon={false}
            hidePlaceholderOption
          />
        </Col>
        <Col md={6}>
          <RHFSearchableDropdown
            name="parent"
            label="Parent Category"
            options={parentOptions}
            placeholder="None"
            showIcon={false}
          />
        </Col>
        <Col md={12}>
          <RHFSearchableDropdown
            name="default_gl_account"
            label="Default GL Account"
            options={accountOptions}
            placeholder="None"
            showIcon={false}
          />
        </Col>
        <Col md={12} className="mt-4">
          <RHFSwitch name="is_active" label="Active Status" />
          <Form.Text muted>
            Inactive categories will not appear in the budget line selectors.
          </Form.Text>
        </Col>
      </Row>
    </CrudModal>
  );
}
