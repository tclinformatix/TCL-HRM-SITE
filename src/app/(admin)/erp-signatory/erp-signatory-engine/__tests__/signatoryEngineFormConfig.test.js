import { describe, it, expect } from 'vitest';
import { LIST_ACTIONS } from '@/core';
import {
  ENGINE_FORM_CONFIG,
  createEngineSchema,
  editEngineSchema,
  ENGINE_DEFAULT_VALUES,
  mapEngineRecordToFormValues,
} from '../config/form.config';
import { SIGNATORY_ENGINE_DETAIL_CONFIG } from '../config/detail.config';
import { SIGNATORY_LAYER_TAB_CONFIG } from '../../erp-signatory-layers/config/module.config';

describe('Signatory Engine Phase 2.1 Declarative Contracts', () => {
  it('configures ENGINE_FORM_CONFIG with fetchDetail, before/after hooks, and edit-disabled company field', () => {
    expect(ENGINE_FORM_CONFIG).toBeDefined();
    expect(ENGINE_FORM_CONFIG.fetchDetail).toBe(true);
    expect(typeof ENGINE_FORM_CONFIG.beforeFields).toBe('function');
    expect(typeof ENGINE_FORM_CONFIG.afterFields).toBe('function');
    expect(Array.isArray(ENGINE_FORM_CONFIG.fields)).toBe(true);

    const companyField = ENGINE_FORM_CONFIG.fields.find((f) => f.name === 'company');
    expect(companyField).toBeDefined();
    expect(companyField.editDisabled).toBe(true);
    expect(companyField.hidden).toBeFalsy();
  });

  it('requires company in createEngineSchema while keeping company optional in editEngineSchema', () => {
    const createEmpty = createEngineSchema.safeParse({});
    expect(createEmpty.success).toBe(false);
    expect(createEmpty.error.issues.some((issue) => issue.path.includes('company'))).toBe(true);

    const editEmpty = editEngineSchema.safeParse({});
    if (!editEmpty.success) {
      expect(editEmpty.error.issues.some((issue) => issue.path.includes('company'))).toBe(false);
    }
  });

  it('hydrates edit form values via mapEngineRecordToFormValues and defines defaults', () => {
    expect(ENGINE_DEFAULT_VALUES).toBeDefined();
    const mapped = mapEngineRecordToFormValues({
      id: 'eng-1',
      company: 'co-1',
      name: 'PO Approval Engine',
      is_active: true,
    });
    expect(mapped).toBeDefined();
    expect(mapped.company).toBe('co-1');
  });

  it('keeps SIGNATORY_ENGINE_DETAIL_CONFIG valid and enables VIEW on SIGNATORY_LAYER_TAB_CONFIG', () => {
    expect(SIGNATORY_ENGINE_DETAIL_CONFIG).toBeDefined();
    expect(Array.isArray(SIGNATORY_LAYER_TAB_CONFIG.listActions)).toBe(true);
    expect(SIGNATORY_LAYER_TAB_CONFIG.listActions).toContain(LIST_ACTIONS.VIEW);
  });
});
