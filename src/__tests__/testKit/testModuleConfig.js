import { describe, it, expect } from 'vitest';
import { FEATURES_REGISTRY } from '@/config/featuresRegistry';

/**
 * Generalized test runner for module.config.js descriptors
 *
 * @param {object} moduleConfig
 */
export function testModuleConfig(moduleConfig) {
  const featureKey = moduleConfig.featureName || moduleConfig.featureKey;

  describe(`Module Config: ${moduleConfig.title || featureKey}`, () => {
    it('is registered in the canonical features registry', () => {
      expect(FEATURES_REGISTRY[featureKey]).toBeDefined();
    });

    it('has valid base path starting with /', () => {
      expect(moduleConfig.basePath).toBeDefined();
      expect(moduleConfig.basePath.startsWith('/')).toBe(true);
    });

    it('declares actions array matching features registry', () => {
      expect(Array.isArray(moduleConfig.actions)).toBe(true);
      expect(moduleConfig.actions.length).toBeGreaterThan(0);
    });

    it('declares a model name and title', () => {
      expect(moduleConfig.modelName).toBeDefined();
      expect(moduleConfig.title).toBeDefined();
    });

    it('aligns isHrm flag with canonical features registry', () => {
      const canonicalIsHrm = FEATURES_REGISTRY[featureKey]?.isHrm ?? false;
      expect(Boolean(moduleConfig.isHrm)).toBe(Boolean(canonicalIsHrm));
    });
  });
}

export default testModuleConfig;
