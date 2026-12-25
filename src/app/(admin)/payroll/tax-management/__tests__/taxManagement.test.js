import { describe, it, expect } from 'vitest';
import { FEATURE_KEYS } from '@/config/featuresRegistry';
import { TAX_MANAGEMENT_CONFIG } from '../config/module.config';

describe('Tax Management Hub Config', () => {
  it('defines canonical hub feature key and route', () => {
    expect(TAX_MANAGEMENT_CONFIG.featureName).toBe(FEATURE_KEYS.TAX_MANAGEMENT);
    expect(TAX_MANAGEMENT_CONFIG.basePath).toBe('/payroll/tax-management');
  });
});
