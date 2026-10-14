import { describe, it, expect } from 'vitest';
import * as legacyDepDropdowns from '@/legacy/hooks/useDependencyDropdowns';
import * as legacyModuleFilters from '@/legacy/hooks/useModuleFilters';
import * as bridgeDepDropdowns from '@/hooks/useDependencyDropdowns';
import * as bridgeModuleFilters from '@/hooks/useModuleFilters';

describe('Legacy Hooks & Deprecation Bridge Imports', () => {
  it('imports useDependencyDropdowns from legacy and bridge paths without error', () => {
    expect(legacyDepDropdowns.default).toBeDefined();
    expect(bridgeDepDropdowns.default).toBeDefined();
  });

  it('imports useModuleFilters from legacy and bridge paths without error', () => {
    expect(legacyModuleFilters.useModuleFilters).toBeDefined();
    expect(bridgeModuleFilters.useModuleFilters).toBeDefined();
  });
});
