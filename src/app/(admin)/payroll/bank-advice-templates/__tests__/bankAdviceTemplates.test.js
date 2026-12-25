import { describe, it, expect } from 'vitest';
import { FEATURE_KEYS } from '@/config/featuresRegistry';
import { BANK_ADVICE_TEMPLATES_CONFIG } from '../config/module.config';

describe('Bank Advice Templates Module Config', () => {
  it('gates layout configuration on payroll-settings feature key', () => {
    expect(BANK_ADVICE_TEMPLATES_CONFIG.featureName).toBe(FEATURE_KEYS.PAYROLL_SETTINGS);
    expect(BANK_ADVICE_TEMPLATES_CONFIG.basePath).toBe('/payroll/bank-advice-templates');
    expect(BANK_ADVICE_TEMPLATES_CONFIG.actions).toEqual(['view', 'create', 'update', 'delete']);
  });
});
